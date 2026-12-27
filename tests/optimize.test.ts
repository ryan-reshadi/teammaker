import { expect, test } from 'bun:test'
import type { SolverPlayer } from '../src/shared/balance'
import { optimize } from '../src/shared/optimize'

/** A roster from (id, elo, tags) triples, so each case reads as a lineup. */
const roster = (
  entries: [string, number, string[]?][],
): SolverPlayer[] =>
  entries.map(([id, elo, tags]) => ({ id, name: id.toUpperCase(), elo, tags: tags ?? [] }))

// The search is deterministic; the wider budget keeps these cases exact
// instead of letting them depend on the wall clock.
const SEARCH = { timeBudgetMs: 5000, maxNodes: 2_000_000 } as const

test('a capped pool preserves the best eligible tag score under hard pairs', () => {
  const players = roster([
    ['a', 900], ['b', 800], ['c', 700, ['x']], ['d', 600],
    ['e', 500, ['y']], ['f', 400],
  ])
  const plan = {
    goals: [{ size: 3, tags: ['x'] }, { size: 1, tags: ['y'] }],
    pairRules: [{ a: 'a', b: 'b', kind: 'together' as const }],
    ...SEARCH,
  }
  for (const eloAllowance of [0, 99, 100, 500]) {
    const full = optimize(players, { ...plan, eloAllowance })
    const capped = optimize(players, { ...plan, eloAllowance, maxResults: 1 })
    expect(capped.exhaustive).toBe(true)
    expect(capped.arrangements).toEqual(full.arrangements.slice(0, 1))
    expect(capped.arrangements[0]!.hits).toBe(eloAllowance >= 100 ? 2 : 1)
    expect(capped.arrangements[0]!.totalElo).toBe(eloAllowance >= 100 ? 2900 : 3000)
  }
})

test('each team is filled to its own size with the strongest players', () => {
  const players = roster([
    ['a', 900],
    ['b', 800],
    ['c', 700],
    ['d', 600],
    ['e', 500],
  ])
  const result = optimize(players, {
    goals: [
      { size: 2, tags: [] },
      { size: 3, tags: [] },
    ],
    ...SEARCH,
  })

  expect(result.exhaustive).toBe(true)
  expect(result.slotCount).toBe(5)
  // Five slots and five players: everyone plays and the total is the ceiling.
  expect(result.maxElo).toBe(3500)
  expect(result.bestElo).toBe(3500)
  const best = result.arrangements[0]!
  expect(best.totalElo).toBe(3500)
  expect(best.benchedIds).toEqual([])
  expect(best.teams.map((team) => team.players.length)).toEqual([2, 3])
})

test('a short roster fills what it can and every place is still filled when it can be', () => {
  const result = optimize(
    roster([
      ['a', 900],
      ['b', 800],
      ['c', 700],
      ['d', 600],
      ['e', 500],
    ]),
    {
      goals: [
        { size: 2, tags: [] },
        { size: 2, tags: [] },
      ],
      ...SEARCH,
    },
  )

  const best = result.arrangements[0]!
  expect(best.assignedCount).toBe(4)
  expect(best.benchedIds).toEqual(['e'])
  expect(best.teams.map((team) => team.players.length)).toEqual([2, 2])
  expect(best.totalElo).toBe(result.maxElo)
})

test('an elo allowance trades a weaker player in for a tag goal', () => {
  const players = roster([
    ['a', 900],
    ['b', 880],
    ['c', 860],
    ['d', 840],
    ['e', 800, ['igl']],
    ['f', 500],
  ])
  const goals = [
    { size: 2, tags: ['igl'] },
    { size: 2, tags: [] },
  ]

  const strict = optimize(players, { goals, ...SEARCH })
  expect(strict.maxElo).toBe(3480)
  expect(strict.arrangements[0]!.totalElo).toBe(3480)
  expect(strict.arrangements[0]!.hits).toBe(0)

  const traded = optimize(players, { goals, eloAllowance: 200, ...SEARCH })
  const best = traded.arrangements[0]!
  // The tag-carrying player replaces the 840, so placed elo gives up 40 points
  // and the goal is met.
  expect(best.totalElo).toBe(3440)
  expect(best.hits).toBe(1)
  expect(best.withinAllowance).toBe(true)
  expect(best.teams.map((team) => team.misses.length)).toEqual([0, 0])
})

test('pair rules stay hard: together shares a team, apart never does', () => {
  const players = roster([
    ['a', 900],
    ['b', 880],
    ['c', 700],
    ['d', 680],
  ])
  const result = optimize(players, {
    goals: [
      { size: 2, tags: [] },
      { size: 2, tags: [] },
    ],
    pairRules: [
      { a: 'a', b: 'b', kind: 'together' },
      { a: 'a', b: 'c', kind: 'apart' },
    ],
    ...SEARCH,
  })

  expect(result.constraintFailure).toBe(false)
  expect(result.arrangements.length).toBeGreaterThan(0)
  for (const arrangement of result.arrangements) {
    const teamOf = new Map(
      arrangement.teams.flatMap((team, index) =>
        team.players.map((player) => [player.id, index] as const),
      ),
    )
    expect(teamOf.get('a')).toBe(teamOf.get('b'))
    expect(teamOf.get('a')).not.toBe(teamOf.get('c'))
  }
})

test('an impossible together rule returns no lineup instead of breaking it', () => {
  const result = optimize(
    roster([
      ['a', 900],
      ['b', 880],
    ]),
    {
      goals: [
        { size: 1, tags: [] },
        { size: 1, tags: [] },
      ],
      pairRules: [{ a: 'a', b: 'b', kind: 'together' }],
    },
  )

  expect(result.constraintFailure).toBe(true)
  expect(result.arrangements).toEqual([])
  expect(result.pairRules).toBe(1)
})

test('each team is scored against its own tag goals', () => {
  const players = roster([
    ['sniper', 900, ['sniper']],
    ['support', 880, ['support']],
    ['x', 800],
    ['y', 780],
    ['z', 760],
    ['w', 740],
  ])
  const result = optimize(players, {
    goals: [
      { size: 3, tags: ['sniper'] },
      { size: 3, tags: ['support'] },
    ],
    tagIds: ['sniper', 'support'],
    ...SEARCH,
  })

  expect(result.goalCount).toBe(2)
  const best = result.arrangements[0]!
  expect(best.hits).toBe(2)
  expect(best.teams.map((team) => team.hits)).toEqual([['sniper'], ['support']])
  expect(best.teams.every((team) => team.misses.length === 0)).toBe(true)
})

test('a goal nobody on the roster carries is reported as missing, not ignored', () => {
  const players = roster([
    ['a', 900, ['igl']],
    ['b', 800],
    ['c', 700],
  ])
  const result = optimize(players, {
    goals: [{ size: 3, tags: ['igl', 'sniper'] }],
    tagIds: ['igl', 'sniper'],
  })

  const best = result.arrangements[0]!
  expect(result.goalCount).toBe(2)
  expect(best.hits).toBe(1)
  expect(best.teams[0]!.hits).toEqual(['igl'])
  expect(best.teams[0]!.misses).toEqual(['sniper'])
})

test('unknown tag ids never count as goals', () => {
  const players = roster([
    ['a', 900, ['nope']],
    ['b', 800],
  ])
  const result = optimize(players, {
    goals: [{ size: 2, tags: ['nope'] }],
    tagIds: ['igl'],
  })
  expect(result.goalCount).toBe(0)
  expect(result.arrangements[0]!.hits).toBe(0)
})

test('empty goals produce an empty result', () => {
  const result = optimize(roster([['a', 900]]), { goals: [] })
  expect(result.arrangements).toEqual([])
  expect(result.slotCount).toBe(0)
  expect(result.exhaustive).toBe(true)
})
