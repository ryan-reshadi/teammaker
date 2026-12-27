import {
  MAX_DAMAGE, MAX_MATCH_PLAYERS, MAX_MATCH_TEAMS, PLACEMENT_FORMULA,
  type MatchEventView, type RatingEventView,
} from '../shared/elo'
import { cleanText } from '../shared/text'
import type { Player } from '../shared/types'
import { MAX_BATCH_BYTES, MAX_BATCH_MATCHES } from './matchBatch'

export type LogFilters = {
  query: string
  playerId: string
  kind: 'all' | 'match' | 'adjust'
  outcome: 'all' | 'win' | 'loss' | 'other' | `team-${number}`
  from: string
  to: string
}

export const emptyFilters: LogFilters = {
  query: '', playerId: '', kind: 'all', outcome: 'all', from: '', to: '',
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Date inputs are calendar days on this device, independent of UTC and DST. */
function localDay(timestamp: number) {
  const date = new Date(timestamp)
  if (!Number.isFinite(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return [String(date.getFullYear()).padStart(4, '0'), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

function isPlacement(event: MatchEventView) {
  return ('placement' in event && event.placement === true) || 'places' in event ||
    ('formula' in event && event.formula === PLACEMENT_FORMULA)
}

/** Compute searchable text and membership once per loaded log, not per keystroke. */
export function indexExplorer(events: readonly RatingEventView[], players: readonly Player[]) {
  const roster = new Map(players.map(({ id, name }) => [id, name]))
  const names = new Map(roster)
  const ordered = [...new Map(events.map((event) => [event.id, event])).values()].sort(
    (a, b) => a.position - b.position || a.createdAt - b.createdAt || a.id.localeCompare(b.id),
  )
  let teamCount = 2
  const rows = ordered.map((event) => {
    const members = new Map<string, number>()
    const terms: string[] = []
    const add = (id: string | null, name: string, team: number) => {
      terms.push(name)
      if (!id) return
      members.set(id, team)
      const current = roster.get(id)
      if (current && current !== name) terms.push(current)
      names.set(id, current || name)
    }
    const placement = event.kind === 'match' && isPlacement(event)
    let winner: number | null = null
    if (event.kind === 'adjust') {
      terms.push(event.reason)
      add(event.playerId, event.name, -1)
    } else {
      terms.push(event.label)
      teamCount = Math.max(teamCount, event.teams.length)
      if (!placement && Number.isInteger(event.winner) && event.winner >= 0 && event.winner < event.teams.length)
        winner = event.winner
      event.teams.forEach((team, index) => {
        for (const player of team.players) add(player.tracked ? player.id : null, player.name, index)
      })
    }
    return { event, day: localDay(event.createdAt), members, text: fold(terms.join('\n')), placement, winner }
  }).reverse()
  const counts = new Map<string, number>()
  const options = [...names].map(([id, name]) => {
    const label = name || 'Unknown player'
    const n = (counts.get(label) ?? 0) + 1
    counts.set(label, n)
    return {
      id, label: label + (n > 1 ? ' (' + n + ')' : '') + (roster.has(id) ? '' : ' · Log only'),
    }
  }).sort((a, b) => a.label.localeCompare(b.label))
  return { rows, options, teamCount }
}

export type LogRow = ReturnType<typeof indexExplorer>['rows'][number]

export function filterLog(rows: readonly LogRow[], filters: LogFilters) {
  const { kind, playerId, from, to, outcome } = filters
  const words = fold(filters.query).split(/\s+/).filter(Boolean)
  return rows.filter(({ event, day, members, text, winner }) => {
    if (kind !== 'all' && event.kind !== kind) return false
    if ((from || to) && (!day || (from && day < from) || (to && day > to))) return false
    if (playerId && !members.has(playerId)) return false
    if (!words.every((word) => text.includes(word))) return false
    if (outcome === 'all') return true
    if (event.kind !== 'match') return false
    if (winner === null) return outcome === 'other'
    if (outcome === 'win' || outcome === 'loss') {
      const team = members.get(playerId)
      return team !== undefined && (team === winner) === (outcome === 'win')
    }
    return outcome === 'team-' + (winner + 1)
  })
}

/** Copy only fields the workbench needs. Never serialize a log or roster object. */
function portableMatch(event: MatchEventView, labels: boolean) {
  const seen = new Set<string>()
  let damage = 0
  if (event.teams.length < 2 || event.teams.length > MAX_MATCH_TEAMS ||
      (labels && event.label.length > 60)) return null
  for (const team of event.teams) {
    if (!team.players.length || team.players.length > MAX_MATCH_PLAYERS) return null
    for (const player of team.players) {
      const name = cleanText(player.name).trim()
      if (!name || name.length > 40 || !Number.isInteger(player.damage) ||
          player.damage < 0 || player.damage > MAX_DAMAGE) return null
      if (player.tracked) {
        if (!player.id || seen.has(player.id)) return null
        seen.add(player.id)
      }
      damage += player.damage
    }
  }
  if (!seen.size || !damage) return null
  return {
    ...(labels ? { label: cleanText(event.label) } : {}),
    winner: event.winner,
    teams: event.teams.map(({ players }) => ({
      players: players.map((seat) => ({
        ...(seat.tracked ? { id: seat.id } : {}),
        name: cleanText(seat.name).trim(), tracked: seat.tracked, damage: seat.damage,
      })),
    })),
  }
}

/** The list is newest first. The workbench appends in file order, oldest first. */
export function planLogExport(rows: readonly LogRow[], labels = false) {
  const parts: { json: string; count: number }[] = []
  const encoder = new TextEncoder()
  const prefix = '{"matches":['
  const suffix = ']}'
  const overhead = prefix.length + suffix.length
  let bytes = overhead
  let items: string[] = []
  let adjustments = 0, placements = 0, invalid = 0, matches = 0
  const finish = () => {
    if (items.length) parts.push({ json: prefix + items.join(',') + suffix, count: items.length })
    items = []
    bytes = overhead
  }
  for (let i = rows.length - 1; i >= 0; i--) {
    const { event, placement, winner } = rows[i]!
    if (event.kind === 'adjust') { adjustments++; continue }
    if (placement) { placements++; continue }
    const data = winner === null ? null : portableMatch(event, labels)
    if (!data) { invalid++; continue }
    const json = JSON.stringify(data)
    const size = encoder.encode(json).byteLength
    if (size + overhead > MAX_BATCH_BYTES) { invalid++; continue }
    if (items.length === MAX_BATCH_MATCHES || bytes + size + 1 > MAX_BATCH_BYTES) finish()
    bytes += size + (items.length ? 1 : 0)
    items.push(json)
    matches++
  }
  finish()
  return { parts, matches, adjustments, placements, invalid }
}
