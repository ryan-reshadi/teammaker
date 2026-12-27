import { expect, test } from 'bun:test'
import {
  arrangementSpread,
  solve,
  spreadFromSums,
  suggestSitOuts,
  teamSizeFactor,
  teamSizes,
  teamStrength,
  type Arrangement,
  type SolverPlayer,
} from '../src/shared/balance'
import { expectationsFromStrengths } from '../src/shared/elo'

/** Ratings are elo; the helper takes rating points so the old cases still read. */
const roster = (points: number[]): SolverPlayer[] =>
  points.map((point, index) => ({
    id: `p${index}`,
    name: `Player ${index}`,
    elo: point * 100,
  }))

const T = (points: number) => points * 100

const coverage = (arrangement: Arrangement) =>
  arrangement.teams.flatMap((team) => team.players.map((player) => player.id))

test('the last player can fill the last required place in a wider split', () => {
  const players = roster([1, 1, 1, 1])
  const options = { teamCount: 2, tolerance: 220, maxSizeGap: 2 }
  // Three pairings plus all four choices of the solo player.
  expect(solve(players, options).validCount).toBe(7)
  const result = solve(players, {
    ...options,
    pairRules: [
      { a: 'p0', b: 'p1', kind: 'together' },
      { a: 'p1', b: 'p2', kind: 'together' },
    ],
  })
  expect(result.exhaustive).toBe(true)
  expect(result.validCount).toBe(1)
  expect(result.arrangements[0]!.teams[1]!.players).toEqual([{ ...players[3]!, tags: [] }])
})

test('size weighting keeps an exact tie at zero tolerance', () => {
  // 820 × .975 and 780 × 1.025 both equal 799.5.
  const result = solve(roster([8.2, 3.9, 3.9]), {
    teamCount: 2, tolerance: 0,
    pairRules: [{ a: 'p1', b: 'p2', kind: 'together' }],
  })
  expect(result.validCount).toBe(1)
  expect(result.arrangements[0]!.spread).toBe(0)
  expect(result.arrangements[0]!.withinTolerance).toBe(true)
  expect(spreadFromSums([{ sum: 820, playerCount: 1 }, { sum: 780, playerCount: 2 }])).toBe(0)
  expect(arrangementSpread([{ strength: 400 }, { strength: 400.025 }])).toBeCloseTo(.025, 8)
})

test('wider searches agree with every two-team partition on small rosters', () => {
  for (let n = 3; n <= 9; n++) {
    const players = roster([9, 9, 7, 5, 4, 3, 3, 2, 1].slice(0, n))
    for (const tolerance of [0, 100, 600, 5000]) {
      let expected = 0
      // Fix the first player on team A. Use integer twentieths of an
      // even share to check the 5% weighting independently of the solver.
      for (let mask = 1; mask < (1 << n) - 1; mask += 2) {
        const strength = (side: boolean) => {
          const team = players.filter((_, i) => Boolean(mask & (1 << i)) === side)
          if (Math.abs(team.length - n / 2) > 2) return Infinity
          return team.reduce((s, p) => s + p.elo, 0) * (40 + 2 * team.length - n)
        }
        if (Math.abs(strength(true) - strength(false)) <= 40 * tolerance) expected++
      }
      const result = solve(players, { teamCount: 2, tolerance, maxSizeGap: 2, maxResults: 1000 })
      expect([n, tolerance, result.validCount, result.exhaustive]).toEqual([n, tolerance, expected, true])
    }
  }
})

test('team sizes stay as even as possible', () => {
  expect(teamSizes(8, 2)).toEqual([4, 4])
  expect(teamSizes(7, 3)).toEqual([3, 2, 2])
  expect(teamSizes(5, 5)).toEqual([1, 1, 1, 1, 1])
  expect(teamSizes(9, 4)).toEqual([3, 2, 2, 2])
})

test('a perfect split is found with a tolerance of zero', () => {
  const result = solve(roster([10, 9, 8, 7, 6, 5, 4, 3]), {
    teamCount: 2,
    tolerance: 0,
  })
  expect(result.arrangements.length).toBeGreaterThan(0)
  expect(result.arrangements[0]!.spread).toBe(0)
  expect(result.arrangements[0]!.withinTolerance).toBe(true)
  expect(result.exhaustive).toBe(true)
  expect(result.totalElo).toBe(5200)
})

test('every valid split is counted and each player appears exactly once', () => {
  const players = roster([5, 5, 5, 5, 5, 5])
  const result = solve(players, { teamCount: 3, tolerance: 0 })

  // 6 players into 3 teams of 2: 6!/(2!^3 · 3!) = 15 distinct partitions.
  expect(result.validCount).toBe(15)
  expect(result.exhaustive).toBe(true)
  expect(result.arrangements.length).toBe(12)
  for (const arrangement of result.arrangements) {
    expect(arrangement.spread).toBe(0)
    const ids = coverage(arrangement).sort()
    expect(ids).toEqual(players.map((player) => player.id).sort())
    for (const team of arrangement.teams) expect(team.players).toHaveLength(2)
  }
  // The page shows genuinely different teams, not reshuffles of the same split.
  const keys = result.arrangements.map((arrangement) =>
    arrangement.teams.map((team) => [...team.players.map((p) => p.id)].sort().join('+')).sort().join('|'),
  )
  expect(new Set(keys).size).toBe(keys.length)
})

test('the bound-based search agrees with brute force on a small roster', () => {
  const points = [9, 8, 7, 6, 5, 4, 3, 2]
  const players = roster(points)
  const total = points.reduce((sum, point) => sum + point, 0)

  for (const tolerance of [0, 1, 2, 3, 5]) {
    // Team 0 always holds the best player in canonical order, so every split is
    // one 4-subset of the remaining players.
    let expected = 0
    for (let mask = 0; mask < 1 << 7; mask++) {
      const team = [points[0]!]
      for (let bit = 0; bit < 7; bit++)
        if (mask & (1 << bit)) team.push(points[bit + 1]!)
      if (team.length !== 4) continue
      const sum = team.reduce((value, point) => value + point, 0)
      if (Math.abs(sum - (total - sum)) <= tolerance) expected++
    }
    const result = solve(players, {
      teamCount: 2,
      tolerance: T(tolerance),
      maxResults: 500,
      timeBudgetMs: 5000,
      maxNodes: 2_000_000,
    })
    expect({ tolerance, count: result.validCount }).toEqual({ tolerance, count: expected })
    expect(result.exhaustive).toBe(true)
  }
})

test('uneven team sizes are complete: strong players may stand alone', () => {
  const players = roster([9, 9, 8, 8, 7, 7, 6, 6, 5, 4, 3])
  const result = solve(players, {
    teamCount: 8,
    tolerance: 450,
    timeBudgetMs: 5000,
    maxNodes: 2_000_000,
  })
  expect(result.validCount).toBeGreaterThan(0)
  expect(result.exhaustive).toBe(true)
  const best = result.arrangements[0]!
  // Three pairs and five singles: the pairs count for more than their raw sums,
  // so the closest split lands at 447.5 effective elo rather than a raw 400.
  expect(best.spread).toBeCloseTo(447.5, 6)
  expect(best.withinTolerance).toBe(true)
  // Three teams of two, five of one.
  expect(best.teams.map((team) => team.players.length).sort()).toEqual([
    1, 1, 1, 1, 1, 2, 2, 2,
  ])
  // The two best players are not forced into the pair teams.
  expect(coverage(best).sort()).toEqual(players.map((player) => player.id).sort())
})

test('uneven sizes agree with brute force on a five-player roster', () => {
  const points = [9, 7, 5, 3, 1]
  const players = roster(points)
  const elos = players.map((player) => player.elo)
  const totalElo = elos.reduce((sum, elo) => sum + elo, 0)
  const reference = elos.length / 2
  // Teams of 3 and 2: every partition is one choice of the two-player team. The
  // pair is the smaller team, so its total counts less than the trio's.
  const spreads: number[] = []
  for (let a = 0; a < elos.length; a++) {
    for (let b = a + 1; b < elos.length; b++) {
      const small = elos[a]! + elos[b]!
      spreads.push(
        Math.abs(
          teamStrength(small, 2, reference) -
            teamStrength(totalElo - small, 3, reference),
        ),
      )
    }
  }
  for (const tolerance of [0, 1, 2, 3, 4, 6]) {
    const expected = spreads.filter((spread) => spread <= T(tolerance)).length
    const result = solve(players, {
      teamCount: 2,
      tolerance: T(tolerance),
      maxResults: 500,
      timeBudgetMs: 5000,
      maxNodes: 2_000_000,
    })
    expect({ tolerance, count: result.validCount }).toEqual({
      tolerance,
      count: expected,
    })
    expect(result.exhaustive).toBe(true)
  }
})

test('a wider shape is generated only behind every even split', () => {
  // Two strong players and five weaker ones: the even 3 v 4 splits all land at
  // 387.5 effective elo, while 2 v 5 reaches 237.5. The lopsided shape is the
  // tighter split but still ranks last because its sizes are further apart.
  const players = roster([10, 10, 3, 3, 3, 3, 3])
  const result = solve(players, {
    teamCount: 2,
    tolerance: T(4),
    maxSizeGap: 2,
    timeBudgetMs: 5000,
    maxNodes: 2_000_000,
  })
  const sizesOf = (arrangement: Arrangement) =>
    arrangement.teams.map((team) => team.players.length).sort((a, b) => a - b)

  expect(result.arrangements[0]!.spread).toBeCloseTo(387.5, 6)
  expect(sizesOf(result.arrangements[0]!)).toEqual([3, 4])

  const wide = result.arrangements.find(
    (arrangement) => sizesOf(arrangement)[0] === 2,
  )
  expect(wide).toBeDefined()
  expect(sizesOf(wide!)).toEqual([2, 5])
  expect(wide!.spread).toBeCloseTo(237.5, 6)
  expect(wide!.withinTolerance).toBe(true)
  expect(wide).toBe(result.arrangements[result.arrangements.length - 1]!)

  // Ranking never lets a wider shape jump ahead of a tighter one.
  const gaps = result.arrangements.map(
    (arrangement) =>
      Math.max(...sizesOf(arrangement)) - Math.min(...sizesOf(arrangement)),
  )
  expect(gaps).toEqual([...gaps].sort((a, b) => a - b))
})

test('a wider shape needs the allowance and a tolerance that admits it', () => {
  const players = roster([10, 10, 3, 3, 3, 3, 3])

  // Without the allowance the even shapes are the whole search: 3 v 4 at its
  // tightest, never a team of two.
  const evenOnly = solve(players, { teamCount: 2, tolerance: T(4) })
  expect(evenOnly.validCount).toBeGreaterThan(0)
  for (const arrangement of evenOnly.arrangements)
    expect(
      arrangement.teams.map((team) => team.players.length).sort(),
    ).toEqual([3, 4])

  // With it, 2 v 5 is generated when the tolerance is too tight for 3 v 4.
  const tight = solve(players, {
    teamCount: 2,
    tolerance: T(3),
    maxSizeGap: 2,
  })
  expect(tight.validCount).toBeGreaterThan(0)
  expect(tight.arrangements[0]!.withinTolerance).toBe(true)
  expect(tight.arrangements[0]!.spread).toBeCloseTo(237.5, 6)
  expect(
    tight.arrangements[0]!.teams.map((team) => team.players.length).sort(),
  ).toEqual([2, 5])
})

test('the size factor only moves teams away from an even share', () => {
  expect(teamSizeFactor(4, 4)).toBe(1)
  expect(teamSizeFactor(5, 5)).toBe(1)
  expect(teamStrength(2000, 3, 2.5)).toBeCloseTo(2050, 6)
  expect(teamStrength(2000, 2, 2.5)).toBeCloseTo(1950, 6)
})

test('a saved round spread is derived from effective strengths', () => {
  // Three teams of 2400 read level by raw sums, but the 3-player team sits
  // below the 11-player even share, so the old `spread 0` no longer holds.
  expect(
    spreadFromSums([
      { sum: 2400, playerCount: 3 },
      { sum: 2400, playerCount: 4 },
      { sum: 2400, playerCount: 4 },
    ]),
  ).toBeCloseTo(120, 6)
  // Even teams carry no factor, so every saved round of even teams keeps the
  // spread it was saved with.
  expect(
    spreadFromSums([
      { sum: 2400, playerCount: 4 },
      { sum: 2500, playerCount: 4 },
      { sum: 2500, playerCount: 4 },
    ]),
  ).toBeCloseTo(100, 6)
  expect(spreadFromSums([])).toBe(0)
})

test('a saved custom round ignores empty team slots', () => {
  // The two filled teams are compared against their own even share, so the
  // empty column neither widens the spread nor changes the size weighting.
  expect(
    spreadFromSums([
      { sum: 1600, playerCount: 2 },
      { sum: 500, playerCount: 1 },
      { sum: 0, playerCount: 0 },
    ]),
  ).toBeCloseTo(1152.5, 6)
  expect(spreadFromSums([{ sum: 0, playerCount: 0 }])).toBe(0)
})

test('an extra player is worth more than the raw elo total', () => {
  // Five players at the same rating into two teams: 3 and 2.
  const players = roster([5, 5, 5, 5, 5])
  const result = solve(players, { teamCount: 2, tolerance: T(6) })
  const shown = result.arrangements[0]!
  const [three, two] = [...shown.teams].sort(
    (a, b) => b.players.length - a.players.length,
  )
  expect(three!.players).toHaveLength(3)
  expect(two!.players).toHaveLength(2)
  // Raw sums are 1500 and 1000; the size factor moves them to 1537.5 and 975.
  expect(three!.strength).toBeCloseTo(1537.5, 6)
  expect(two!.strength).toBeCloseTo(975, 6)
  expect(shown.spread).toBeCloseTo(562.5, 6)
  // The bigger team's odds rise above what the raw sums alone would give it.
  const weighted = expectationsFromStrengths([three!.strength, two!.strength])
  const raw = expectationsFromStrengths([three!.sum, two!.sum])
  expect(weighted[0]!).toBeGreaterThan(raw[0]!)
})

test('impossible tolerances fall back to the closest achievable split', () => {
  const result = solve(roster([10, 1, 1, 1]), { teamCount: 2, tolerance: 0 })
  expect(result.validCount).toBe(0)
  expect(result.arrangements).toHaveLength(1)
  const best = result.arrangements[0]!
  expect(best.withinTolerance).toBe(false)
  // Two teams of two: every split is {10,1} against {1,1}.
  expect(best.spread).toBe(T(9))
  expect(arrangementSpread(best.teams)).toBe(T(9))
  // The search itself finished: there is genuinely no split inside the tolerance.
  expect(result.exhaustive).toBe(true)
})

test('uneven rosters still place everyone on exactly one team', () => {
  const players = roster([10, 9, 8, 4, 3])
  const result = solve(players, { teamCount: 2, tolerance: T(20) })
  expect(result.arrangements.length).toBeGreaterThan(0)
  for (const arrangement of result.arrangements) {
    expect(coverage(arrangement).sort()).toEqual(
      players.map((player) => player.id).sort(),
    )
    expect(
      arrangement.teams.map((team) => team.players.length).sort(),
    ).toEqual([2, 3])
  }
})

test('a fallback inside the tolerance is not labelled as over it', () => {
  // 11 players into 8 teams can only reach 447.5 effective elo — the pairs
  // count for more than their raw sums — which fits a 450 tolerance and must
  // not be reported as a failed search.
  const players = roster([9, 9, 8, 8, 7, 7, 6, 6, 5, 4, 3])
  const impossible = solve(players, { teamCount: 8, tolerance: 447 })
  expect(impossible.arrangements[0]!.withinTolerance).toBe(false)
  expect(impossible.arrangements[0]!.spread).toBeCloseTo(447.5, 6)
  const reachable = solve(players, { teamCount: 8, tolerance: 450 })
  expect(reachable.arrangements[0]!.withinTolerance).toBe(true)
  expect(reachable.arrangements[0]!.spread).toBeCloseTo(447.5, 6)
})

test('a short budget stops early but still returns usable teams', () => {
  const players = roster([10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 9, 8, 7, 6, 5, 4])
  const result = solve(players, {
    teamCount: 4,
    tolerance: 0,
    maxNodes: 1,
    timeBudgetMs: 0,
    maxResults: 2,
  })
  expect(result.exhaustive).toBe(false)
  expect(result.arrangements.length).toBeGreaterThan(0)
  expect(result.arrangements[0]!.teams).toHaveLength(4)
  expect(coverage(result.arrangements[0]!).sort()).toEqual(
    players.map((player) => player.id).sort(),
  )
})

test('sit-out suggestions bench the fairest, weakest players first', () => {
  const players = [
    { id: 'a', elo: 900, sittingOut: false },
    { id: 'b', elo: 400, sittingOut: false },
    { id: 'c', elo: 600, sittingOut: false },
    { id: 'd', elo: 300, sittingOut: false },
    { id: 'e', elo: 1000, sittingOut: true },
    { id: 'f', elo: 700, sittingOut: false },
    { id: 'g', elo: 200, sittingOut: false },
    { id: 'h', elo: 500, sittingOut: false },
  ]
  // Seven available across three teams leaves one on the bench: weakest first.
  expect(suggestSitOuts(players, 3, {})).toEqual(['g'])
  // Someone who has already sat gives way to the weakest player who has not.
  expect(suggestSitOuts(players, 3, { g: 3 })).toEqual(['d'])
  expect(suggestSitOuts(players, 3, { g: 3, d: 2, b: 1 })).toEqual(['h'])
  expect(suggestSitOuts(players, 2, {})).toEqual(['g'])
  expect(suggestSitOuts(players.slice(0, 7), 3, {})).toEqual([])
})

test('sitting-out players are only ever excluded by the caller', () => {
  const players = roster([9, 9, 1, 1])
  const available = players.filter((player) => player.id !== 'p2' && player.id !== 'p3')
  const result = solve(available, { teamCount: 2, tolerance: 0 })
  expect(result.playerCount).toBe(2)
  expect(result.arrangements[0]!.spread).toBe(0)
  expect(coverage(result.arrangements[0]!).sort()).toEqual(['p0', 'p1'])
})

test('pair rules are hard and every returned split keeps them', () => {
  const players = roster([9, 8, 7, 6, 5, 4])
  const result = solve(players, {
    teamCount: 2,
    tolerance: T(20),
    pairRules: [
      { a: 'p0', b: 'p1', kind: 'together' },
      { a: 'p2', b: 'p3', kind: 'apart' },
    ],
  })
  expect(result.pairRules).toBe(2)
  expect(result.constraintFailure).toBe(false)
  expect(result.arrangements.length).toBeGreaterThan(0)
  for (const arrangement of result.arrangements) {
    const teamOf = new Map(
      arrangement.teams.flatMap((team, index) =>
        team.players.map((player) => [player.id, index] as const),
      ),
    )
    expect(teamOf.get('p0')).toBe(teamOf.get('p1'))
    expect(teamOf.get('p2')).not.toBe(teamOf.get('p3'))
  }
})

test('an impossible pair rule returns no split instead of a violating fallback', () => {
  const result = solve(roster([5, 5]), {
    teamCount: 2,
    tolerance: 0,
    pairRules: [{ a: 'p0', b: 'p1', kind: 'together' }],
  })
  expect(result.validCount).toBe(0)
  expect(result.exhaustive).toBe(true)
  expect(result.constraintFailure).toBe(true)
  expect(result.arrangements).toHaveLength(0)
})

test('pair rules hold across three uneven teams', () => {
  const players = roster([9, 8, 7, 6, 5, 4, 3])
  const result = solve(players, {
    teamCount: 3,
    tolerance: T(20),
    pairRules: [
      { a: 'p0', b: 'p1', kind: 'together' },
      { a: 'p2', b: 'p3', kind: 'apart' },
    ],
  })
  expect(result.constraintFailure).toBe(false)
  expect(result.arrangements.length).toBeGreaterThan(0)
  for (const arrangement of result.arrangements) {
    expect(arrangement.teams.map((team) => team.players.length).sort()).toEqual([
      2, 2, 3,
    ])
    const teamOf = new Map(
      arrangement.teams.flatMap((team, index) =>
        team.players.map((player) => [player.id, index] as const),
      ),
    )
    expect(teamOf.get('p0')).toBe(teamOf.get('p1'))
    expect(teamOf.get('p2')).not.toBe(teamOf.get('p3'))
  }
})

test('unknown and self pair rules are ignored, and apart wins a conflict', () => {
  const players = roster([9, 8, 7, 6])
  const result = solve(players, {
    teamCount: 2,
    tolerance: 0,
    pairRules: [
      { a: 'missing', b: 'p0', kind: 'together' },
      { a: 'p0', b: 'p0', kind: 'apart' },
      { a: 'p0', b: 'p1', kind: 'together' },
      { a: 'p0', b: 'p1', kind: 'apart' },
    ],
  })
  expect(result.pairRules).toBe(1)
  expect(result.constraintFailure).toBe(false)
  for (const arrangement of result.arrangements) {
    const teamOf = new Map(
      arrangement.teams.flatMap((team, index) =>
        team.players.map((player) => [player.id, index] as const),
      ),
    )
    expect(teamOf.get('p0')).not.toBe(teamOf.get('p1'))
  }
})

test('role allowance can trade a little spread for fuller coverage', () => {
  const players = [
    { id: 'a', name: 'A', elo: 600, tags: ['igl'] },
    { id: 'b', name: 'B', elo: 600, tags: ['igl'] },
    { id: 'c', name: 'C', elo: 800, tags: [] },
    { id: 'd', name: 'D', elo: 400, tags: [] },
  ]
  const tight = solve(players, { teamCount: 2, tolerance: T(4) })
  expect(tight.arrangements[0]!.spread).toBe(0)
  expect(tight.roleAllowance).toBe(0)
  expect(
    solve(players, { teamCount: 2, tolerance: T(4), roleAllowance: 0 }).arrangements,
  ).toEqual(tight.arrangements)

  const slightly = solve(players, {
    teamCount: 2,
    tolerance: T(4),
    roleAllowance: T(0.5),
  })
  expect(slightly.arrangements[0]!.spread).toBe(0)

  const allowed = solve(players, {
    teamCount: 2,
    tolerance: T(4),
    roleAllowance: T(4),
  })
  expect(allowed.roleAllowance).toBe(400)
  expect(allowed.arrangements[0]!.spread).toBe(400)
  for (const team of allowed.arrangements[0]!.teams)
    expect(team.players.some((player) => player.tags?.includes('igl'))).toBe(true)

  const rolesOff = solve(players, {
    teamCount: 2,
    tolerance: T(4),
    roleAllowance: T(4),
    spreadRoles: false,
  })
  expect(rolesOff.roleAllowance).toBe(0)
  expect(rolesOff.arrangements[0]!.spread).toBe(0)
})
