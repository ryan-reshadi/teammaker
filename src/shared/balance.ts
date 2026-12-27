/**
 * Pure, deterministic team balancing. No React, no DOM, no network — so the
 * same module runs in the browser Worker, in tests, and on the server.
 *
 * Ratings are elo (100 - 1000) integers; a team's effective strength scales
 * that total by its size, so spreads can be fractional.
 */

import { projectedElo, teamSizeFactor, teamStrength } from './elo'
import { normalizeTags } from './roles'

export type SolverPlayer = {
  id: string
  name: string
  elo: number
  tags?: string[]
}

export type SolverTeam = {
  players: SolverPlayer[]
  /** Raw elo total: the sum of the listed players' ratings. */
  sum: number
  /** Effective elo used for comparisons: `sum` scaled by the team's size. */
  strength: number
}

// The size weighting lives in `elo.ts` with the rest of the rating maths, so
// `rateMatch` can read it without importing this module. Re-exported here for
// the solver and the components that already reach for it in this file.
export { TEAM_SIZE_BONUS, teamSizeFactor, teamStrength } from './elo'

/** The rounded percentage a team's size adds to its total, for display. */
export function teamSizePercent(
  playerCount: number,
  referenceCount: number,
): number {
  if (!(referenceCount > 0)) return 0
  return (
    Math.round((teamSizeFactor(playerCount, referenceCount) - 1) * 1000) / 10
  )
}

/** The hint shown beside a team total; absent when the size changes nothing. */
export function teamSizeHint(percent: number): string | undefined {
  if (percent === 0) return undefined
  return `Counts ${percent > 0 ? '+' : ''}${percent}% for its team size.`
}

export type Arrangement = {
  teams: SolverTeam[]
  spread: number
  withinTolerance: boolean
}

export type PairRule = {
  a: string
  b: string
  kind: 'together' | 'apart'
}

export type SolverOptions = {
  teamCount: number
  /** Maximum elo spread between the strongest and weakest team. */
  tolerance: number
  /** Hard rules: two players together, or never on the same team. */
  pairRules?: PairRule[]
  /**
   * When > 0 and roles are spread, splits up to this much looser than the
   * tightest are ranked by role coverage first. 0 keeps today's tie-break.
   */
  roleAllowance?: number
  /** How many valid splits the search keeps before it stops. */
  maxResults?: number
  /** How many splits are returned to the interface. */
  maxArrangements?: number
  timeBudgetMs?: number
  maxNodes?: number
  /**
   * Rank equally balanced splits by how evenly the role tags land across the
   * teams. Defaults to true; ignored when nobody has tags.
   */
  spreadRoles?: boolean
  /**
   * The group's tag ids, in display order. Coverage is indexed against this
   * list; without it the ids carried by the players are used.
   */
  tagIds?: string[]
  /**
   * How many players a team may sit away from an even share. 0 (the default)
   * keeps teams as even as possible. A wider gap lets the search consider a
   * lopsided shape — a 7-player, two-team round can come out 2 v 5 — when that
   * is the best fit. Wider shapes are searched second and always ranked behind
   * every split with even sizes.
   */
  maxSizeGap?: number
}

export type SolveResult = {
  arrangements: Arrangement[]
  /**
   * Distinct valid splits found, before the variety filter. A lower bound when
   * `exhaustive` is false.
   */
  validCount: number
  /**
   * True when the search visited every branch, so `validCount` is exact and no
   * split was missed.
   */
  exhaustive: boolean
  playerCount: number
  teamCount: number
  tolerance: number
  totalElo: number
  /** Normalized pair rules applied to the search. */
  pairRules: number
  /** True when rules exist and no split could satisfy them. */
  constraintFailure: boolean
  /** The active role-first allowance; 0 means tightest-first. */
  roleAllowance: number
}

export type SolverRequest = {
  id: number
  /** Absent (or "solve") for a balancing request; the worker also runs optimise. */
  kind?: 'solve'
  players: SolverPlayer[]
  options: SolverOptions
}

export type SolverResponse = {
  id: number
  result?: SolveResult
  error?: string
}

const now = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()

/** Team sizes as even as possible: the first teams take the extra players. */
export function teamSizes(playerCount: number, teamCount: number): number[] {
  if (teamCount <= 0) return []
  const base = Math.floor(playerCount / teamCount)
  const extra = playerCount % teamCount
  return Array.from({ length: teamCount }, (_, index) =>
    base + (index < extra ? 1 : 0),
  )
}

// Integer Elo and 5% size weighting can land just above an exact boundary
// in binary arithmetic. Apply the same correction when counting and displaying.
function effectiveSpread(min: number, max: number): number {
  const gap = max - min
  const rounded = Math.round(gap)
  return Math.abs(gap - rounded) < 1e-9 ? rounded : gap
}

export function arrangementSpread(teams: { strength: number }[]): number {
  if (teams.length === 0) return 0
  let min = Number.POSITIVE_INFINITY
  let max = Number.NEGATIVE_INFINITY
  for (const team of teams) {
    if (team.strength < min) min = team.strength
    if (team.strength > max) max = team.strength
  }
  return effectiveSpread(min, max)
}

/**
 * The effective spread of teams known only by their raw totals and sizes.
 * Saved rounds are snapshots, and a round saved before the size weighting (or
 * by an older build) recorded a raw-sum spread; deriving it here keeps the card
 * comparable with what the builder says about the same teams now.
 */
export function spreadFromSums(
  teams: readonly { sum: number; playerCount: number }[],
): number {
  // A custom round can save a team slot nobody filled. That slot is not part of
  // the even share, so counting it would shrink the reference and inflate every
  // filled team's size weighting along with the spread.
  const filled = teams.filter((team) => team.playerCount > 0)
  if (filled.length === 0) return 0
  const playerCount = filled.reduce((count, team) => count + team.playerCount, 0)
  const reference = playerCount / filled.length
  return arrangementSpread(
    filled.map((team) => ({
      strength: teamStrength(team.sum, team.playerCount, reference),
    })),
  )
}

type Candidate = {
  assign: Int8Array
  spread: number
  /** The difference between the largest and smallest team size; 0 is even. */
  sizeGap: number
  /** Teams missing a role they could have had; 0 is ideal. */
  roleGap: number
  deviation: number
  key: string
}

// Even-sized splits always lead: a lopsided shape only appears once every split
// with the same (smaller) size difference has been listed. `spread` then orders
// the splits that share a shape, exactly as it did before wider shapes existed.
const byTightness = (a: Candidate, b: Candidate) =>
  a.sizeGap - b.sizeGap ||
  a.spread - b.spread ||
  a.roleGap - b.roleGap ||
  a.deviation - b.deviation ||
  (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)

const byRoleFirst = (a: Candidate, b: Candidate) =>
  a.sizeGap - b.sizeGap ||
  a.roleGap - b.roleGap ||
  a.spread - b.spread ||
  a.deviation - b.deviation ||
  (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)

function movedPlayers(a: Int8Array, b: Int8Array): number {
  let moved = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) moved++
  return moved
}

/**
 * Keep the tightest split, then repeatedly take the candidate that is furthest
 * from everything already chosen, so a page full of results never shows the
 * same teams twice.
 */
function selectDiverse(
  sorted: Candidate[],
  limit: number,
  compare: (a: Candidate, b: Candidate) => number = byTightness,
): Candidate[] {
  if (sorted.length <= limit) return sorted
  const chosen = [sorted[0]]
  const rest = sorted.slice(1)
  while (chosen.length < limit && rest.length > 0) {
    let bestIndex = 0
    let bestDistance = -1
    for (let i = 0; i < rest.length; i++) {
      let nearest = Number.POSITIVE_INFINITY
      for (const pick of chosen) {
        const distance = movedPlayers(pick.assign, rest[i].assign)
        if (distance < nearest) nearest = distance
      }
      if (nearest > bestDistance) {
        bestDistance = nearest
        bestIndex = i
      }
    }
    chosen.push(rest.splice(bestIndex, 1)[0])
  }
  return chosen.sort(compare)
}

/**
 * Best-effort closest split: start greedily, then repeatedly swap two players
 * between teams to shrink the effective spread. Used when the search found no
 * valid split, so the interface can show something instead of an empty result.
 * The greedy start and local swaps are not guaranteed to reach the true minimum
 * spread.
 */
function tightestReachable(
  players: SolverPlayer[],
  sizes: number[],
  teamCount: number,
): Arrangement | null {
  if (players.length === 0 || players.length < teamCount) return null
  // Every team's final size is fixed by `sizes`, so its size factor is known
  // before a single player is placed.
  const reference = players.length / teamCount
  const factors = sizes.map((size) => teamSizeFactor(size, reference))
  const order = [...players].sort((a, b) => b.elo - a.elo)
  const groups: SolverPlayer[][] = Array.from({ length: teamCount }, () => [])
  const sums = new Array<number>(teamCount).fill(0)
  const strengths = new Array<number>(teamCount).fill(0)
  const refresh = () => {
    for (let t = 0; t < teamCount; t++) strengths[t] = sums[t] * factors[t]
  }
  for (const player of order) {
    let target = -1
    for (let t = 0; t < teamCount; t++) {
      if (groups[t].length >= sizes[t]) continue
      // Compare where this player would leave each team's effective strength.
      const next = (sums[t] + player.elo) * factors[t]
      if (target === -1 || next < (sums[target] + player.elo) * factors[target])
        target = t
    }
    if (target === -1) return null
    groups[target].push(player)
    sums[target] += player.elo
  }
  refresh()

  const measure = (values: number[]) => {
    let min = Number.POSITIVE_INFINITY
    let max = Number.NEGATIVE_INFINITY
    let total = 0
    for (const value of values) {
      if (value < min) min = value
      if (value > max) max = value
      total += value
    }
    const mean = total / teamCount
    let deviation = 0
    for (const value of values) deviation += (value - mean) ** 2
    return { spread: max - min, deviation }
  }
  const better = (a: { spread: number; deviation: number }, b: { spread: number; deviation: number }) =>
    a.spread < b.spread ||
    (a.spread === b.spread && a.deviation < b.deviation - 1e-9)

  let current = measure(strengths)
  for (let step = 0; step < 500; step++) {
    let best: { i: number; j: number; a: number; b: number; next: typeof current } | null = null
    for (let i = 0; i < teamCount; i++) {
      for (let j = i + 1; j < teamCount; j++) {
        for (let a = 0; a < groups[i].length; a++) {
          for (let b = 0; b < groups[j].length; b++) {
            const leaving = groups[i][a].elo
            const arriving = groups[j][b].elo
            if (leaving === arriving) continue
            const keepI = strengths[i]
            const keepJ = strengths[j]
            strengths[i] = (sums[i] - leaving + arriving) * factors[i]
            strengths[j] = (sums[j] - arriving + leaving) * factors[j]
            const next = measure(strengths)
            strengths[i] = keepI
            strengths[j] = keepJ
            if (better(next, current) && (!best || better(next, best.next)))
              best = { i, j, a, b, next }
          }
        }
      }
    }
    if (!best) break
    const leaving = groups[best.i][best.a]
    const arriving = groups[best.j][best.b]
    groups[best.i][best.a] = arriving
    groups[best.j][best.b] = leaving
    sums[best.i] += arriving.elo - leaving.elo
    sums[best.j] += leaving.elo - arriving.elo
    refresh()
    current = best.next
  }

  const teams = groups.map((list, index) => {
    const sum = list.reduce((value, player) => value + player.elo, 0)
    return {
      players: [...list].sort((a, b) => b.elo - a.elo || a.name.localeCompare(b.name)),
      sum,
      strength: sum * factors[index],
    }
  })
  const spread = arrangementSpread(teams)
  return { teams, spread, withinTolerance: false }
}

export type IndexedPair = { a: number; b: number; together: boolean }

/** Unknown ids, self-pairs and malformed rules are ignored; apart wins a conflict. */
export function indexPairRules(
  rules: PairRule[] | undefined,
  players: SolverPlayer[],
): IndexedPair[] {
  const index = new Map(players.map((player, position) => [player.id, position]))
  const found = new Map<string, IndexedPair>()
  for (const rule of rules ?? []) {
    const a = index.get(rule.a)
    const b = index.get(rule.b)
    if (a === undefined || b === undefined || a === b) continue
    const first = Math.min(a, b)
    const second = Math.max(a, b)
    const key = `${first}:${second}`
    const together = rule.kind === 'together'
    const existing = found.get(key)
    if (!existing) found.set(key, { a: first, b: second, together })
    else if (!together) existing.together = false
  }
  return [...found.values()]
}

export function solve(
  playersIn: SolverPlayer[],
  options: SolverOptions,
): SolveResult {
  // A group owns its tag list; without one, the tags present on the players
  // keep the solver useful (and the legacy role catalogue still resolves).
  const tagIds = options.tagIds
    ? [...new Set(options.tagIds)]
    : [...new Set(playersIn.flatMap((player) => player.tags ?? []))]
  const players = playersIn.map((player) => ({
    id: player.id,
    name: player.name,
    elo: projectedElo(player.elo),
    tags: normalizeTags(player.tags, tagIds),
  }))
  const spreadRoles = options.spreadRoles !== false
  const teamCount = Math.min(8, Math.max(1, Math.round(options.teamCount)))
  const tolerance = Math.max(0, Number.isFinite(options.tolerance) ? options.tolerance : 0)
  const maxResults = options.maxResults ?? 200
  const maxArrangements = options.maxArrangements ?? 12
  const timeBudgetMs = options.timeBudgetMs ?? 300
  const maxNodes = options.maxNodes ?? 500_000
  const pairRules = indexPairRules(options.pairRules, players)
  const requestedAllowance = options.roleAllowance ?? 0
  const roleAllowance = Math.max(
    0,
    Math.round(Number.isFinite(requestedAllowance) ? requestedAllowance : 0),
  )

  const playerCount = players.length
  const totalElo = players.reduce((sum, player) => sum + player.elo, 0)
  const empty: SolveResult = {
    arrangements: [],
    validCount: 0,
    exhaustive: true,
    playerCount,
    teamCount,
    tolerance,
    totalElo,
    pairRules: pairRules.length,
    constraintFailure: false,
    roleAllowance: 0,
  }
  if (playerCount < teamCount) return empty

  const sizes = teamSizes(playerCount, teamCount)
  // Teams normally hold an even share: `base` each, with `extra` teams taking
  // one more. Fixing the sizes per index instead would force the strongest
  // players into the first teams and miss valid splits.
  const base = Math.floor(playerCount / teamCount)
  const extra = playerCount % teamCount
  const hi = extra > 0 ? base + 1 : base
  // Splits are compared on effective strength, and a team's size factor depends
  // only on how many players it ends up with. A caller may allow a wider gap so
  // a lopsided shape (2 v 5 out of seven players) is reachable when it fits the
  // tolerance; the even sizes are always inside the widened range.
  const reference = playerCount / teamCount
  const requestedGap = Number.isFinite(options.maxSizeGap)
    ? Math.floor(options.maxSizeGap as number)
    : 0
  const gap = Math.max(0, Math.min(requestedGap, playerCount))
  const minSize = Math.max(1, Math.min(base, Math.ceil(reference - gap)))
  const maxSize = Math.max(
    hi,
    Math.min(playerCount - teamCount + 1, Math.floor(reference + gap)),
  )
  const sizeFactor = (size: number) => teamSizeFactor(size, reference)
  const order = players
    .map((_, index) => index)
    .sort((a, b) => players[b].elo - players[a].elo || a - b)

  /**
   * Raw-sum bounds for one pass. Every valid split's effective strengths sit
   * within `tolerance` of the mean, and a team's factor lies between the pass's
   * smallest and largest size, so a valid team's raw sum lies inside these.
   * `record` still checks the exact effective spread of every leaf.
   */
  const bounds = (smallest: number, largest: number) => {
    const factorLo = Math.max(0.1, sizeFactor(smallest))
    const factorHi = Math.max(factorLo, sizeFactor(largest))
    return {
      upper: Math.floor(
        (factorHi * totalElo + teamCount * tolerance) / (teamCount * factorLo) +
          1e-6,
      ),
      lower: Math.ceil(
        (factorLo * totalElo - teamCount * tolerance) / (teamCount * factorHi) -
          1e-6,
      ),
    }
  }

  const assign = new Int8Array(playerCount)
  const members: number[][] = Array.from({ length: teamCount }, () => [])
  const sums = new Array<number>(teamCount).fill(0)
  const tagBit = new Map(
    tagIds.slice(0, 31).map((id, index) => [id, 1 << index] as const),
  )
  const tagMasks = players.map((player) =>
    player.tags.reduce((mask, tag) => mask | (tagBit.get(tag) ?? 0), 0),
  )
  const anyTags = spreadRoles && tagMasks.some((mask) => mask !== 0)
  const togetherWith: number[][] = Array.from({ length: playerCount }, () => [])
  const apartFrom: number[][] = Array.from({ length: playerCount }, () => [])
  for (const rule of pairRules) {
    if (rule.together) {
      togetherWith[rule.a]!.push(rule.b)
      togetherWith[rule.b]!.push(rule.a)
    } else {
      apartFrom[rule.a]!.push(rule.b)
      apartFrom[rule.b]!.push(rule.a)
    }
  }
  const assigned = new Uint8Array(playerCount)
  const compatible = (playerIndex: number, team: number) => {
    for (const other of togetherWith[playerIndex]!)
      if (assigned[other] && assign[other] !== team) return false
    for (const other of apartFrom[playerIndex]!)
      if (assigned[other] && assign[other] === team) return false
    return true
  }
  const keys = new Set<string>()
  const found: Candidate[] = []
  /** The closest split any pass met, kept for the best-effort fallback only. */
  const closestSeen: { assign: Int8Array; spread: number; sizeGap: number }[] = []
  let opened = 0
  let extras = 0
  let nodes = 0
  let cut = false
  let startedAt = now()

  // Teams missing a role that at least `teamCount` players could cover: the
  // secondary criterion once two splits are equally close on elo.
  const roleGapNow = () => {
    let gap = 0
    for (let bit = 0; bit < Math.min(tagIds.length, 31); bit++) {
      const mask = 1 << bit
      let total = 0
      let missing = 0
      for (let team = 0; team < teamCount; team++) {
        let count = 0
        for (const index of members[team])
          if (tagMasks[index]! & mask) count++
        total += count
        if (count === 0) missing++
      }
      if (total >= teamCount) gap += missing
    }
    return gap
  }

  const record = () => {
    const strengths: number[] = []
    let effectiveTotal = 0
    let min = Number.POSITIVE_INFINITY
    let max = Number.NEGATIVE_INFINITY
    let smallest = Number.POSITIVE_INFINITY
    let largest = 0
    for (let team = 0; team < teamCount; team++) {
      const size = members[team].length
      if (size < smallest) smallest = size
      if (size > largest) largest = size
      const strength = sums[team] * sizeFactor(size)
      strengths.push(strength)
      effectiveTotal += strength
      if (strength < min) min = strength
      if (strength > max) max = strength
    }
    const spread = effectiveSpread(min, max)
    const sizeGap = largest - smallest
    const best = closestSeen[0]
    if (
      !best ||
      spread < best.spread - 1e-9 ||
      (Math.abs(spread - best.spread) <= 1e-9 && sizeGap < best.sizeGap)
    ) {
      closestSeen.length = 0
      closestSeen.push({ assign: Int8Array.from(assign), spread, sizeGap })
    }
    if (spread > tolerance) return
    const mean = effectiveTotal / teamCount
    let deviation = 0
    for (const strength of strengths) deviation += (strength - mean) ** 2
    const key = members
      .map((list) => list.map((index) => players[index].id).sort().join(','))
      .join('|')
    if (keys.has(key)) return
    keys.add(key)
    found.push({
      assign: Int8Array.from(assign),
      spread,
      sizeGap,
      roleGap: anyTags ? roleGapNow() : 0,
      deviation,
      key,
    })
    if (found.length >= maxResults) cut = true
  }

  type Pass = {
    /** Smallest team size this pass may produce. */
    minSize: number
    /** Largest team size this pass may produce. */
    maxSize: number
    /** Require exactly `extra` teams at `hi`, and every other team at `base`. */
    even: boolean
    /** Wall time this pass may spend. */
    budgetMs: number
    upper: number
    lower: number
  }

  // A pass visits every leaf whose team sizes are allowed by the pass.
  const correctSizes = (pass: Pass) => {
    if (opened !== teamCount) return false
    if (!pass.even) {
      for (let team = 0; team < teamCount; team++) {
        const size = members[team].length
        if (size < pass.minSize || size > pass.maxSize) return false
      }
      return true
    }
    if (extra === 0) return true
    let larger = 0
    for (let team = 0; team < teamCount; team++) {
      const size = members[team].length
      if (size === hi) larger++
      else if (size !== base) return false
    }
    return larger === extra
  }

  const walk = (slot: number, pass: Pass) => {
    if (cut) return
    if (slot === playerCount) {
      if (correctSizes(pass)) record()
      return
    }
    if (++nodes % 1024 === 0) {
      if (now() - startedAt > pass.budgetMs || nodes > maxNodes) {
        cut = true
        return
      }
    }
    const playerIndex = order[slot]
    const elo = players[playerIndex].elo

    // A pass that allows lopsided teams has to stop as soon as the rest of the
    // roster can no longer fill every team it left short (or must overfill
    // one). The even pass keeps the cheaper `extras` pruning below instead.
    if (!pass.even) {
      // The current player has not been assigned yet and can fill a deficit.
      const left = playerCount - slot
      let space = (teamCount - opened) * pass.maxSize
      let deficit = (teamCount - opened) * pass.minSize
      for (let team = 0; team < opened; team++) {
        const size = members[team].length
        space += pass.maxSize - size
        deficit += Math.max(0, pass.minSize - size)
      }
      if (left < deficit || left > space) return
    }

    // Teams open in order, so a partition is produced exactly once and no team
    // can be empty in the middle. Try the emptiest team first: balanced splits
    // are then found early, which matters when the budget is short.
    const candidates: number[] = []
    for (let team = 0; team < opened; team++) {
      if (members[team].length < pass.maxSize && sums[team] + elo <= pass.upper)
        candidates.push(team)
    }
    if (opened < teamCount && sums[opened] + elo <= pass.upper)
      candidates.push(opened)
    candidates.sort((a, b) => sums[a] - sums[b] || a - b)

    for (const team of candidates) {
      if (!compatible(playerIndex, team)) continue
      const opening = team === opened
      members[team].push(playerIndex)
      sums[team] += elo
      assign[playerIndex] = team
      assigned[playerIndex] = 1
      if (opening) opened++
      const full = members[team].length === pass.maxSize
      if (pass.even && full) extras++
      // A full team short of the lower bound can never be valid, and no more
      // than `extra` teams may take the larger size.
      const dead = pass.even
        ? (full && sums[team] < pass.lower) || (extra > 0 && extras > extra)
        : full && sums[team] < pass.lower
      if (!dead) walk(slot + 1, pass)
      if (pass.even && full) extras--
      if (opening) opened--
      sums[team] -= elo
      members[team].pop()
      assigned[playerIndex] = 0
      if (cut) return
    }
  }

  const reset = () => {
    for (const list of members) list.length = 0
    sums.fill(0)
    assign.fill(0)
    assigned.fill(0)
    opened = 0
    extras = 0
  }

  const overallStart = now()
  const wider = minSize < base || maxSize > hi
  // The even pass leads and keeps most of the budget: it is the search whose
  // completeness the interface reports. A slice is reserved so a lopsided shape
  // is still reachable when the even search is busy or comes up empty.
  const reserve = wider
    ? Math.min(150, Math.max(40, Math.round(timeBudgetMs * 0.4)))
    : 0
  const evenPass: Pass = {
    minSize: base,
    maxSize: hi,
    even: true,
    budgetMs: wider ? Math.max(1, timeBudgetMs - reserve) : timeBudgetMs,
    ...bounds(base, hi),
  }
  startedAt = now()
  walk(0, evenPass)
  let exhaustive = !cut

  if (wider) {
    const remaining = timeBudgetMs - (now() - overallStart)
    if (found.length >= maxResults || remaining <= 0) {
      // The widened shapes were never searched, so the count covers even sizes
      // only and must not be reported as complete.
      exhaustive = false
    } else {
      cut = false
      reset()
      startedAt = now()
      walk(0, {
        minSize,
        maxSize,
        even: false,
        budgetMs: remaining,
        ...bounds(minSize, maxSize),
      })
      if (cut) exhaustive = false
    }
  }

  const sorted = [...found].sort(byTightness)
  const roleFirst = anyTags && roleAllowance > 0
  const ranked =
    roleFirst && sorted.length > 0
      ? (() => {
          const tightest = sorted[0]!.spread
          return sorted
            .filter((candidate) => candidate.spread <= tightest + roleAllowance)
            .sort(byRoleFirst)
        })()
      : sorted

  const toArrangement = (assignments: Int8Array): Arrangement => {
    const teams = Array.from({ length: teamCount }, (_, team) => {
      const list = players
        .filter((_, index) => assignments[index] === team)
        .sort((a, b) => b.elo - a.elo || a.name.localeCompare(b.name))
      const sum = list.reduce((value, player) => value + player.elo, 0)
      return { players: list, sum, strength: sum * sizeFactor(list.length) }
    })
    const spread = arrangementSpread(teams)
    return { teams, spread, withinTolerance: spread <= tolerance }
  }

  const arrangements = selectDiverse(
    ranked,
    maxArrangements,
    roleFirst ? byRoleFirst : byTightness,
  ).map((candidate) => toArrangement(candidate.assign))

  // `exhaustive` describes the search only: the fallback below is a best-effort
  // split and never makes an incomplete search look complete. Pair rules are
  // hard, so a fallback that violates them is never shown.
      if (arrangements.length === 0 && pairRules.length === 0) {
      const fallback = tightestReachable(players, sizes, teamCount)
      const seen = closestSeen[0]
      // A lopsided split the search met can finish closer than the even-size
      // fallback, so it is preferred when it is genuinely tighter.
      if (seen && (!fallback || seen.spread < fallback.spread - 1e-9))
        arrangements.push(toArrangement(seen.assign))
      else if (fallback)
      arrangements.push({
        ...fallback,
        withinTolerance: fallback.spread <= tolerance,
      })
  }
  const constraintFailure = pairRules.length > 0 && arrangements.length === 0

  return {
    arrangements,
    validCount: found.length,
    exhaustive,
    playerCount,
    teamCount,
    tolerance,
    totalElo,
    pairRules: pairRules.length,
    constraintFailure,
    roleAllowance: roleFirst ? roleAllowance : 0,
  }
}

/**
 * Who should sit when the available players do not divide evenly: fewest rounds
 * sat first, then the lowest elo, so the bench stays fair and the teams stay
 * as strong as possible.
 */
export function suggestSitOuts(
  players: { id: string; elo: number; sittingOut?: boolean }[],
  teamCount: number,
  sitCounts: Record<string, number>,
  /** The device's local sit-out set. Without it, `sittingOut` is used. */
  sitOutIds?: readonly string[],
): string[] {
  const benched = sitOutIds ? new Set(sitOutIds) : null
  const available = players.filter((player) =>
    benched ? !benched.has(player.id) : !player.sittingOut,
  )
  const needed = available.length % Math.max(1, teamCount)
  if (needed === 0 || available.length - needed < teamCount) return []
  return [...available]
    .sort(
      (a, b) =>
        (sitCounts[a.id] ?? 0) - (sitCounts[b.id] ?? 0) ||
        projectedElo(a.elo) - projectedElo(b.elo) ||
        a.id.localeCompare(b.id),
    )
    .slice(0, needed)
    .map((player) => player.id)
}
