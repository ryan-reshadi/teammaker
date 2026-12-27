import { expect, test } from 'bun:test'
import type { AdjustEventView, MatchEventView, MatchPlayerResult } from '../src/shared/elo'
import type { Player } from '../src/shared/types'
import { emptyFilters, filterLog, indexExplorer, planLogExport, type LogFilters } from '../src/client/logExplorer'
import { MAX_BATCH_BYTES, MAX_BATCH_MATCHES, parseMatchBatch, reviewMatchBatch } from '../src/client/matchBatch'

const roster: Player[] = ['a', 'b'].map((id) => ({
  id, name: id === 'a' ? 'Álba' : 'Bo', username: 'private-handle',
  emails: ['personal@example.test'], tags: ['unrelated-tag'],
  elo: 500, skill: 5, createdAt: 1, updatedAt: 1,
}))
const seat = (id: string, name: string, tracked = true): MatchPlayerResult => ({
  id, name, tracked, damage: 83, elo: 500, eloBefore: 500, eloAfter: 516, delta: 16,
  breakdown: { k: 32, result: 0.5, performance: 0, winShare: 0.5 },
})
const first: MatchEventView = {
  id: 'internal-id', position: 40, kind: 'match', label: 'Private qualifier', winner: 0,
  createdAt: new Date(2026, 2, 8, 23, 59, 59, 999).getTime(), updatedAt: 0,
  teams: [
    { players: [seat('a', 'Former name'), seat('discard-random-id', 'Casey', false)] },
    { players: [seat('b', 'Bo')] },
  ],
}
const change: AdjustEventView = {
  id: 'manual-id', position: 47, kind: 'adjust', playerId: 'a', name: 'Álba',
  eloBefore: 516, eloAfter: 700, delta: 184, reason: 'Calibration note',
  createdAt: new Date(2026, 2, 8, 0).getTime(), updatedAt: 0,
}
const second: MatchEventView = {
  ...first, id: 'second-id', position: 50, label: 'Final', winner: 2,
  createdAt: new Date(2026, 2, 9, 0).getTime(),
  teams: [...first.teams, { players: [seat('archived', 'Bo')] }],
}
const log = indexExplorer([second, first, change, second], roster)
const search = (filters: Partial<LogFilters>) => filterLog(log.rows, { ...emptyFilters, ...filters })
  .map(({ event }) => event.position)

test('search combines label, historical and current names, retaining the original log positions', () => {
  expect(search({})).toEqual([50, 47, 40])
  expect(search({ query: '  ALBA    qualifier former ' })).toEqual([40])
  expect(search({ query: 'CASEY' })).toEqual([50, 40])
  expect(search({ query: 'alba calibration', kind: 'adjust' })).toEqual([47])
  expect(search({ query: 'private-handle' })).toEqual([])
  expect(search({ query: 'personal@example.test' })).toEqual([])
  expect(log.options.map(({ id }) => id).sort()).toEqual(['a', 'archived', 'b'])
  expect(log.options.find(({ id }) => id === 'archived')!.label).toContain('Log only')
  expect(search({ playerId: 'archived' })).toEqual([50])
})

test('team and player outcomes exclude adjustments, random seats and absent players', () => {
  expect(search({ kind: 'match' })).toEqual([50, 40])
  expect(search({ outcome: 'team-3' })).toEqual([50])
  expect(search({ playerId: 'a', outcome: 'win' })).toEqual([40])
  expect(search({ playerId: 'a', outcome: 'loss' })).toEqual([50])
  expect(search({ playerId: 'b', outcome: 'loss' })).toEqual([50, 40])
  expect(search({ playerId: 'archived', outcome: 'loss' })).toEqual([])
  expect(search({ playerId: 'discard-random-id' })).toEqual([])
  expect(search({ outcome: 'loss' })).toEqual([])
})

test('date endpoints include the full local day even across a daylight saving boundary', () => {
  expect(search({ from: '2026-03-08', to: '2026-03-08' })).toEqual([47, 40])
  expect(search({ from: '2026-03-09' })).toEqual([50])
  expect(search({ to: '2026-03-08' })).toEqual([47, 40])
  expect(search({ from: '2026-03-09', to: '2026-03-08' })).toEqual([])
})

test('export round-trips exactly the filtered teams through the workbench, without account or rating data', () => {
  const rows = filterLog(log.rows, { ...emptyFilters, to: '2026-03-08' })
  const plan = planLogExport(rows)
  expect(plan).toMatchObject({ adjustments: 1, matches: 1, invalid: 0, placements: 0 })
  const json = plan.parts[0]!.json
  expect(JSON.parse(json)).toEqual({ matches: [{
    winner: 0,
    teams: [
      { players: [
        { id: 'a', name: 'Former name', damage: 83, tracked: true },
        { name: 'Casey', damage: 83, tracked: false },
      ] },
      { players: [{ id: 'b', name: 'Bo', damage: 83, tracked: true }] },
    ],
  }] })
  const { matches } = parseMatchBatch(json, roster)
  const [review] = reviewMatchBatch(matches, roster, [first])
  expect(review!.input!.teams[0]!.players[0]).toMatchObject({ id: 'a', name: 'Álba' })
  expect(review!.input!.teams[0]!.players[1]!.tracked).toBe(false)
  expect(review!.warning!.text).toContain('Same result')
  const labeled = planLogExport(log.rows, true).parts[0]!.json
  const batch = parseMatchBatch(labeled, roster)
  expect(batch.matches.map(({ label }) => label)).toEqual(['Private qualifier', 'Final'])
  expect(reviewMatchBatch(batch.matches, roster, [])[1]!.issue).toContain('Choose a roster player')
})

test('unsupported placements, missing winners and unusable scores cannot silently become ordinary games', () => {
  const placement = { ...first, id: 'placed', placement: true }
  const legacy = { ...first, id: 'legacy', places: [2, 1] }
  const missing = { ...first, id: 'unknown', winner: -1 }
  const invalid = { ...first, id: 'empty', teams: [{ players: [] }, first.teams[1]!] }
  const entries = indexExplorer([placement, legacy, missing, invalid, change], roster).rows
  const other = filterLog(entries, { ...emptyFilters, outcome: 'other' })
  expect(other).toHaveLength(3)
  expect(filterLog(other, { ...emptyFilters, playerId: 'a', outcome: 'win' })).toHaveLength(0)
  expect(planLogExport(entries)).toEqual({
    adjustments: 1, placements: 2, invalid: 2, matches: 0, parts: [],
  })
})

test('batch files preserve playing order across the count limit, independent of timestamps', () => {
  const many = Array.from({ length: MAX_BATCH_MATCHES + 1 }, (_, position) => ({
    ...first, id: String(position), label: String(position), position, createdAt: 500 - position,
  }))
  const rows = indexExplorer(many, roster).rows
  const { parts } = planLogExport(rows, true)
  expect(parts.map((part) => part.count)).toEqual([MAX_BATCH_MATCHES, 1])
  const labels = parts.flatMap(({ json }) => parseMatchBatch(json, roster).matches.map(({ label }) => label))
  expect(labels).toEqual(many.map((event) => event.label))
  expect(rows[0]!.event.position).toBe(MAX_BATCH_MATCHES)
})

test('multibyte names and IDs split at the workbench byte limit without dropping results', () => {
  const teams = Array.from({ length: 8 }, (_, team) => ({
    players: Array.from({ length: 10 }, (_, slot) => seat('界'.repeat(60) + team + slot, '星'.repeat(40))),
  }))
  const many = Array.from({ length: MAX_BATCH_MATCHES }, (_, position) => ({
    ...first, id: String(position), teams, position,
  }))
  const { parts, matches } = planLogExport(indexExplorer(many, []).rows)
  expect(parts.length).toBeGreaterThan(1)
  expect(matches).toBe(many.length)
  for (const { json, count } of parts) {
    expect(new TextEncoder().encode(json).length).toBeLessThanOrEqual(MAX_BATCH_BYTES)
    expect(JSON.parse(json).matches).toHaveLength(count)
  }
})
