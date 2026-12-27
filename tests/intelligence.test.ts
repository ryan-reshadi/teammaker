import { expect, test } from 'bun:test'
import type { AdjustEventView, MatchEventView, MatchPlayerResult } from '../src/shared/elo'
import { analyzePlayer, exportSummary, indexLog, winRange } from '../src/shared/intelligence'
import type { Player } from '../src/shared/types'

const roster: Player[] = ['a', 'b', 'idle'].map((id) => ({
  id, name: id === 'idle' ? 'Idle' : 'Current name',
  username: 'secret-handle', emails: ['private@example.test'],
  elo: 500, skill: 5, tags: [], createdAt: 1, updatedAt: 1,
}))

const seat = (id: string | null, edit: Partial<MatchPlayerResult> = {}): MatchPlayerResult => ({
  id, tracked: id !== null, name: id ? 'Old name ' + id : 'Random',
  damage: 100, elo: 500, eloBefore: 500, eloAfter: 500, delta: 0, ...edit,
})

const match = (position: number, sides: MatchPlayerResult[][], winner = 0): MatchEventView => ({
  id: 'secret-match-' + position, kind: 'match', label: 'Private game',
  position, createdAt: 1000 - position, updatedAt: 1000,
  teams: sides.map((players) => ({ players })), winner,
})

const manual = (position: number): AdjustEventView => ({
  id: 'manual-' + position, kind: 'adjust', playerId: 'a', name: 'Private name',
  position, createdAt: 1000 - position, updatedAt: 1000, reason: 'Private reason',
  eloBefore: 516, eloAfter: 600, delta: 84,
})

const odds = { winShare: 0.6, result: 0.4, performance: 0, k: 32 }
const opener = match(0, [
  [seat('a', { eloAfter: 516, delta: 16, breakdown: odds }), seat('b'), seat(null, { damage: 200 })],
  [seat('c')],
])
const next = match(2, [[seat('a', { eloBefore: 600, eloAfter: 588, delta: -12 })], [seat('b')]], 1)

test('index uses log order, ignores page overlap, and keeps distinct roster and historical identities', () => {
  const events = [next, manual(1), opener, next]
  const log = indexLog(events, roster)
  expect(events[0]).toBe(next)
  expect(log.loaded).toBe(3)
  expect(log.matches).toBe(2)
  expect(log.choices).toHaveLength(4)
  expect(log.subjects.get('a')!.name).toBe('Current name')
  expect(log.subjects.get('b')!.name).not.toBe(log.subjects.get('a')!.name)
  expect(log.subjects.get('c')!.name).toContain('Log only')
  expect(analyzePlayer(log, 'idle').timeline).toHaveLength(0)
  const result = analyzePlayer(log, 'a')
  expect(result.timeline.map((point) => point.after)).toEqual([516, 600, 588])
  expect(result.record).toEqual({ games: 2, decided: 2, wins: 1 })
  expect(result.matchElo).toBe(4)
  expect(result.adjustments).toBe(1)
  expect(result.oddsCount).toBe(1)
  expect(result.winsOverExpected).toBeCloseTo(0.4)
  expect(result.damageCount).toBe(1)
  expect(result.damageShare).toBeCloseTo(0.25)
})

test('the window counts appearances, keeps subsequent adjustments and excludes missed games', () => {
  const log = indexLog([opener, manual(1), next, match(3, [[seat('c')], [seat('b')]]), manual(4)], roster)
  const result = analyzePlayer(log, 'a', 1)
  expect(result.record).toEqual({ games: 1, decided: 1, wins: 0 })
  expect(result.matchElo).toBe(-12)
  expect(result.timeline.map((point) => point.outcome)).toEqual(['Loss', 'Manual'])
  expect(result.oddsCount).toBe(0)
  expect(result.winsOverExpected).toBeNull()
  expect(result.damageShare).toBeNull()
  expect(result.teammates).toHaveLength(0)
})

test('teammates and opponents have separate records and a shared comparison when apart', () => {
  const unknown = match(5, [[seat('a'), seat('b')], [seat(null)]], -1)
  const log = indexLog([
    opener, next,
    match(3, [[seat('a')], [seat('c')]]),
    match(4, [[seat('a')], [seat('c')], [seat('d')]], 2),
    unknown,
  ], roster)
  const result = analyzePlayer(log, 'a')
  expect(result.record).toEqual({ games: 5, decided: 4, wins: 2 })
  const apart = { games: 2, decided: 2, wins: 1 }
  expect(result.teammates).toHaveLength(1)
  expect(result.teammates[0]).toMatchObject({ id: 'b', games: 2, decided: 1, wins: 1, apart })
  expect(result.opponents.find((row) => row.id === 'b')).toMatchObject({ games: 1, wins: 0, apart })
  expect(result.opponents[0]).toMatchObject({ id: 'c', games: 3, wins: 2 })
})

test('unrated games, missing readings and manual changes do not manufacture Elo or odds', () => {
  const blank = { eloBefore: 0, eloAfter: 0, damage: 0 }
  const log = indexLog([
    match(0, [[seat('a', { ...blank, breakdown: { ...odds, unrated: true } })], [seat(null)]]),
    match(1, [[seat('a', blank), seat('b', { damage: 0 })], [seat('c')]], 1),
  ], roster)
  const result = analyzePlayer(log, 'a')
  expect(result.unrated).toBe(1)
  expect(result.rated).toBe(0)
  expect(result.matchElo).toBeNull()
  expect(result.damageShare).toBeNull()
  expect(result.timeline[0]).toMatchObject({ before: null, after: null, delta: null, unrated: true })
  const only = analyzePlayer(indexLog([manual(5)], roster), 'a')
  expect(only.adjustments).toBe(1)
  expect(only.record.games).toBe(0)
  expect(only.winsOverExpected).toBeNull()
  expect(winRange(only.record)).toBeNull()
})

test('small samples have wide approximate ranges, including perfect runs', () => {
  const one = winRange({ games: 1, decided: 1, wins: 1 })!
  expect(one[0]).toBeCloseTo(0.207, 3)
  expect(one[1]).toBeCloseTo(1)
  const ten = winRange({ games: 10, decided: 10, wins: 5 })!
  expect(ten[0]).toBeCloseTo(0.237, 3)
  expect(ten[1]).toBeCloseTo(0.763, 3)
})

test('recent duo results use only the last five shared games in the selected role', () => {
  const games = Array.from({ length: 7 }, (_, i) =>
    match(i, [[seat('a'), seat('b')], [seat('c')]], i % 2))
  const result = analyzePlayer(indexLog([...games, match(7, [[seat('b')], [seat('a')]])], roster), 'a')
  expect(result.teammates[0]!.form).toEqual(['Win', 'Loss', 'Win', 'Loss', 'Win'])
  expect(result.opponents.find(p => p.id === 'b')!.form).toEqual(['Loss'])
})

test('local export contains only numeric aggregates for the selected window and log coverage', () => {
  const log = indexLog([opener, manual(1), next], roster)
  const result = exportSummary(analyzePlayer(log, 'a', 5), log.loaded, 128, 5)
  expect(result).toMatchObject({
    loadedEntries: 3, retainedEntries: 128, matchLimit: 5, matches: 2, wins: 1,
    matchEloChange: 4, manualChanges: 1, matchesWithOdds: 1,
  })
  for (const value of Object.values(result).flat()) {
    expect(value === null || typeof value === 'number').toBe(true)
  }
  expect(result).not.toHaveProperty('timeline')
  expect(result).not.toHaveProperty('teammates')
  expect(result).not.toHaveProperty('opponents')
})
