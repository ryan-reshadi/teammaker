import {
  MAX_DAMAGE, MAX_MATCH_PLAYERS, MAX_MATCH_TEAMS, PLACEMENT_FORMULA,
  type MatchInput, type RatingEventView,
} from '../shared/elo'
import { cleanText } from '../shared/text'
import type { Player } from '../shared/types'

export const MAX_BATCH_BYTES = 2 * 1024 * 1024
export const MAX_BATCH_MATCHES = 100

type Seat = {
  name: string
  damage: string
  /** A roster ID, an empty string for unresolved names, or null for a random. */
  target: string | null
  randomId: string
}

export type BatchMatch = {
  sourceId?: string
  label: string
  winner: number
  teams: Seat[][]
  skipped?: boolean
  approved?: string
}

type Source = Record<string, unknown>
const record = (value: unknown): value is Source =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const folded = (name: string) => name.trim().toLowerCase()

/** One line per player. Quoted commas and doubled quotes are supported. */
function fields(line: string, n: number) {
  const values: string[] = []
  let field = ''
  let quoted = false
  let closed = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]!
    if (quoted) {
      if (c !== '"') field += c
      else if (line[i + 1] === '"') { field += '"'; i++ }
      else { quoted = false; closed = true }
    } else if (c === ',') {
      values.push(field.trim())
      field = ''
      closed = false
    } else if (c === '"' && !field && !closed) quoted = true
    else if (c === '"' || closed) throw new Error(`Invalid CSV quoting on line ${n}.`)
    else field += c
  }
  if (quoted) throw new Error(`Unclosed CSV quote on line ${n}. Use one line per player.`)
  return [...values, field.trim()]
}

function csv(text: string) {
  const lines = text.split(/\r\n?|\n/)
  if (lines.length > 1 + MAX_BATCH_MATCHES * MAX_MATCH_PLAYERS * MAX_MATCH_TEAMS)
    throw new Error('Too many CSV rows. Split the file into smaller batches.')
  const columns = fields(lines[0]!, 1).map(folded)
  const required = ['match', 'team', 'winner', 'player', 'damage']
  if (!required.every((key) => columns.includes(key)) || new Set(columns).size !== columns.length ||
      columns.some((key) => ![...required, 'tracked', 'label', 'playerid'].includes(key)))
    throw new Error('Use match,team,winner,player,damage as the CSV header. Optional fields are label, tracked and playerId.')
  type Group = { label: string; winner: number; teams: { players: Source[] }[] }
  const groups = new Map<string, Group>()
  for (let i = 1; i < lines.length; i++) {
    if (!lines[i]!.trim()) continue
    const values = fields(lines[i]!, i + 1)
    const read = (key: string) => values[columns.indexOf(key)]
    const key = read('match')
    if (!key || values.length !== columns.length)
      throw new Error(`Check the match key and number of columns on line ${i + 1}.`)
    const team = read('team')!
    const winner = read('winner')!
    if (![team, winner].every((s) => /^\d+$/.test(s) && Number(s) >= 1 && Number(s) <= MAX_MATCH_TEAMS))
      throw new Error(`Use team and winner numbers from 1 to ${MAX_MATCH_TEAMS} on line ${i + 1}.`)
    const label = read('label') ?? key
    const group: Group = groups.get(key) ?? { label, winner: Number(winner) - 1, teams: [] }
    if (group.label !== label || group.winner !== Number(winner) - 1)
      throw new Error(`The winner or label differs for the same match on line ${i + 1}.`)
    const tracked = read('tracked')?.toLowerCase() ?? 'true'
    if (!['true', 'false'].includes(tracked) || !/^\d+$/.test(read('damage')!))
      throw new Error(`Check tracked (true or false) and whole-number damage on line ${i + 1}.`)
    const index = Number(team) - 1
    while (group.teams.length <= index) group.teams.push({ players: [] })
    group.teams[index]!.players.push({
      id: read('playerid'), name: read('player'), tracked: tracked === 'true', damage: Number(read('damage')),
    })
    groups.set(key, group)
    if (groups.size > MAX_BATCH_MATCHES) throw new Error(`Preview up to ${MAX_BATCH_MATCHES} matches at a time.`)
  }
  return Array.from(groups.values())
}

function sourceRows(text: string): unknown[] {
  if (!text.startsWith('{') && !text.startsWith('[')) return csv(text)
  let data: unknown
  try { data = JSON.parse(text) } catch { throw new Error('Check the JSON syntax and preview again.') }
  if (record(data)) data = data.events ?? data.matches ?? [data]
  if (!Array.isArray(data)) throw new Error('The JSON must contain match entries or a list of events.')
  return data
}

/** Explicit random assignments stay random. Names only auto-match when unique. */
export function parseMatchBatch(source: string, players: readonly Player[]) {
  if (!source.trim()) throw new Error('Paste results or choose a file to preview.')
  if (new TextEncoder().encode(source).length > MAX_BATCH_BYTES)
    throw new Error('Use at most 2 MB of match data.')
  const ids = new Set(players.map((player) => player.id))
  const names = new Map<string, string>()
  for (const player of players) {
    for (const name of [player.name, player.username]) {
      if (!name) continue
      const key = folded(name)
      names.set(key, names.has(key) && names.get(key) !== player.id ? '' : player.id)
    }
  }

  let adjustments = 0
  const matches: BatchMatch[] = []
  for (const [index, entry] of sourceRows(source.trim()).entries()) {
    const error = (issue: string) => new Error(`Entry ${index + 1}. ${issue}`)
    if (!record(entry)) throw error('Expected a match object.')
    if (entry.kind === 'adjust') { adjustments++; continue }
    if (matches.length >= MAX_BATCH_MATCHES)
      throw new Error(`Preview up to ${MAX_BATCH_MATCHES} matches at a time.`)
    const input = entry.kind === 'match' && record(entry.payload) ? entry.payload : entry
    if ((entry.kind !== undefined && entry.kind !== 'match') ||
        !Array.isArray(input.teams) || input.teams.length < 2 || input.teams.length > MAX_MATCH_TEAMS)
      throw error(`Provide 2 to ${MAX_MATCH_TEAMS} teams.`)
    if (entry.placement === true || input.placement === true || input.formula === PLACEMENT_FORMULA ||
        'places' in input || typeof input.winner !== 'number' ||
        !Number.isInteger(input.winner) || input.winner < 0 || input.winner >= input.teams.length)
      throw error('Each result needs one winner. JSON uses a zero-based team index. Placement results cannot be imported.')
    if (input.label !== undefined && (typeof input.label !== 'string' || input.label.trim().length > 60))
      throw error('Labels can be up to 60 characters.')
    const teams = input.teams.map((team, n): Seat[] => {
      if (!record(team) || !Array.isArray(team.players) || !team.players.length || team.players.length > MAX_MATCH_PLAYERS)
        throw error(`Team ${n + 1} needs 1 to ${MAX_MATCH_PLAYERS} players.`)
      return team.players.map((row): Seat => {
        if (!record(row) || typeof row.name !== 'string' || typeof row.tracked !== 'boolean' ||
            typeof row.damage !== 'number' || !Number.isInteger(row.damage) || row.damage < 0 || row.damage > MAX_DAMAGE)
          throw error(`Each player needs a name, tracked flag and whole damage from 0 to ${MAX_DAMAGE}.`)
        const name = cleanText(row.name).trim()
        if (!name || name.length > 40) throw error('Player names must have 1 to 40 characters.')
        if (row.id != null && typeof row.id !== 'string')
          throw error('Use a text player ID or leave it blank to match by name.')
        const id = typeof row.id === 'string' ? row.id : ''
        return {
          name, damage: String(row.damage),
          target: !row.tracked ? null : id ? (ids.has(id) ? id : '') : names.get(folded(name)) ?? '',
          randomId: !row.tracked && id && id.length <= 64 ? id : crypto.randomUUID(),
        }
      })
    })
    matches.push({
      sourceId: typeof entry.id === 'string' ? entry.id : undefined,
      label: typeof input.label === 'string' ? cleanText(input.label).trim() : '',
      winner: input.winner, teams,
    })
  }
  if (!matches.length)
    throw new Error(adjustments ? 'Only rating adjustments were found. These are never imported.' : 'No matches found.')
  return { matches, adjustments }
}

export type Review = {
  input?: MatchInput
  issue?: string
  warning?: { key: string; text: string }
}

type Score = Pick<MatchInput, 'label' | 'winner'> & {
  teams: { players: { id: string | null; tracked: boolean; name: string; damage: number }[] }[]
}

// Team and player order, display-name changes and generated guest IDs do not
// make another match. Preserve team membership and the actual winning team.
function scoreKey(match: Score, mode: 'result' | 'damage' | 'lineup') {
  const teams = match.teams.map((team, i) => {
    const seats = team.players.map((p) => JSON.stringify([
      p.tracked ? p.id : null, p.tracked ? '' : folded(p.name), mode === 'lineup' ? null : p.damage,
    ])).sort()
    return JSON.stringify([mode === 'result' && match.winner === i, seats])
  })
  return JSON.stringify(teams.sort())
}

function resolve(match: BatchMatch, roster: Map<string, Player>): Review {
  const assigned = new Set<string>()
  let tracked = 0
  let damage = 0
  const teams: MatchInput['teams'] = []
  for (const team of match.teams) {
    const players: MatchInput['teams'][number]['players'] = []
    for (const seat of team) {
      const player = seat.target ? roster.get(seat.target) : undefined
      if (seat.target !== null && !player)
        return { issue: `Choose a roster player or mark ${seat.name} as random.` }
      const id = player?.id ?? seat.randomId
      if (assigned.has(id)) return { issue: `${player?.name ?? seat.name} appears twice. Check the player assignments.` }
      if (!/^\d+$/.test(seat.damage) || Number(seat.damage) > MAX_DAMAGE)
        return { issue: `Enter whole damage from 0 to ${MAX_DAMAGE} for ${seat.name}.` }
      assigned.add(id)
      if (player) tracked++
      damage += Number(seat.damage)
      players.push({ id, name: player?.name ?? seat.name, tracked: !!player, damage: Number(seat.damage) })
    }
    teams.push({ players })
  }
  if (!tracked) return { issue: 'Assign at least one roster player.' }
  if (!damage) return { issue: 'Enter damage for at least one player.' }
  return { input: { label: cleanText(match.label).trim(), winner: match.winner, teams } }
}

function indexResults(previous?: {
  results: Map<string, string>; damage: Map<string, string>
  labels: Map<string, string>; ids: Map<string, string>
}) {
  const results = new Map(previous?.results)
  const damage = new Map(previous?.damage)
  const labels = new Map(previous?.labels)
  const ids = new Map(previous?.ids)
  function remember(input: Score, id: string | undefined, origin: string) {
    results.set(scoreKey(input, 'result'), origin)
    damage.set(scoreKey(input, 'damage'), origin)
    if (input.label) labels.set(folded(input.label) + scoreKey(input, 'lineup'), origin)
    if (id) ids.set(id, origin)
  }
  return { results, damage, labels, ids, remember }
}

/** Reuse the retained-log signatures across local draft keystrokes. */
export function indexBatchHistory(events: readonly RatingEventView[]) {
  const index = indexResults()
  for (const event of events)
    if (event.kind === 'match') index.remember(event, event.id, `the log (${event.label || 'match ' + (event.position + 1)})`)
  return index
}

export function reviewMatchBatch(
  matches: readonly BatchMatch[], players: readonly Player[],
  history: readonly RatingEventView[] | ReturnType<typeof indexBatchHistory>,
  saved: ReadonlySet<number> = new Set(),
): Review[] {
  const roster = new Map(players.map((player) => [player.id, player]))
  const { results, damage, labels, ids, remember } = 'results' in history
    ? indexResults(history) : indexBatchHistory(history)
  return matches.map((match, i) => {
    if (match.skipped) return {}
    const review = resolve(match, roster)
    const input = review.input
    if (!input) return review
    const same = results.get(scoreKey(input, 'result'))
    const conflict = (match.sourceId && ids.get(match.sourceId)) ||
      damage.get(scoreKey(input, 'damage')) ||
      (input.label && labels.get(folded(input.label) + scoreKey(input, 'lineup')))
    const origin = same || conflict
    remember(input, match.sourceId, `entry ${i + 1}`)
    if (!origin || saved.has(i)) return review
    const text = same ? `Same result as ${origin}.` : `Possible correction to ${origin}.`
    return { input, warning: { key: JSON.stringify([text, input]), text } }
  })
}

export type PlannedMatch = { index: number; input: MatchInput }

/** Stop on the first failure. Confirmed items never go back into the queue. */
export async function appendReviewed(
  queue: readonly PlannedMatch[], revision: number,
  commit: (input: MatchInput, revision: number) => Promise<void>,
  confirm: (index: number) => void,
  stopped: () => boolean,
) {
  for (const row of queue) {
    if (stopped()) break
    try { await commit(row.input, revision) }
    catch (error) { return { row, revision, error } }
    confirm(row.index)
    revision++
  }
  return null
}
