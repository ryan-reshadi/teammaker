import { expect, test } from 'bun:test'
import { planSession, type SessionOptions } from '../src/shared/sessionPlan'
import { spreadFromSums } from '../src/shared/balance'

const people = (count: number) => Array.from({ length: count }, (_, i) => ({
  id: String(i), name: 'Player ' + i, elo: i ? 500 : 0, skill: 5,
  tags: [], createdAt: 0, updatedAt: 0, emails: ['private@example.test'],
}))
function options(n: number): SessionOptions {
  return { teams: 2, capacity: 4, equal: true, allowance: 50,
    attendance: Array.from({ length: n }, () => new Map()) }
}

test('four tied players get every teammate once and all six opponent pairs twice', () => {
  const players = people(4)
  const before = structuredClone(players)
  const plan = planSession(players, options(3))
  expect(plan.map(r => r.repeatedTeammates)).toEqual([0, 0, 0])
  expect(plan.map(r => r.repeatedOpponents)).toEqual([0, 2, 4])
  expect(plan.every(r => r.config.spread === 0 && r.config.teams[0]!.sum === 1000)).toBe(true)
  expect(planSession(players, options(3))).toEqual(plan)
  expect(players).toEqual(before)
  expect(JSON.stringify(plan)).not.toContain('private')
})

test('one rest each across nine rounds with past bench counts as the first tie break', () => {
  const plan = planSession(people(9), { ...options(9), priorBenches: { '0': 4 } })
  expect(plan[0]!.config.benchedIds).toEqual(['1'])
  expect(plan.flatMap(r => r.config.benchedIds).sort()).toEqual(people(9).map(p => p.id))
})

test('reserve spots and absences are distinct from a rest and impossible rounds are named', () => {
  const config = options(2)
  config.attendance[0] = new Map([['0', 'play'], ['1', 'absent']])
  const [first] = planSession(people(6), config)
  expect(first!.absent).toEqual(['1'])
  expect(first!.config.benchedIds).toEqual(['2'])
  expect(first!.config.teams.flatMap(t => t.players).some(p => p.id === '0')).toBe(true)
  config.attendance[1] = new Map(people(5).map(p => [p.id, 'play']))
  expect(() => planSession(people(5), config)).toThrow('Round 2')
  expect(() => planSession(people(2), config)).toThrow('Round 1')
})

test('all sizes keep each present player once, even with uneven teams and a tight budget', () => {
  for (const n of [5, 7, 8, 9, 13, 27, 80, 200]) {
    const roster = people(n).map((p, i) => ({ ...p, elo: 100 + i * 137 % 900 }))
    const plan = planSession(roster, { ...options(3), equal: false,
      teams: Math.min(8, Math.ceil(n / 3)), allowance: 0, capacity: 10 })
    for (const { config, bestSpread } of plan) {
      const ids = config.teams.flatMap(t => t.players.map(p => p.id))
      expect([...ids, ...config.benchedIds].sort()).toEqual(roster.map(p => p.id).sort())
      expect(config.teams.every(t => t.players.length >= 1 && t.players.length <= 10)).toBe(true)
      expect(config.spread).toBeCloseTo(bestSpread)
      expect(config.spread).toBeCloseTo(spreadFromSums(config.teams.map(t =>
        ({ sum: t.sum, playerCount: t.players.length }))))
    }
  }
})

test('variety can trade a stated allowance for fewer repeated pairings', () => {
  const players = people(4).map((p, i) => ({ ...p, elo: 500 + i * 20 }))
  const tight = planSession(players, { ...options(2), allowance: 0 })
  const varied = planSession(players, options(2))
  expect(tight[1]!.repeatedTeammates).toBe(2)
  expect(varied[1]!.repeatedTeammates).toBe(0)
  expect(varied[1]!.config.spread).toBe(40)
})
