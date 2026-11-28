import { expect, test } from 'bun:test'
import {
  replay,
  type MatchEventView,
  type MatchInput,
  type MatchPlayerResult,
  type RatingEvent,
} from '../src/shared/elo'
import {
  deriveProfile,
  mergeBaseline,
  normalizeBaseline,
  sliceProfile,
  viewsFromOutcomes,
} from '../src/shared/profile'

type Seat = {
  id: string | null
  name: string
  damage: number
  before: number
  after: number
  tracked?: boolean
}

const seat = (entry: Seat): MatchPlayerResult => ({
  id: entry.id,
  name: entry.name,
  damage: entry.damage,
  tracked: entry.tracked ?? entry.id !== null,
  elo: entry.before,
  eloBefore: entry.before,
  eloAfter: entry.after,
  delta: entry.after - entry.before,
})

const ada = (before: number, after: number): Seat => ({
  id: 'ada',
  name: 'Ada',
  damage: 100,
  before,
  after,
})

const player = (id: string, name: string, before = 500, after = 500): Seat => ({
  id,
  name,
  damage: 80,
  before,
  after,
})

const match = (
  id: string,
  at: number,
  winner: number,
  teams: Seat[][],
): MatchEventView => ({
  id,
  kind: 'match',
  position: at,
  createdAt: at,
  updatedAt: at,
  label: id,
  winner,
  teams: teams.map((players) => ({ players: players.map(seat) })),
})

const profileOf = (events: MatchEventView[], currentElo = 500) =>
  deriveProfile({ playerId: 'ada', events, currentElo })

test('a profile counts the record, the streak and the elo line', () => {
  const events = [
    match('m1', 1_000, 0, [
      [ada(500, 532), player('bo', 'Bo')],
      [player('cy', 'Cy'), player('di', 'Di')],
    ]),
    match('m2', 2_000, 0, [
      [ada(532, 550), player('bo', 'Bo')],
      [player('cy', 'Cy'), player('di', 'Di')],
    ]),
    match('m3', 3_000, 1, [
      [ada(550, 520), player('bo', 'Bo')],
      [player('cy', 'Cy'), player('di', 'Di')],
    ]),
  ]
  const profile = profileOf(events, 520)

  expect(profile.stats).toMatchObject({
    matches: 3,
    wins: 2,
    losses: 1,
    streak: -1,
    longestWin: 2,
    longestLoss: 1,
    form: ['W', 'W', 'L'],
    currentElo: 520,
    peakElo: 550,
    lowElo: 500,
    avgDamage: 100,
  })
  expect(profile.stats.winRate).toBeCloseTo(2 / 3, 6)
  // The own damage is always 100 of a 340-point lobby.
  expect(profile.stats.avgShare).toBeCloseTo(100 / 340, 6)
  expect(profile.stats.bestWin).toMatchObject({ eventId: 'm1', delta: 32 })
  expect(profile.stats.worstLoss).toMatchObject({ eventId: 'm3', delta: -30 })
  expect(profile.eloSeries.map((point) => point.elo)).toEqual([
    500, 532, 550, 520,
  ])
  expect(profile.recent.map((entry) => [entry.id, entry.won])).toEqual([
    ['m3', false],
    ['m2', true],
    ['m1', true],
  ])
  expect(profile.recent[0]).toMatchObject({ teams: 2, teamSize: 2, damage: 100 })
  expect(profile.coverage).toMatchObject({
    logMatches: 3,
    foldedEvents: 0,
    squashedRemoved: 0,
    squashedAt: null,
  })
})

test('teammates rank most common, least common and best duo', () => {
  const events = [
    match('m1', 1_000, 0, [
      [ada(500, 520), player('bo', 'Bo')],
      [player('di', 'Di')],
    ]),
    match('m2', 2_000, 0, [
      [ada(520, 540), player('bo', 'Bo')],
      [player('di', 'Di')],
    ]),
    match('m3', 3_000, 0, [
      [ada(540, 560), player('bo', 'Bo')],
      [player('cy', 'Cy')],
    ]),
    match('m4', 4_000, 1, [
      [ada(560, 540), player('cy', 'Cy')],
      [player('di', 'Di')],
    ]),
  ]
  const profile = profileOf(events, 540)

  expect(
    profile.teammates.mostCommon.map((entry) => [
      entry.playerId,
      entry.matches,
      entry.wins,
    ]),
  ).toEqual([
    ['bo', 3, 3],
    ['cy', 1, 0],
  ])
  expect(profile.teammates.bestDuo).toMatchObject({
    playerId: 'bo',
    matches: 3,
    winRate: 1,
  })
  expect(profile.teammates.leastCommon).toMatchObject({ playerId: 'cy', matches: 1 })

  const di = profile.rivals.biggest
  expect(di).toMatchObject({
    playerId: 'di',
    matches: 3,
    winsFor: 2,
    winsAgainst: 1,
    duels: 3,
    duelWins: 2,
    damageFor: 300,
    damageAgainst: 240,
  })
})

test('the biggest rival breaks a tie by who has beaten them most', () => {
  const events = [
    match('m1', 1_000, 1, [[ada(500, 480)], [player('di', 'Di')]]),
    match('m2', 2_000, 1, [[ada(480, 460)], [player('di', 'Di')]]),
    match('m3', 3_000, 0, [[ada(460, 490)], [player('di', 'Di')]]),
    match('m4', 4_000, 0, [[ada(490, 520)], [player('cy', 'Cy')]]),
    match('m5', 5_000, 0, [[ada(520, 550)], [player('cy', 'Cy')]]),
    match('m6', 6_000, 1, [[ada(550, 520)], [player('cy', 'Cy')]]),
  ]
  const profile = profileOf(events, 520)

  // Both rivals have three matches; Di has taken two of them.
  expect(profile.rivals.biggest).toMatchObject({
    playerId: 'di',
    matches: 3,
    winsAgainst: 2,
  })
  expect(profile.rivals.toughest).toMatchObject({ playerId: 'di' })
  // Ada has taken two of three from Cy, so Cy is the favourite opponent.
  expect(profile.rivals.favourite).toMatchObject({
    playerId: 'cy',
    winsFor: 2,
    winsAgainst: 1,
  })
  expect(profile.rivals.top).toHaveLength(2)
})

test('three-team lobbies count as opponents but not as duels', () => {
  const profile = profileOf(
    [
      match('m1', 1_000, 2, [
        [ada(500, 500)],
        [player('bo', 'Bo')],
        [player('cy', 'Cy')],
      ]),
    ],
    500,
  )

  expect(profile.rivals.biggest).toMatchObject({
    matches: 1,
    winsAgainst: 1,
    duels: 0,
    duelWins: 0,
  })
  expect(profile.recent[0]).toMatchObject({ teams: 3, teamSize: 1, won: false })
})

test('a random is neither a teammate nor a rival', () => {
  const profile = profileOf(
    [
      match('m1', 1_000, 0, [
        [
          ada(500, 520),
          {
            id: 'random-key',
            name: 'Random',
            damage: 60,
            before: 500,
            after: 500,
            tracked: false,
          },
        ],
        [player('di', 'Di')],
      ]),
    ],
    520,
  )

  expect(profile.teammates.mostCommon).toEqual([])
  expect(profile.teammates.leastCommon).toBeNull()
  expect(profile.rivals.top.map((entry) => entry.playerId)).toEqual(['di'])
})

test('an adjustment moves the elo line without touching the record', () => {
  const profile = deriveProfile({
    playerId: 'ada',
    currentElo: 620,
    events: [
      {
        id: 'adj',
        kind: 'adjust',
        position: 0,
        createdAt: 500,
        updatedAt: 500,
        playerId: 'ada',
        name: 'Ada',
        reason: 'VOD review',
        eloBefore: 520,
        eloAfter: 620,
        delta: 100,
      },
    ],
  })

  expect(profile.stats.matches).toBe(0)
  expect(profile.stats.peakElo).toBe(620)
  expect(profile.stats.lowElo).toBe(520)
  expect(profile.eloSeries.map((point) => point.elo)).toEqual([520, 620])
  expect(profile.recent[0]).toMatchObject({
    id: 'adj',
    kind: 'adjust',
    label: 'VOD review',
    delta: 100,
  })
})

test('a folded baseline and the kept window derive the same profile', () => {
  const events = [
    match('m1', 1_000, 0, [
      [ada(500, 520), player('bo', 'Bo')],
      [player('di', 'Di')],
    ]),
    match('m2', 2_000, 0, [
      [ada(520, 540), player('bo', 'Bo')],
      [player('di', 'Di')],
    ]),
    match('m3', 3_000, 0, [
      [ada(540, 560), player('bo', 'Bo')],
      [player('cy', 'Cy')],
    ]),
    match('m4', 4_000, 1, [
      [ada(560, 540), player('cy', 'Cy')],
      [player('di', 'Di')],
    ]),
  ]
  const whole = profileOf(events, 540)

  const prefix = sliceProfile(events.slice(0, 2), 'ada')
  prefix.foldedEvents = 2
  const baseline = mergeBaseline(null, prefix)
  const folded = deriveProfile({
    playerId: 'ada',
    events: events.slice(2),
    baseline,
    currentElo: 540,
    squashed: { removed: 2, at: 9_000 },
  })

  expect(folded.stats).toMatchObject({
    matches: whole.stats.matches,
    wins: whole.stats.wins,
    losses: whole.stats.losses,
    longestWin: whole.stats.longestWin,
    longestLoss: whole.stats.longestLoss,
    streak: whole.stats.streak,
    peakElo: whole.stats.peakElo,
    lowElo: whole.stats.lowElo,
    form: whole.stats.form,
  })
  // Three straight wins, one of them before the cut.
  expect(folded.stats.longestWin).toBe(3)
  expect(folded.stats.bestWin).toEqual(whole.stats.bestWin)
  expect(folded.stats.worstLoss).toEqual(whole.stats.worstLoss)
  expect(folded.stats.avgShare).toBeCloseTo(whole.stats.avgShare, 6)
  expect(
    folded.teammates.mostCommon.map((entry) => [entry.playerId, entry.matches]),
  ).toEqual(whole.teammates.mostCommon.map((entry) => [entry.playerId, entry.matches]))
  expect(folded.rivals.biggest).toMatchObject({
    playerId: whole.rivals.biggest!.playerId,
    matches: whole.rivals.biggest!.matches,
    winsFor: whole.rivals.biggest!.winsFor,
    winsAgainst: whole.rivals.biggest!.winsAgainst,
    duels: whole.rivals.biggest!.duels,
    duelWins: whole.rivals.biggest!.duelWins,
  })
  // Only the window is left in the log; the summary reports what it covers.
  expect(folded.coverage).toMatchObject({
    logMatches: 2,
    foldedEvents: 2,
    squashedRemoved: 2,
    squashedAt: 9_000,
  })
  // The chart resumes from the rating the cut anchored, then follows the kept
  // events; it is a suffix of the whole log's line.
  expect(folded.eloSeries.map((point) => point.elo)).toEqual([540, 560, 540])
})

test('a second cut merges into the summary it already has', () => {
  const events = [
    match('m1', 1_000, 0, [[ada(500, 520)], [player('di', 'Di')]]),
    match('m2', 2_000, 1, [[ada(520, 500)], [player('di', 'Di')]]),
    match('m3', 3_000, 0, [[ada(500, 520)], [player('di', 'Di')]]),
    match('m4', 4_000, 0, [[ada(520, 540)], [player('di', 'Di')]]),
  ]
  const first = sliceProfile(events.slice(0, 2), 'ada')
  first.foldedEvents = 2
  const once = mergeBaseline(null, first)
  const second = sliceProfile(events.slice(2, 3), 'ada')
  second.foldedEvents = 1
  const twice = mergeBaseline(once, second)
  const profile = deriveProfile({
    playerId: 'ada',
    events: events.slice(3),
    baseline: twice,
    currentElo: 540,
  })

  expect(profile.stats).toMatchObject({
    matches: 4,
    wins: 3,
    losses: 1,
    longestWin: 2,
    streak: 2,
  })
  expect(profile.coverage).toMatchObject({ foldedEvents: 3, logMatches: 1 })
})

test('a destroyed or older baseline is ignored instead of trusted', () => {
  expect(normalizeBaseline(null)).toBeNull()
  expect(normalizeBaseline('nope')).toBeNull()
  expect(normalizeBaseline({ version: 99, matches: 10 })).toBeNull()

  const slice = sliceProfile(
    [match('m1', 1_000, 0, [[ada(500, 520)], [player('di', 'Di')]])],
    'ada',
  )
  const restored = normalizeBaseline(JSON.parse(JSON.stringify(slice)))
  expect(restored).toEqual(slice)

  const profile = deriveProfile({
    playerId: 'ada',
    events: [],
    baseline: normalizeBaseline({ version: 99, matches: 10 }),
    currentElo: 500,
  })
  expect(profile.stats.matches).toBe(0)
})

test('a squash fold can reconstruct the views replay produced', () => {
  const payload: MatchInput = {
    label: 'Duel',
    winner: 0,
    teams: [
      { players: [{ id: 'ada', name: 'Ada', damage: 120, tracked: true }] },
      { players: [{ id: 'bo', name: 'Bo', damage: 80, tracked: true }] },
    ],
  }
  const event: RatingEvent = {
    id: 'e1',
    position: 0,
    kind: 'match',
    createdAt: 1_000,
    updatedAt: 1_000,
    payload,
  }
  const roster = [
    { id: 'ada', name: 'Ada', baseElo: 500 },
    { id: 'bo', name: 'Bo', baseElo: 500 },
  ]
  const { elos, outcomes } = replay([event], roster, 32)
  const views = viewsFromOutcomes([event], outcomes)
  const current = elos.get('ada')!

  expect(views[0]).toMatchObject({ id: 'e1', label: 'Duel', winner: 0 })
  expect(views[0]!.kind === 'match' && views[0]!.teams[0]!.players[0]).toMatchObject(
    {
      id: 'ada',
      eloBefore: 500,
      eloAfter: current,
      delta: current - 500,
    },
  )

  const profile = deriveProfile({
    playerId: 'ada',
    events: views,
    currentElo: current,
  })
  expect(profile.stats.matches).toBe(1)
  expect(profile.stats.bestWin?.delta).toBe(current - 500)
  expect(profile.eloSeries.map((point) => point.elo)).toEqual([500, current])
})
