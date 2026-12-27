import { ELO_MAX, ELO_MIN, type MatchPlayerResult, type RatingEventView } from './elo'
import type { Player } from './types'

type Appearance =
  | { kind: 'adjust'; event: Extract<RatingEventView, { kind: 'adjust' }> }
  | { kind: 'match'; event: Extract<RatingEventView, { kind: 'match' }>; team: number; seat: MatchPlayerResult }

type Subject = {
  id: string
  name: string
  entries: Appearance[]
  matches: number
}

/** Index each seat once. Only the selected player's encounters need comparing. */
export function indexLog(events: readonly RatingEventView[], players: readonly Player[]) {
  const roster = new Map(players.map(({ id, name }) => [id, name]))
  const subjects = new Map<string, Subject>()
  const subject = (id: string, name: string) => {
    let row = subjects.get(id)
    if (!row) {
      row = { id, name, entries: [], matches: 0 }
      subjects.set(id, row)
    }
    row.name = roster.get(id) ?? name
    return row
  }
  for (const player of players) subject(player.id, player.name)
  // Pages arrive newest first, but the entries on each page are oldest first.
  const ordered = [...new Map(events.map((event) => [event.id, event])).values()].sort(
    (a, b) => a.position - b.position || a.createdAt - b.createdAt || a.id.localeCompare(b.id),
  )
  let matches = 0
  for (const event of ordered) {
    if (event.kind === 'adjust') {
      subject(event.playerId, event.name).entries.push({ kind: 'adjust', event })
      continue
    }
    matches++
    event.teams.forEach(({ players }, team) => {
      for (const seat of players) {
        if (!seat.tracked || !seat.id) continue
        const row = subject(seat.id, seat.name)
        row.matches++
        row.entries.push({ kind: 'match', event, seat, team })
      }
    })
  }

  // Historical names can collide. Avoid exposing handles or account identifiers.
  const counts = new Map<string, number>()
  for (const row of subjects.values()) {
    const name = row.name || 'Unknown player'
    const n = (counts.get(name) ?? 0) + 1
    counts.set(name, n)
    row.name = name + (n > 1 ? ' (' + n + ')' : '') + (roster.has(row.id) ? '' : ' · Log only')
  }
  const choices = [...subjects.values()].sort((a, b) =>
    b.matches - a.matches || b.entries.length - a.entries.length ||
    a.name.localeCompare(b.name) || a.id.localeCompare(b.id),
  )
  return { subjects, choices, matches, loaded: ordered.length }
}

type Log = ReturnType<typeof indexLog>
type RecordCount = { wins: number; decided: number; games: number }
const emptyRecord = (): RecordCount => ({ wins: 0, decided: 0, games: 0 })
const encountersFor = () => ({
  ...emptyRecord(), form: [] as ('Win' | 'Loss' | 'Unknown')[],
})

/** Approximate 95% Wilson score interval for a binary result, including small samples. */
export function winRange({ wins, decided }: RecordCount): [number, number] | null {
  if (!decided) return null
  const z = 1.96
  const p = wins / decided
  const scale = 1 + z * z / decided
  const center = (p + z * z / (2 * decided)) / scale
  const radius = z * Math.sqrt((p * (1 - p) + z * z / (4 * decided)) / decided) / scale
  return [Math.max(0, center - radius), Math.min(1, center + radius)]
}

type Outcome = 'Win' | 'Loss' | 'Unknown' | 'Manual'
export type TimelineEntry = {
  outcome: Outcome
  before: number | null
  after: number | null
  delta: number | null
  unrated: boolean
  at: number
}

const reading = (value: number) =>
  Number.isInteger(value) && value >= ELO_MIN && value <= ELO_MAX ? value : null

export function analyzePlayer(log: Log, id: string, limit = 0) {
  const subject = log.subjects.get(id)
  const entries = subject?.entries ?? []
  let start = 0
  if (subject && limit > 0 && subject.matches > limit) {
    // Count only games when locating the window, then include every
    // adjustment from that game onward in the displayed rating history.
    let remaining = limit
    for (let i = entries.length - 1; i >= 0; i--) {
      if (entries[i]!.kind === 'match' && --remaining === 0) {
        start = i
        break
      }
    }
  }
  const record = emptyRecord()
  type Pair = ReturnType<typeof encountersFor>
  const encounters = new Map<string, { with: Pair; against: Pair }>()
  const timeline: TimelineEntry[] = []
  let matchElo = 0, rated = 0, adjustments = 0, unrated = 0
  let oddsCount = 0, winsOverExpected = 0, damageCount = 0, totalShare = 0

  for (let i = start; i < entries.length; i++) {
    const entry = entries[i]!
    const result = entry.kind === 'adjust' ? entry.event : entry.seat
    const before = reading(result.eloBefore)
    const after = reading(result.eloAfter)
    const delta = before !== null && after !== null && result.delta === after - before
      ? result.delta : null
    const point = { before, after, delta, at: entry.event.createdAt }
    if (entry.kind === 'adjust') {
      adjustments++
      timeline.push({ ...point, outcome: 'Manual', unrated: false })
      continue
    }
    const { event, seat, team } = entry
    const decided = Number.isInteger(event.winner) && event.winner >= 0 && event.winner < event.teams.length
    const won = decided && event.winner === team
    const count = (row: RecordCount) => {
      row.games++
      if (decided) row.decided++
      if (won) row.wins++
    }
    count(record)
    const unscored = seat.breakdown?.unrated === true
    timeline.push({
      ...point, outcome: !decided ? 'Unknown' : won ? 'Win' : 'Loss', unrated: unscored,
    })
    if (unscored) unrated++
    else if (delta !== null) {
      rated++
      matchElo += delta
    }
    const share = seat.breakdown?.winShare
    if (decided && typeof share === 'number' && share >= 0 && share <= 1) {
      oddsCount++
      winsOverExpected += Number(won) - share
    }
    const side = event.teams[team]!.players
    const damage = side.reduce((sum, player) => sum + player.damage, 0)
    if (side.length > 1 && damage > 0) {
      damageCount++
      totalShare += seat.damage / damage
    }
    event.teams.forEach(({ players }, sideIndex) => {
      for (const other of players) {
        if (!other.tracked || !other.id || other.id === id) continue
        const pair = encounters.get(other.id) ?? { with: encountersFor(), against: encountersFor() }
        const row = sideIndex === team ? pair.with : pair.against
        count(row)
        row.form.push(!decided ? 'Unknown' : won ? 'Win' : 'Loss')
        if (row.form.length > 5) row.form.shift()
        encounters.set(other.id, pair)
      }
    })
  }
  const pairs = (mode: 'with' | 'against') => [...encounters].flatMap(([otherId, pair]) => {
    const games = pair[mode]
    if (!games.games) return []
    // Exclude games where the same person played on the opposite side of the split.
    const apart = {
      games: record.games - pair.with.games - pair.against.games,
      decided: record.decided - pair.with.decided - pair.against.decided,
      wins: record.wins - pair.with.wins - pair.against.wins,
    }
    return [{ id: otherId, name: log.subjects.get(otherId)!.name, ...games, apart }]
  }).sort((a, b) => b.games - a.games || a.name.localeCompare(b.name))

  return {
    record, matchElo: rated ? matchElo : null, rated, adjustments, unrated,
    oddsCount, winsOverExpected: oddsCount ? winsOverExpected : null,
    damageCount, damageShare: damageCount ? totalShare / damageCount : null,
    timeline, teammates: pairs('with'), opponents: pairs('against'),
  }
}

export type PlayerReport = ReturnType<typeof analyzePlayer>

/** Explicit numeric allowlist. No records, players, pairings or free text leave the panel. */
export function exportSummary(report: PlayerReport, loaded: number, total: number, limit: number) {
  return {
    version: 1, loadedEntries: loaded, retainedEntries: total, matchLimit: limit || null,
    matches: report.record.games, knownOutcomes: report.record.decided, wins: report.record.wins,
    winRange95: winRange(report.record),
    matchEloChange: report.matchElo, ratedMatches: report.rated, unratedMatches: report.unrated,
    manualChanges: report.adjustments, matchesWithOdds: report.oddsCount,
    winsOverExpected: report.winsOverExpected,
    matchesWithTeamDamage: report.damageCount, averageTeamDamageShare: report.damageShare,
  }
}
