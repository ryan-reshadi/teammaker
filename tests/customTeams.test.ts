import { expect, test } from 'bun:test'
import {
  assignPlayer,
  compareTeams,
  customArrangement,
  emptyTeams,
  reconcileTeams,
  resizeTeams,
  teamOfPlayer,
  unassignPlayer,
} from '../src/client/customTeams'
import { solve, suggestSitOuts, teamStrength } from '../src/shared/balance'
import { optimize } from '../src/shared/optimize'
import type { Player } from '../src/shared/types'

const player = (id: string, name: string, elo: number): Player => ({
  id,
  name,
  elo,
  skill: Math.round(elo / 100),
  tags: [],
  createdAt: 0,
  updatedAt: 0,
})

const players = [
  player('a', 'Ada', 900),
  player('b', 'Bo', 700),
  player('c', 'Cy', 500),
  player('d', 'Dee', 300),
]

test('unrated players get the first-match seed in all builders and bench ties', () => {
  const pair = [player('a', 'Ada', 0), player('b', 'Bo', 500)]
  const manual = customArrangement([['a'], ['b']], pair, [], 0)
  const balanced = solve(pair, { teamCount: 2, tolerance: 0 })
  const optimized = optimize(pair, { goals: [{ size: 1, tags: [] }, { size: 1, tags: [] }] })
  expect(manual.odds).toEqual([0.5, 0.5])
  expect(balanced.validCount).toBe(1)
  expect(optimized.bestElo).toBe(1000)
  expect(suggestSitOuts([...pair, player('c', 'Cy', 400)], 2, {})).toEqual(['c'])
  expect(pair[0]!.elo).toBe(0)
})

test('optimized comparisons weight unequal teams and ignore empty goals', () => {
  const result = optimize(['a', 'b', 'c'].map((id) => player(id, id, 500)), {
    goals: [2, 1, 0].map((size) => ({ size, tags: [] })),
  })
  const teams = result.arrangements[0]!.teams
  const view = compareTeams(teams)
  expect(view.spread).toBe(537.5)
  expect(view.odds[2]).toBeNull()
  expect(view.odds[0]! + view.odds[1]!).toBeCloseTo(1)
  expect(teams[0]!.strength).toBe(1000)
})

test('assigning moves a player between teams exactly once', () => {
  let teams = emptyTeams(3)
  teams = assignPlayer(teams, 'a', 0)
  teams = assignPlayer(teams, 'b', 0)
  teams = assignPlayer(teams, 'a', 2)
  expect(teams).toEqual([['b'], [], ['a']])
  expect(teamOfPlayer(teams, 'a')).toBe(2)
  expect(teamOfPlayer(teams, 'missing')).toBeNull()

  teams = unassignPlayer(teams, 'a')
  expect(teams).toEqual([['b'], [], []])
})

test('resizing keeps the teams that remain and adds empty columns', () => {
  const teams = [['a'], ['b', 'c'], ['d']]
  expect(resizeTeams(teams, 2)).toEqual([['a'], ['b', 'c']])
  expect(resizeTeams(teams, 5)).toEqual([['a'], ['b', 'c'], ['d'], [], []])
  expect(teams).toEqual([['a'], ['b', 'c'], ['d']])
})

test('reconciliation drops sat-out and missing players and collapses duplicates', () => {
  const teams = [
    ['a', 'gone', 'a'],
    ['b', 'c'],
  ]
  expect(reconcileTeams(teams, players, ['c'])).toEqual([['a'], ['b']])
})

test('custom stats use the same size weighting and odds as generated teams', () => {
  const teams = [['a', 'd'], ['b'], ['c']]
  const arrangement = customArrangement(teams, players, [], 1000)
  const reference = 4 / 3

  expect(arrangement.assignedCount).toBe(4)
  expect(arrangement.unassignedCount).toBe(0)
  expect(arrangement.teams.map((team) => team.sum)).toEqual([1200, 700, 500])
  expect(arrangement.teams.map((team) => team.strength)).toEqual([
    teamStrength(1200, 2, reference),
    teamStrength(700, 1, reference),
    teamStrength(500, 1, reference),
  ])
  expect(arrangement.comparable).toBe(true)
  expect(arrangement.withinTolerance).toBe(arrangement.spread <= 1000)
  expect(
    arrangement.odds.reduce<number>((sum, odds) => sum + (odds ?? 0), 0),
  ).toBeCloseTo(1, 6)
  expect(arrangement.teams[0]).toBeDefined()
})

test('a draft with fewer than two filled teams has no comparison yet', () => {
  const arrangement = customArrangement([['a'], [], []], players, [], 0)
  expect(arrangement.assignedCount).toBe(1)
  expect(arrangement.unassignedCount).toBe(3)
  expect(arrangement.comparable).toBe(false)
  expect(arrangement.spread).toBe(0)
  expect(arrangement.odds).toEqual([null, null, null])
  expect(arrangement.teams[1]?.sum).toBe(0)
})

test('an empty team slot does not inflate the custom spread', () => {
  const arrangement = customArrangement([['a', 'b'], ['c'], []], players, [], 2000)
  // The even share counts the two teams in play, not the empty column.
  expect(arrangement.reference).toBe(1.5)
  expect(arrangement.teams[2]?.strength).toBe(0)
  expect(arrangement.spread).toBeCloseTo(
    teamStrength(1600, 2, 1.5) - teamStrength(500, 1, 1.5),
    6,
  )
  // Counting the empty column would shrink the reference and widen the gap.
  const withEmptyColumn =
    teamStrength(1600, 2, 4 / 3) - teamStrength(500, 1, 4 / 3)
  expect(arrangement.spread).toBeLessThan(withEmptyColumn)
})

test('unassigned players are named for the bench when a custom round is saved', () => {
  const arrangement = customArrangement([['a']], players, ['d'], 2000)
  expect(arrangement.unassignedIds).toEqual(['b', 'c'])
  expect(arrangement.unassignedCount).toBe(2)
})

test('sat-out players are neither counted nor shown on a custom team', () => {
  const arrangement = customArrangement([['a', 'b'], ['c']], players, ['b'], 300)
  expect(arrangement.teams[0]?.players.map((entry) => entry.id)).toEqual(['a'])
  expect(arrangement.assignedCount).toBe(2)
  expect(arrangement.unassignedCount).toBe(1)
})
