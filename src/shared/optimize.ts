/**
 * Optimised team construction.
 *
 * The balancer minimises the spread between teams. This framework answers a
 * different question: given a size for each team and the tags each team should
 * cover, which lineup places the strongest possible roster while meeting as
 * many of those tags as the elo allowance permits? Pair rules are hard, exactly
 * as they are for the balancer.
 *
 * Pure and deterministic: it runs in the solver Worker, in tests, and inline.
 */

import { indexPairRules, type PairRule, type SolverPlayer } from './balance'
import { projectedElo } from './elo'
import { normalizeTags } from './roles'

export type OptimizeTeamGoal = {
  /** The most players this team may hold. */
  size: number
  /** Tag ids this team should cover with at least one player. */
  tags: string[]
}

export type OptimizeOptions = {
  /** One goal per team, in display order. */
  goals: OptimizeTeamGoal[]
  /**
   * How much placed total elo a lineup may give up for its tag goals. 0 keeps
   * the strongest lineup and only uses tags to break ties; a wider allowance
   * trades elo for coverage.
   */
  eloAllowance?: number
  /** Hard rules: two players together, or never on the same team. */
  pairRules?: PairRule[]
  /**
   * The group's tag ids, in display order. Goals are indexed against this list;
   * without it the ids carried by the players are used.
   */
  tagIds?: string[]
  /** How many candidate lineups the search keeps before it stops. */
  maxResults?: number
  /** How many lineups are returned to the interface. */
  maxArrangements?: number
  timeBudgetMs?: number
  maxNodes?: number
}

export type OptimizeTeam = {
  players: SolverPlayer[]
  /** Raw elo total: the sum of the listed players' ratings. */
  sum: number
  /**
   * Equal to `sum`: optimised teams are compared on raw totals, because their
   * sizes are chosen by the caller rather than levelled by a search.
   */
  strength: number
  /** Goal tags at least one member holds. */
  hits: string[]
  /** Goal tags nobody on the team holds. */
  misses: string[]
}

export type OptimizeArrangement = {
  teams: OptimizeTeam[]
  /** Total elo of the players actually placed. */
  totalElo: number
  /** How many team-tag goals this lineup covers. */
  hits: number
  /** How many team-tag goals were requested in total. */
  goalCount: number
  /** True when `totalElo` is within the allowance of the best lineup found. */
  withinAllowance: boolean
  assignedCount: number
  /** Available players this lineup leaves out, in roster order. */
  benchedIds: string[]
}

export type OptimizeResult = {
  arrangements: OptimizeArrangement[]
  /** The highest placed total elo any searched lineup reached. */
  bestElo: number
  /** The most placed elo the requested sizes allow, ignoring pair rules. */
  maxElo: number
  playerCount: number
  /** How many slots the requested sizes add up to. */
  slotCount: number
  goalCount: number
  pairRules: number
  /** True when rules exist and no lineup could satisfy them. */
  constraintFailure: boolean
  /** True when the search visited every branch, so nothing was missed. */
  exhaustive: boolean
  /** The allowance the lineup was ranked under. */
  eloAllowance: number
}

export type OptimizeRequest = {
  id: number
  kind: 'optimize'
  players: SolverPlayer[]
  options: OptimizeOptions
}

const now = () =>
  typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now()

type Candidate = {
  assign: Int8Array
  totalElo: number
  hits: number
  key: string
}

// The best lineup leads on tags, then on placed elo. A key tie-break keeps the
// result stable across runs, which matters for saving and for tests.
const byScore = (a: Candidate, b: Candidate) =>
  b.hits - a.hits ||
  b.totalElo - a.totalElo ||
  (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)

function movedPlayers(a: Int8Array, b: Int8Array): number {
  let moved = 0
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) moved++
  return moved
}

/**
 * Keep the best lineup, then repeatedly take the candidate furthest from
 * everything already chosen, so a page full of results never shows the same
 * lineup twice.
 */
function selectDiverse(sorted: Candidate[], limit: number): Candidate[] {
  if (sorted.length <= limit) return sorted
  const chosen = [sorted[0]!]
  const rest = sorted.slice(1)
  while (chosen.length < limit && rest.length > 0) {
    let bestIndex = 0
    let bestDistance = -1
    for (let i = 0; i < rest.length; i++) {
      let nearest = Number.POSITIVE_INFINITY
      for (const pick of chosen) {
        const distance = movedPlayers(pick.assign, rest[i]!.assign)
        if (distance < nearest) nearest = distance
      }
      if (nearest > bestDistance) {
        bestDistance = nearest
        bestIndex = i
      }
    }
    chosen.push(rest.splice(bestIndex, 1)[0]!)
  }
  return chosen.sort(byScore)
}

export function optimize(
  playersIn: SolverPlayer[],
  options: OptimizeOptions,
): OptimizeResult {
  // A group owns its tag list; without one, the tags present on the players
  // keep the search useful.
  const tagIds = options.tagIds
    ? [...new Set(options.tagIds)]
    : [...new Set(playersIn.flatMap((player) => player.tags ?? []))]
  const players = playersIn.map((player) => ({
    id: player.id,
    name: player.name,
    elo: projectedElo(player.elo),
    tags: normalizeTags(player.tags, tagIds),
  }))
  const playerCount = players.length
  const goals = options.goals.slice(0, 8).map((goal) => ({
    size: Math.max(
      0,
      Math.min(
        playerCount,
        Math.round(Number.isFinite(goal.size) ? goal.size : 0),
      ),
    ),
    // Keep the group's tag order and drop ids the group does not know.
    tags: tagIds.filter((id) => goal.tags.includes(id)),
  }))
  const teamCount = goals.length
  const slotCount = goals.reduce((sum, goal) => sum + goal.size, 0)
  const goalCount = goals.reduce((sum, goal) => sum + goal.tags.length, 0)
  const pairRules = indexPairRules(options.pairRules, players)
  const allowance = Math.max(
    0,
    Number.isFinite(options.eloAllowance) ? (options.eloAllowance as number) : 0,
  )
  const maxResults = options.maxResults ?? 200
  const maxArrangements = options.maxArrangements ?? 12
  const timeBudgetMs = options.timeBudgetMs ?? 300
  const maxNodes = options.maxNodes ?? 500_000
  const order = players
    .map((_, index) => index)
    .sort((a, b) => players[b]!.elo - players[a]!.elo || a - b)
  const sortedElos = order.map((index) => players[index]!.elo)
  // `prefix[i]` is the total of the strongest `i` players, so the strongest
  // `slots` of them is the ceiling the sizes allow.
  const prefix: number[] = [0]
  for (const elo of sortedElos) prefix.push(prefix[prefix.length - 1]! + elo)
  const maxElo = prefix[Math.min(slotCount, playerCount)]!

  const empty: OptimizeResult = {
    arrangements: [],
    bestElo: 0,
    maxElo,
    playerCount,
    slotCount,
    goalCount,
    pairRules: pairRules.length,
    constraintFailure: false,
    exhaustive: true,
    eloAllowance: allowance,
  }
  if (playerCount === 0 || teamCount === 0 || slotCount === 0) return empty

  const assign = new Int8Array(playerCount).fill(-1)
  const benched = new Uint8Array(playerCount)
  const members: number[][] = goals.map(() => [])
  const sums = new Array<number>(teamCount).fill(0)
  const tagBit = new Map(
    tagIds.slice(0, 31).map((id, index) => [id, 1 << index] as const),
  )
  const tagMasks = players.map((player) =>
    player.tags.reduce((mask, tag) => mask | (tagBit.get(tag) ?? 0), 0),
  )
  const goalMasks = goals.map((goal) =>
    goal.tags.reduce((mask, tag) => mask | (tagBit.get(tag) ?? 0), 0),
  )
  // Two teams with the same size and goals are interchangeable. They keep a
  // shared signature so the search can insist the first one is filled first.
  const goalKeys = goals.map(
    (goal) => `${goal.size}:${[...goal.tags].sort().join(',')}`,
  )
  const twinBefore = goals.map((_, team) => {
    for (let index = team - 1; index >= 0; index--)
      if (goalKeys[index] === goalKeys[team]) return index
    return -1
  })

  const togetherWith: number[][] = Array.from(
    { length: playerCount },
    () => [],
  )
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

  const compatible = (playerIndex: number, team: number) => {
    for (const other of togetherWith[playerIndex]!) {
      if (benched[other]) return false
      if (assign[other] !== -1 && assign[other] !== team) return false
    }
    for (const other of apartFrom[playerIndex]!)
      if (assign[other] === team) return false
    return true
  }
  // A player whose "together" partner already has a team cannot sit out; the
  // pair leaves together instead.
  const canBench = (playerIndex: number) =>
    togetherWith[playerIndex]!.every((other) => assign[other] === -1)

  const evaluate = (values: Int8Array): Candidate => {
    const keys: string[] = []
    let totalElo = 0
    let hits = 0
    for (let team = 0; team < teamCount; team++) {
      const list: string[] = []
      let mask = 0
      for (let index = 0; index < playerCount; index++) {
        if (values[index] !== team) continue
        list.push(players[index]!.id)
        mask |= tagMasks[index]!
        totalElo += players[index]!.elo
      }
      for (const tag of goals[team]!.tags)
        if (mask & (tagBit.get(tag) ?? 0)) hits++
      keys.push(`${goalKeys[team]}#${list.sort().join(',')}`)
    }
    return {
      assign: Int8Array.from(values),
      totalElo,
      hits,
      key: keys.sort().join('|'),
    }
  }

  const found: Candidate[] = []
  let bestElo = 0
  // The Elo floor rises as better lineups arrive. A capped list ordered by
  // hits alone can fill with weaker lineups that later become ineligible.
  // Keep one leader per hit count (at most goalCount + 1) independently.
  const leaders = new Map<number, Candidate>()

  const consider = (candidate: Candidate) => {
    if (candidate.totalElo > bestElo) bestElo = candidate.totalElo
    const leader = leaders.get(candidate.hits)
    if (!leader || byScore(candidate, leader) < 0)
      leaders.set(candidate.hits, candidate)
    // Identical teams can be labelled either way round; the canonical key
    // makes the duplicate invisible instead of filling the result page with it.
    if (found.some((entry) => entry.key === candidate.key)) return
    if (found.length < maxResults) {
      found.push(candidate)
      return
    }
    let worst = 0
    for (let index = 1; index < found.length; index++)
      if (byScore(found[index]!, found[worst]!) > 0) worst = index
    if (byScore(candidate, found[worst]!) < 0) found[worst] = candidate
  }

  /**
   * Seed the search with a greedy lineup: fill the strongest players into the
   * teams that still lack a goal tag they cover, else the emptiest team. The
   * seed is only kept when it satisfies the pair rules, and it exists so the
   * first bound is already tight and a short budget still returns something.
   */
  const greedy = (): Candidate | null => {
    const values = new Int8Array(playerCount).fill(-1)
    const counts = new Array<number>(teamCount).fill(0)
    const masks = new Array<number>(teamCount).fill(0)
    const totals = new Array<number>(teamCount).fill(0)
    for (let slot = 0; slot < playerCount; slot++) {
      const index = order[slot]!
      let pick = -1
      for (let team = 0; team < teamCount; team++) {
        if (counts[team]! >= goals[team]!.size) continue
        if (pick === -1) {
          pick = team
          continue
        }
        const covers =
          (tagMasks[index]! & goalMasks[team]! & ~masks[team]!) !== 0
        const pickCovers =
          (tagMasks[index]! & goalMasks[pick]! & ~masks[pick]!) !== 0
        if (covers !== pickCovers) {
          if (covers) pick = team
          continue
        }
        if (totals[team]! < totals[pick]!) pick = team
      }
      if (pick === -1) continue
      values[index] = pick
      counts[pick]!++
      masks[pick]! |= tagMasks[index]!
      totals[pick]! += players[index]!.elo
    }
    return evaluate(values)
  }

  const rulesHold = (values: Int8Array) =>
    pairRules.every((rule) => {
      const same = values[rule.a] === values[rule.b]
      return rule.together === same
    })

  const seed = greedy()
  if (seed && (pairRules.length === 0 || rulesHold(seed.assign))) consider(seed)

  let nodes = 0
  let cut = false
  let space = slotCount
  /** Elo already placed on the teams in this branch. */
  let placedElo = 0
  const startedAt = now()

  const walk = (slot: number) => {
    if (cut) return
    if (slot === playerCount) {
      consider(evaluate(assign))
      return
    }
    if (++nodes % 512 === 0) {
      if (now() - startedAt > timeBudgetMs || nodes > maxNodes) {
        cut = true
        return
      }
    }
    const playerIndex = order[slot]!
    const elo = players[playerIndex]!.elo
    const left = playerCount - slot - 1
    // Placed elo plus the strongest players still unplaced, capped by the
    // slots that remain, is everything this branch can still reach. Nothing
    // below the allowance can catch the best lineup, so the branch is dead.
    const reachable =
      prefix[slot + Math.min(space, playerCount - slot)]! - prefix[slot]!
    if (bestElo > 0 && placedElo + reachable < bestElo - allowance) return

    const candidates: number[] = []
    for (let team = 0; team < teamCount; team++) {
      if (members[team]!.length >= goals[team]!.size) continue
      const twin = twinBefore[team]!
      if (twin >= 0 && members[twin]!.length === 0) continue
      candidates.push(team)
    }
    // Fill the emptiest team first so a usable lineup is found early.
    candidates.sort((a, b) => sums[a]! - sums[b]! || a - b)
    for (const team of candidates) {
      if (!compatible(playerIndex, team)) continue
      members[team]!.push(playerIndex)
      sums[team]! += elo
      assign[playerIndex] = team
      space--
      placedElo += elo
      walk(slot + 1)
      placedElo -= elo
      space++
      assign[playerIndex] = -1
      sums[team]! -= elo
      members[team]!.pop()
      if (cut) return
    }

    // Try placing stronger players first to raise the bound early, especially
    // when the greedy seed violated a pair rule. Still fill every possible slot.
    if (left >= space && canBench(playerIndex)) {
      benched[playerIndex] = 1
      walk(slot + 1)
      benched[playerIndex] = 0
    }
  }

  walk(0)

  const floor = bestElo - allowance
  const qualifying = found.filter((candidate) => candidate.totalElo >= floor)
  const seen = new Set(qualifying.map((candidate) => candidate.key))
  for (const leader of leaders.values())
    if (leader.totalElo >= floor && !seen.has(leader.key)) qualifying.push(leader)
  const computed = selectDiverse(qualifying.sort(byScore), Math.min(maxResults, maxArrangements))

  const toArrangement = (candidate: Candidate): OptimizeArrangement => {
    const teams = goals.map((goal, team) => {
      const list = players
        .filter((_, index) => candidate.assign[index] === team)
        .sort((a, b) => b.elo - a.elo || a.name.localeCompare(b.name))
      const sum = list.reduce((value, player) => value + player.elo, 0)
      const hits = goal.tags.filter((tag) =>
        list.some((player) => player.tags.includes(tag)),
      )
      const misses = goal.tags.filter((tag) => !hits.includes(tag))
      return { players: list, sum, strength: sum, hits, misses }
    })
    const benchedIds = players
      .filter((_, index) => candidate.assign[index] === -1)
      .map((player) => player.id)
    return {
      teams,
      totalElo: candidate.totalElo,
      hits: candidate.hits,
      goalCount,
      withinAllowance: candidate.totalElo >= floor,
      assignedCount: playerCount - benchedIds.length,
      benchedIds,
    }
  }

  return {
    arrangements: computed.map(toArrangement),
    bestElo,
    maxElo,
    playerCount,
    slotCount,
    goalCount,
    pairRules: pairRules.length,
    constraintFailure: pairRules.length > 0 && computed.length === 0,
    exhaustive: !cut,
    eloAllowance: allowance,
  }
}
