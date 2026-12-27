/**
 * Pure, deterministic rating maths. No React, no DOM, no database — the same
 * module runs in the browser, in the Worker and in tests.
 *
 * Scale: 100 - 1000, where 100 points is one point on the old 1-10 control.
 * A player's elo is the only stored rating; `skill` is a derived mirror.
 */

export const ELO_MIN = 100
export const ELO_MAX = 1000
export const ELO_PER_SKILL = 100

export const DEFAULT_K_FACTOR = 32
export const MIN_K_FACTOR = 8
export const MAX_K_FACTOR = 64
/** Version 2 introduced a formula marker and per-event K. Unmarked events are v1. */
export const RATING_FORMULA = 2
/**
 * Placement-aware result term: a team is rated on where it finished instead of
 * on the winner flag alone. Nothing writes this marker yet, so the gate can read
 * it without changing how any stored event replays.
 */
export const PLACEMENT_FORMULA = 3
/**
 * Flat-K formula: the account K applies to every rated match, with no
 * provisional window. Events written before it carry 2 (or 3) and keep the
 * doubled K they were rated with, so their stored ratings replay unchanged.
 */
export const FLAT_K_FORMULA = 4
/**
 * Short-handed formula: the flat K above, plus a handicap for a team that
 * fields fewer players than the largest team in the match. Every missing
 * player is worth `SHORT_HANDED_CREDIT` elo against that team's expectation,
 * so a smaller team is not the favourite just because the players who did
 * turn up are rated higher, and a loss a player down costs less. Events
 * written before it keep the ratings they were given.
 */
export const SHORT_HANDED_FORMULA = 5
/** What one missing team-mate is worth to a team's expectation, in elo. */
export const SHORT_HANDED_CREDIT = 200
/**
 * Effective-strength formula: the flat K above, but every team is compared on
 * the size-weighted strength the builder shows, so a match's win odds and the
 * builder's cannot disagree however uneven the teams are. Events written
 * before it keep the fixed handicap they were rated with, which is why the
 * short-handed formula stays.
 */
export const STRENGTH_FORMULA = 6
/** New matches exchange whole points between the roster players who played. */
export const CONSERVED_FORMULA = 7

/** Every formula a stored event can carry; 1 is unmarked (the legacy shape). */
export type RatingFormula = 1 | 2 | 3 | 4 | 5 | 6 | 7
export const PROVISIONAL_MATCHES = 5
export const PROVISIONAL_K_MULTIPLIER = 2
/**
 * The event log is a bookkeeping aid, not an archive: at this many events the
 * oldest half is folded into each player's anchor and deleted.
 */
export const MAX_EVENTS = 1000
export const MAX_MATCH_PLAYERS = 10
export const MAX_MATCH_TEAMS = 8
export const MAX_DAMAGE = 100_000

/** How much of a player's performance swing the update carries. */
const PERFORMANCE_WEIGHT = 0.6
/** Softness of the log-share curve: higher spreads the same residual flatter. */
const PERFORMANCE_TAU = 0.7
/** An unknown player pulls the rating expectation at half a tracked player's weight. */
export const RANDOM_WEIGHT = 0.5
/** How far a random's damage can move their estimated rating from the lobby average. */
const RANDOM_SWING = 200

export const clampElo = (value: number): number => {
  if (!Number.isFinite(value)) return ELO_MIN
  return Math.min(ELO_MAX, Math.max(ELO_MIN, Math.round(value)))
}

/** The 1-10 control mirrors the elo band; 100 points is one point. */
export const skillFromElo = (elo: number): number =>
  Math.min(10, Math.max(1, Math.round(clampElo(elo) / ELO_PER_SKILL)))

export const eloFromSkill = (skill: number): number =>
  clampElo(Math.round(skill) * ELO_PER_SKILL)

/**
 * Each player above an even share is worth this fraction of their team's total
 * elo, and each player below it costs the same. An extra body is an advantage
 * beyond its own rating, so a bigger team's total counts for more even when its
 * players are rated lower; a team with exactly an even share is unchanged.
 */
export const TEAM_SIZE_BONUS = 0.05

/** The multiplier a team of `playerCount` carries against an even share. */
export function teamSizeFactor(
  playerCount: number,
  referenceCount: number,
): number {
  return 1 + TEAM_SIZE_BONUS * (playerCount - referenceCount)
}

/** Effective elo a team brings to a comparison, from its raw total and size. */
export function teamStrength(
  sum: number,
  playerCount: number,
  referenceCount: number,
): number {
  return sum * teamSizeFactor(playerCount, referenceCount)
}

/**
 * Elo is the stored rating and the 1-10 skill is its mirror. A patch that
 * carries a skill moves the elo to that band's anchor; an explicit elo wins.
 */
export function ratingFromPatch(
  current: { elo: number; skill: number },
  patch: { elo?: number; skill?: number },
): { elo: number; skill: number } {
  const elo = clampElo(
    patch.elo ??
      (patch.skill === undefined ? current.elo : eloFromSkill(patch.skill)),
  )
  return { elo, skill: skillFromElo(elo) }
}

export const isKFactor = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value >= MIN_K_FACTOR &&
  value <= MAX_K_FACTOR

/**
 * The pre-v4 provisional window: the first few rated matches used double K,
 * capped at the same maximum as the account setting. Only events written before
 * `FLAT_K_FORMULA` read this, so history replays exactly as it was rated; every
 * new match uses the account K as set. Adjustments never count.
 */
export function provisionalK(baseK: number, matchesPlayed: number): number {
  const k = isKFactor(baseK) ? baseK : DEFAULT_K_FACTOR
  return matchesPlayed < PROVISIONAL_MATCHES
    ? Math.min(MAX_K_FACTOR, k * PROVISIONAL_K_MULTIPLIER)
    : k
}

/**
 * Win shares from weighted team strengths. Two teams reduce to ordinary Elo;
 * with more teams every pair is measured and the expectations share out one
 * win, so the field stays zero-sum.
 */
export function expectationsFromStrengths(strengths: number[]): number[] {
  if (strengths.length === 0) return []
  if (strengths.length === 1) return [1]
  const versus = strengths.map((value, index) =>
    strengths.map((other, otherIndex) =>
      otherIndex === index ? 0 : 1 / (1 + 10 ** ((other - value) / 400)),
    ),
  )
  const totals = versus.map((row) => row.reduce((sum, value) => sum + value, 0))
  const total = totals.reduce((sum, value) => sum + value, 0)
  if (!(total > 0)) return strengths.map(() => 1 / strengths.length)
  return totals.map((value) => value / total)
}

/**
 * The middle value of a list; an even-length list averages its two middles. Used
 * as the lobby's damage reference, so half the field sits above it and half
 * below it whatever the spread.
 */
function median(values: readonly number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[middle - 1]! + sorted[middle]!) / 2
    : sorted[middle]!
}

/**
 * The share of the finished field each team took, from its place (1 is first;
 * equal places are a tie). Every pair of teams hands out one point, split when
 * the two tied, so the shares always sum to one and the result term stays
 * zero-sum against the expectations whatever the field size. Two teams reduce
 * to a plain win (1) and loss (0), which is exactly the old outcome.
 */
export function placementScores(places: readonly number[]): number[] {
  const pairs = (places.length * (places.length - 1)) / 2
  if (pairs === 0) return places.map(() => 0)
  return places.map((place, index) => {
    const taken = places.reduce((sum, other, otherIndex) => {
      if (otherIndex === index) return sum
      if (place === other) return sum + 0.5
      return sum + (place < other ? 1 : 0)
    }, 0)
    return taken / pairs
  })
}

/** One whole place per team, from 1 to the size of the field. */
export function isPlacement(places: unknown, teams: number): places is number[] {
  return (
    Array.isArray(places) &&
    places.length === teams &&
    places.every(
      (place) =>
        typeof place === 'number' &&
        Number.isInteger(place) &&
        place >= 1 &&
        place <= teams,
    )
  )
}

/**
 * The formula an event was rated with. Only an explicit v3 marker turns on the
 * placement term: an event that carries places without it replays exactly as
 * it always did, which is what keeps every stored rating unchanged.
 */
export function eventFormula(payload: MatchInput): RatingFormula {
  if (payload.formula === CONSERVED_FORMULA) return CONSERVED_FORMULA
  if (payload.formula === STRENGTH_FORMULA) return STRENGTH_FORMULA
  if (payload.formula === SHORT_HANDED_FORMULA) return SHORT_HANDED_FORMULA
  if (payload.formula === FLAT_K_FORMULA) return FLAT_K_FORMULA
  if (payload.formula === PLACEMENT_FORMULA) return PLACEMENT_FORMULA
  return payload.formula === RATING_FORMULA ? RATING_FORMULA : 1
}

/**
 * Formulas 2 and 3 double K until a player has `PROVISIONAL_MATCHES` rated
 * matches, so their update depends on how much history precedes them: a squash
 * must never keep one of these behind a deleted prefix.
 */
export const usesProvisionalK = (formula: RatingFormula): boolean =>
  formula === RATING_FORMULA || formula === PLACEMENT_FORMULA

/**
 * Tracked matches each player had played before every match event, keyed by
 * event id and then by that event's tracked players. Positions and ids order
 * the log exactly as `replay` does, and adjustments never count. A squash asks
 * this of the slice it would keep, because that is the count a replay starting
 * at the cut would read.
 */
export function priorMatchCounts(
  events: RatingEvent[],
): Map<string, Map<string, number>> {
  const played = new Map<string, number>()
  const counts = new Map<string, Map<string, number>>()
  const ordered = [...events].sort(
    (a, b) => a.position - b.position || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )
  for (const event of ordered) {
    if (event.kind !== 'match') continue
    const priors = new Map<string, number>()
    const seen = new Set<string>()
    for (const team of event.payload.teams) {
      for (const player of team.players) {
        if (!player.tracked || seen.has(player.id)) continue
        seen.add(player.id)
        priors.set(player.id, played.get(player.id) ?? 0)
      }
    }
    counts.set(event.id, priors)
    for (const id of seen) played.set(id, (played.get(id) ?? 0) + 1)
  }
  return counts
}

export type MatchPlayerInput = {
  /** A roster id for a tracked player, or a client key for a random. */
  id: string
  name: string
  damage: number
  tracked: boolean
}

export type MatchTeamInput = { players: MatchPlayerInput[] }

export type MatchInput = {
  label: string
  /** Two to `MAX_MATCH_TEAMS` teams, in display order. */
  teams: MatchTeamInput[]
  /** Index of the winning team. */
  winner: number
  /**
   * Server-stamped rating formula. Absent on every event written before
   * versioning existed, which is how a replay knows to use the frozen legacy K.
   * Only the placement formula reads the finishing order below, and only the
   * pre-v4 formulas read the provisional window.
   */
  formula?: Exclude<RatingFormula, 1>
  /**
   * Finishing place per team, 1 for first; equal values are a tie. Ignored
   * unless the event carries the placement formula.
   */
  places?: number[]
  /** Server-stamped base K for this event. */
  k?: number
}

/** The halves of one player's update, before K, so a delta can explain itself. */
export type MatchBreakdown = {
  /** The team's expected win share going in, 0 to 1. */
  winShare: number
  /** Outcome minus win share, centered over tracked players from v7 onward. */
  result: number
  /** The performance half of the update, before K. */
  performance: number
  /** Whole points added to the independently rounded delta to settle the exchange. */
  balance?: number
  /** Only one roster player was present, so there was no one to trade points with. */
  unrated?: boolean
  /** The K this player's update was rated with. */
  k: number
}

export type MatchPlayerResult = {
  /** Roster id for a tracked player, null for a random. */
  id: string | null
  name: string
  damage: number
  tracked: boolean
  /** Rating used for the expectation: the player's elo, or a random's estimate. */
  elo: number
  eloBefore: number
  eloAfter: number
  delta: number
  /** Tracked players only: the terms the delta was built from. */
  breakdown?: MatchBreakdown
}

export type MatchTeamResult = { players: MatchPlayerResult[] }

export type MatchResult = {
  teams: MatchTeamResult[]
  winner: number
  /** Expected win probability per team, from its effective strength. */
  expected: number[]
}

export type AdjustInput = { playerId: string; elo: number; reason: string }

export type RatingEvent =
  | {
      id: string
      position: number
      kind: 'match'
      createdAt: number
      updatedAt: number
      payload: MatchInput
    }
  | {
      id: string
      position: number
      kind: 'adjust'
      createdAt: number
      updatedAt: number
      payload: AdjustInput
    }

export type MatchOutcome = { eventId: string; kind: 'match'; result: MatchResult }

export type AdjustOutcome = {
  eventId: string
  kind: 'adjust'
  result: { playerId: string; eloBefore: number; eloAfter: number }
}

export type RatingOutcome = MatchOutcome | AdjustOutcome

export type EloRosterPlayer = { id: string; name: string; elo: number }

export type ReplayResult = {
  /** Final elo for every roster player, including those in no event. */
  elos: Map<string, number>
  /** Per-event bookkeeping, keyed by event id. */
  outcomes: Map<string, RatingOutcome>
}

/** One row of the match log as the client sees it. */
export type MatchEventView = {
  id: string
  kind: 'match'
  /** Legacy placement scores cannot round-trip through a single winner. */
  placement?: boolean
  places?: number[]
  position: number
  createdAt: number
  updatedAt: number
  label: string
  winner: number
  teams: { players: MatchPlayerResult[] }[]
}

export type AdjustEventView = {
  id: string
  kind: 'adjust'
  position: number
  createdAt: number
  updatedAt: number
  playerId: string
  name: string
  reason: string
  eloBefore: number
  eloAfter: number
  delta: number
}

export type RatingEventView = MatchEventView | AdjustEventView

/** A proposed correction, scoped to one revision of an existing match. */
export type MatchCorrection = { input: MatchInput } | { position: number } | { remove: true }
export type RatingPreview = {
  revision: number
  replayed: number
  changes: { id: string; name: string; before: number; after: number; archived: boolean }[]
}

/** What the last squash took, so the match list can explain missing history. */
export type SquashInfo = { removed: number; at: number }

export type MatchesResponse = {
  kFactor: number
  events: RatingEventView[]
  squashed: SquashInfo | null
  /** Every event in the kept log, not only the returned window. */
  total?: number
  /**
   * Bench counts over the whole log, so a window cannot change who is suggested
   * to sit out. Absent from older responses, which fall back to the window.
   */
  bench?: { counts: Record<string, number>; matchCount: number }
}

export type MatchRoster = {
  id: string
  name: string
  /**
   * The elo a replay starts from — the creation elo, or the anchor a squash
   * moved forward. Every event in the log is then applied in order.
   */
  baseElo: number
}

/** An approved player request has a zero placeholder until first rated. */
export const UNRANKED_SEED = 500

/** Predict a first rated match without changing the roster's zero placeholder. */
export const projectedElo = (elo: number) =>
  elo === 0 ? UNRANKED_SEED : clampElo(elo)

/** The mean elo of the tracked players in the match. */
function knownAverage(
  teams: MatchTeamInput[],
  ratings: ReadonlyMap<string, number>,
  zeroSeed: number,
): number {
  let total = 0
  let count = 0
  for (const team of teams) {
    for (const player of team.players) {
      if (!player.tracked) continue
      const elo = ratings.get(player.id)
      if (elo === undefined) continue
      total += elo === 0 ? zeroSeed : elo
      count++
    }
  }
  return count > 0 ? total / count : (ELO_MIN + ELO_MAX) / 2
}

/**
 * A random has no rating, so the match's known elos set the baseline and their
 * relative damage moves it: double the tracked average damage is worth about
 * +150 elo, half is about -150, and it never leaves the scale.
 */
export function estimateRandomElo(
  averageKnown: number,
  damagePerEnemy: number,
  trackedDamagePerEnemy: number,
): number {
  if (damagePerEnemy <= 0) return clampElo(averageKnown - RANDOM_SWING)
  const factor =
    trackedDamagePerEnemy > 0 ? damagePerEnemy / trackedDamagePerEnemy : 1
  const shift = RANDOM_SWING * Math.tanh(Math.log(Math.max(factor, 1e-6)) / PERFORMANCE_TAU)
  return clampElo(averageKnown + shift)
}

type Participant = {
  row: MatchPlayerResult
  parts: MatchBreakdown
  rate: number
}

/**
 * Both sides must exchange the same integer total, even when a player hits
 * 100 or 1000. Limit the exchange to what both sides can cover, scale the
 * larger side down proportionally and apportion spare points by remainder.
 * Break exact ties toward the less extreme rating, then by stable roster id.
 */
function settleExchange(players: Participant[]): Map<string, number> {
  const changes = players.map(({ row, parts }) => {
    const raw = parts.k * (parts.result + parts.performance)
    const room = raw > 0 ? ELO_MAX - row.elo : row.elo - ELO_MIN
    return { row, parts, raw, amount: Math.min(room, Math.abs(raw)), remainder: 0 }
  })
  const gains = changes.filter((entry) => entry.raw > 0)
  const losses = changes.filter((entry) => entry.raw < 0)
  const total = (side: typeof changes) => side.reduce((sum, entry) => sum + entry.amount, 0)
  const gained = total(gains)
  const lost = total(losses)
  const exchange = Math.min(gained, lost)
  const distribute = (side: typeof changes, available: number, sign: number) => {
    if (!available || !exchange) return
    // A different order of additions must not break a mathematical tie.
    const stable = (value: number) => Math.round(value * 1e10) / 1e10
    let left = Math.round(stable(exchange))
    for (const entry of side) {
      const share = stable(entry.amount * (exchange / available))
      const whole = Math.floor(share)
      if (whole) entry.row.delta = sign * whole
      entry.remainder = stable(share - whole)
      left -= whole
    }
    if (!left) return
    side.sort((a, b) =>
      b.remainder - a.remainder ||
      sign * (a.row.elo - b.row.elo) ||
      (a.row.id! < b.row.id! ? -1 : a.row.id === b.row.id ? 0 : 1),
    )
    for (let i = 0; i < left; i++) side[i]!.row.delta += sign
  }
  distribute(gains, gained, 1)
  distribute(losses, lost, -1)
  const updates = new Map<string, number>()
  for (const { row, parts, raw } of changes) {
    row.eloAfter = row.elo + row.delta
    const balance = row.delta - Math.round(raw)
    if (balance) parts.balance = balance
    updates.set(row.id!, row.eloAfter)
  }
  return updates
}

/** v7. The result compares teams, while performance compares individuals. */
function rateConserved(
  input: MatchInput,
  ratings: ReadonlyMap<string, number>,
  k: number,
  averageKnown: number,
  damagePerEnemy: number[][],
  referenceCount: number,
): { result: MatchResult; updates: Map<string, number> } {
  const participants: Participant[] = []
  const estimate = clampElo(averageKnown)
  const teams = input.teams.map((team, index) => ({
    players: team.players.map((player, slot) => {
      // An unknown occupies a full slot at the pre-match average. Using the
      // outcome's damage here would leak performance into the win prediction.
      const prior = player.tracked ? ratings.get(player.id) : undefined
      const elo = projectedElo(prior ?? estimate)
      const row: MatchPlayerResult = {
        ...player,
        id: player.tracked ? player.id : null,
        elo,
        eloBefore: elo,
        eloAfter: elo,
        delta: 0,
      }
      if (player.tracked) {
        const parts = { winShare: 0, result: 0, performance: 0, k }
        row.breakdown = parts
        participants.push({ row, parts, rate: damagePerEnemy[index]![slot]! })
      }
      return row
    }),
  }))
  const expected = expectationsFromStrengths(teams.map(({ players }) =>
    teamStrength(players.reduce((sum, p) => sum + p.elo, 0), players.length, referenceCount),
  ))

  // Team residuals sum to zero across teams, but repeating each residual
  // once per tracked player breaks that invariant on uneven or mixed teams.
  let sum = 0
  teams.forEach((team, index) => {
    const share = expected[index]!
    for (const player of team.players) {
      if (!player.breakdown) continue
      player.breakdown.winShare = share
      player.breakdown.result = (index === input.winner ? 1 : 0) - share
      sum += player.breakdown.result
    }
  })
  const n = participants.length
  for (let i = 0; i < n; i++) {
    const a = participants[i]!
    a.parts.result -= sum / n
    if (n === 1) {
      a.parts.unrated = true
      if (ratings.get(a.row.id!) === 0) a.row.elo = a.row.eloBefore = 0
    }
    // A pair exchanges credit only for damage above the share predicted by
    // their ratings. A common multiplier on all damage leaves every pair
    // unchanged. Two zeroes give no evidence about relative skill.
    for (let j = i + 1; j < n; j++) {
      const b = participants[j]!
      if (a.rate + b.rate === 0) continue
      const actual = a.rate / (a.rate + b.rate)
      const predicted = a.row.elo / (a.row.elo + b.row.elo)
      const credit = PERFORMANCE_WEIGHT * (actual - predicted) / (n - 1)
      a.parts.performance += credit
      b.parts.performance -= credit
    }
  }
  return {
    result: { teams, expected, winner: input.winner },
    updates: settleExchange(participants),
  }
}

/**
 * Direct calls rate a new match by default. Replay explicitly selects the
 * stored formula, including v1 for unmarked events. Keep the v1–6 arithmetic
 * below the v7 branch intact so historical matches retain their deltas.
 */
export function rateMatch(
  input: MatchInput,
  ratings: ReadonlyMap<string, number>,
  kFactor: number,
  options: {
    formula?: RatingFormula
    /** Tracked matches played before this event, for the pre-v4 provisional K. */
    priorMatches?: ReadonlyMap<string, number>
  } = {},
): { result: MatchResult; updates: Map<string, number> } {
  const teams = input.teams
  const updates = new Map<string, number>()
  const formula = options.formula ?? input.formula ?? CONSERVED_FORMULA
  const priorMatches = options.priorMatches
  if (
    teams.length < 2 ||
    teams.length > MAX_MATCH_TEAMS ||
    teams.some((team) => team.players.length === 0) ||
    !Number.isInteger(input.winner) ||
    input.winner < 0 ||
    input.winner >= teams.length
  )
    return { result: { teams: [], winner: input.winner, expected: [] }, updates }

  const sizes = teams.map((team) => team.players.length)
  // A player faces everyone outside their own team, so with two teams this is
  // simply the other team's size.
  const count = sizes.reduce((sum, size) => sum + size, 0)
  const enemiesFaced = sizes.map((size) => count - size)
  const averageKnown = knownAverage(
    teams, ratings, formula === CONSERVED_FORMULA ? UNRANKED_SEED : ELO_MIN,
  )

  const damagePerEnemy = teams.map((team, index) =>
    team.players.map((player) => player.damage / Math.max(1, enemiesFaced[index]!)),
  )
  if (formula === CONSERVED_FORMULA)
    return rateConserved(input, ratings, kFactor, averageKnown, damagePerEnemy, count / teams.length)
  const trackedDamage = teams.flatMap((team, index) =>
    team.players
      .map((player, slot) => (player.tracked ? damagePerEnemy[index]![slot]! : null))
      .filter((value): value is number => value !== null),
  )
  const trackedAverage =
    trackedDamage.length > 0
      ? trackedDamage.reduce((sum, value) => sum + value, 0) / trackedDamage.length
      : 1

  const weights = teams.map((team) =>
    team.players.map((player) => (player.tracked ? 1 : RANDOM_WEIGHT)),
  )
  const elos = teams.map((team, index) =>
    team.players.map((player, slot) => {
      if (!player.tracked) {
        return estimateRandomElo(
          averageKnown,
          damagePerEnemy[index]![slot]!,
          trackedAverage,
        )
      }
      // A tracked id missing from the roster is an orphan from a hard delete
      // that predates archiving (see the players `deleted_at` column). It rates
      // from the lobby average so that old history still replays instead of
      // failing; live removals keep the row, so this path stays closed to them.
      const rating = ratings.get(player.id)
      return rating === undefined ? clampElo(averageKnown) : clampElo(rating)
    }),
  )

  const strength = teams.map((team, index) =>
    team.players.reduce(
      (sum, _player, slot) => sum + weights[index]![slot]! * elos[index]![slot]!,
      0,
    ),
  )
  // Each team's head-to-head win chance against every other team, summed over
  // the field and normalized so the expectations share out one win between
  // them. For two teams the pair already sums to 1, which keeps the ordinary
  // Elo expectation exactly.
  // A team with fewer players than the largest one in the match carries a
  // handicap on top of the rating slots it is missing: each absent player is
  // worth `SHORT_HANDED_CREDIT` elo, so being a player down is never mistaken
  // for being the favourite just because those who turned up are rated higher.
  // The size-aware formula compares the builder's effective strength instead,
  // so a match and the builder never disagree about who is favoured.
  const largest = Math.max(...sizes)
  const referenceCount = count / teams.length
  const expected = expectationsFromStrengths(
    formula === SHORT_HANDED_FORMULA
      ? strength.map(
          (value, index) =>
            value - (largest - sizes[index]!) * SHORT_HANDED_CREDIT,
        )
      : formula === STRENGTH_FORMULA
        ? strength.map((value, index) =>
            teamStrength(value, sizes[index]!, referenceCount),
          )
        : strength,
  )
  // A placement event replaces the winner flag with the share of the field each
  // team finished above. Without a usable order it keeps the old term rather
  // than failing the replay.
  const placed =
    formula === PLACEMENT_FORMULA && isPlacement(input.places, teams.length)
      ? placementScores(input.places)
      : null

  const pool = teams.reduce(
    (sum, team, index) =>
      sum +
      team.players.reduce(
        (teamSum, _player, slot) =>
          teamSum + weights[index]![slot]! * damagePerEnemy[index]![slot]!,
        0,
      ),
    0,
  )
  const weightTotal = weights.flat().reduce((sum, weight) => sum + weight, 0)
  const ratingTotal = teams.reduce(
    (sum, team, index) =>
      sum +
      team.players.reduce(
        (teamSum, _player, slot) => teamSum + weights[index]![slot]! * elos[index]![slot]!,
        0,
      ),
    0,
  )

  // The middle damage rate of everyone in the match. It is the lobby reference
  // a player is judged against, not just their own team's damage.
  const lobbyMedian = median(damagePerEnemy.flat())

  const result: MatchResult = { teams: [], winner: input.winner, expected }
  teams.forEach((team, index) => {
    result.teams.push({
      players: team.players.map((player, slot) => {
        const weight = weights[index]![slot]!
        const before = elos[index]![slot]!
        const rate = damagePerEnemy[index]![slot]!
        const actualShare = pool > 0 ? (weight * rate) / pool : 0
        const equalShare = weightTotal > 0 ? weight / weightTotal : 0
        const ratingShare = ratingTotal > 0 ? (weight * before) / ratingTotal : 0
        const expectedShare = 0.5 * equalShare + 0.5 * ratingShare
        // How the player did against what their rating (and an equal share of
        // the lobby) predicted.
        const predicted =
          expectedShare > 0 && actualShare > 0
            ? Math.tanh(Math.log(actualShare / expectedShare) / PERFORMANCE_TAU)
            : -1
        // How the player's damage stands against the entire lobby: positive for
        // anyone who out-damaged more than half the field, whichever team that
        // damage came on.
        const againstLobby =
          lobbyMedian > 0
            ? rate > 0
              ? Math.tanh(Math.log(rate / lobbyMedian) / PERFORMANCE_TAU)
              : -1
            : 0
        // The lobby comparison is a floor on the performance term: beating more
        // than half of the field is never scored as a below-par performance, so
        // a bottom fragger on the winning team whose damage still clears most of
        // the lobby keeps (and gains) rating instead of paying for the win.
        // Exactly at the middle is not "above most", so the rating term stands.
        const performance = againstLobby > 0 ? Math.max(predicted, againstLobby) : predicted
        const outcome = placed ? placed[index]! : index === input.winner ? 1 : 0
        const playerK =
          usesProvisionalK(formula) && player.tracked
            ? provisionalK(kFactor, priorMatches?.get(player.id) ?? 0)
            : kFactor
        const resultTerm = outcome - expected[index]!
        const performanceTerm = PERFORMANCE_WEIGHT * performance
        const delta = Math.round(playerK * (resultTerm + performanceTerm))
        const after = player.tracked ? clampElo(before + delta) : before
        if (player.tracked) updates.set(player.id, after)
        return {
          id: player.tracked ? player.id : null,
          name: player.name,
          damage: player.damage,
          tracked: player.tracked,
          elo: before,
          eloBefore: before,
          eloAfter: after,
          delta: player.tracked ? after - before : 0,
          ...(player.tracked
            ? {
                breakdown: {
                  winShare: expected[index]!,
                  result: resultTerm,
                  performance: performanceTerm,
                  k: playerK,
                },
              }
            : {}),
        }
      }),
    })
  })
  return { result, updates }
}

/**
 * Replays the whole log in order. The starting point is each player's creation
 * elo, so editing, reordering, deleting or re-rating anywhere in the timeline
 * produces exactly the ratings that history would have produced.
 */
export function replay(
  events: RatingEvent[],
  roster: MatchRoster[],
  kFactor: number,
  /** The K that produced the stored ratings before versioning existed. */
  legacyK = kFactor,
): ReplayResult {
  const elos = new Map<string, number>()
  // A match elsewhere in the group must not move a benched, unrated player.
  for (const player of roster)
    elos.set(player.id, player.baseElo === 0 ? 0 : clampElo(player.baseElo))
  const outcomes = new Map<string, RatingOutcome>()
  const matchesPlayed = new Map<string, number>()
  const ordered = [...events].sort(
    (a, b) => a.position - b.position || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  )

  for (const event of ordered) {
    if (event.kind === 'adjust') {
      const before = clampElo(elos.get(event.payload.playerId) ?? event.payload.elo)
      const after = clampElo(event.payload.elo)
      elos.set(event.payload.playerId, after)
      outcomes.set(event.id, {
        eventId: event.id,
        kind: 'adjust',
        result: { playerId: event.payload.playerId, eloBefore: before, eloAfter: after },
      })
      continue
    }
    const formula = eventFormula(event.payload)
    const eventK =
      formula !== 1 && isKFactor(event.payload.k) ? event.payload.k : legacyK
    const { result, updates } = rateMatch(event.payload, elos, eventK, {
      formula,
      priorMatches: matchesPlayed,
    })
    for (const [id, elo] of updates) elos.set(id, elo)
    if (result.teams.length > 0) {
      const seen = new Set<string>()
      for (const team of event.payload.teams)
        for (const player of team.players)
          if (player.tracked) seen.add(player.id)
      for (const id of seen)
        matchesPlayed.set(id, (matchesPlayed.get(id) ?? 0) + 1)
    }
    outcomes.set(event.id, { eventId: event.id, kind: 'match', result })
  }

  return { elos, outcomes }
}
