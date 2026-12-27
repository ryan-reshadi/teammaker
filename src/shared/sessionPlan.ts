import { arrangementSpread, teamSizes } from './balance'
import { MAX_MATCH_PLAYERS, MAX_MATCH_TEAMS, projectedElo, teamStrength } from './elo'
import type { Player, RoundConfig } from './types'

export type Attendance = 'available' | 'absent' | 'play'
export type SessionOptions = {
  teams: number
  capacity: number
  equal: boolean
  allowance: number
  attendance: ReadonlyMap<string, Attendance>[]
  priorBenches?: Record<string, number>
}
export type PlannedRound = {
  config: RoundConfig
  absent: string[]
  bestSpread: number
  repeatedTeammates: number
  repeatedOpponents: number
}
type Split = number[][]

/** Enumerate small fields without relabelling interchangeable teams. */
function partitions(pool: number[], sizes: number[], accept: (teams: Split) => void) {
  const teams: Split = []
  const visit = (remaining: number[]) => {
    const i = teams.length
    if (i === sizes.length - 1) {
      accept([...teams, remaining])
      return
    }
    const picked: number[] = []
    const choose = (from: number) => {
      const needed = sizes[i]! - picked.length
      if (needed === 0) {
        teams.push(picked.slice())
        visit(remaining.filter((p) => !picked.includes(p)))
        teams.pop()
        return
      }
      for (let j = from; j <= remaining.length - needed; j++) {
        // Once every remaining team has the same size, anchor the next player.
        if (!picked.length && sizes[i] === sizes.at(-1) && j > 0) break
        if (!picked.length && sizes[i] === sizes[i - 1] && remaining[j]! < teams[i - 1]![0]!) continue
        picked.push(remaining[j]!)
        choose(j + 1)
        picked.pop()
      }
    }
    choose(0)
  }
  visit(pool)
}

/** Bounded, reproducible starts and swaps for larger fields. */
function sample(pool: number[], sizes: number[], ratings: number[], accept: (teams: Split) => void) {
  let state = 61
  const random = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state / 4294967296 * n)
  }
  const order = pool.slice().sort((a, b) => ratings[b]! - ratings[a]!)
  for (let trial = 0; trial < 28; trial++) {
    if (trial) for (let i = order.length - 1; i > 0; i--) {
      const j = random(i + 1)
      ;[order[i], order[j]] = [order[j]!, order[i]!]
    }
    const teams = sizes.map(() => [] as number[])
    const sums = sizes.map(() => 0)
    const strength = (team: number, change = 0) =>
      teamStrength(sums[team]! + change, sizes[team]!, pool.length / sizes.length)
    for (const p of order) {
      let dest = -1
      for (let i = 0; i < sizes.length; i++)
        if (teams[i]!.length < sizes[i]! && (dest < 0 || strength(i) < strength(dest))) dest = i
      teams[dest]!.push(p)
      sums[dest] += ratings[p]!
    }
    // Pull the extremes together. Vary tied starts to keep other pairings in play.
    for (let step = 0; step < 20; step++) {
      const values = sizes.map((_, i) => strength(i))
      const a = values.indexOf(Math.max(...values))
      const b = values.indexOf(Math.min(...values))
      let gap = values[a]! - values[b]!
      let swap: [number, number, number] | undefined
      for (const [i, p] of teams[a]!.entries()) for (const [j, q] of teams[b]!.entries()) {
        const change = ratings[q]! - ratings[p]!
        const next = Math.abs(strength(a, change) - strength(b, -change))
        if (next + 1e-6 < gap) {
          swap = [i, j, change]
          gap = next
        }
      }
      if (!swap) break
      const [i, j, change] = swap
      ;[teams[a]![i], teams[b]![j]] = [teams[b]![j]!, teams[a]![i]!]
      sums[a] += change
      sums[b] -= change
    }
    accept(teams)
  }
}

export function planSession(roster: readonly Player[], options: SessionOptions): PlannedRound[] {
  const { teams, capacity, equal, allowance, attendance, priorBenches } = options
  if (!Number.isInteger(teams) || teams < 2 || teams > MAX_MATCH_TEAMS ||
      !Number.isInteger(capacity) || capacity < 1 || capacity > MAX_MATCH_PLAYERS ||
      !Number.isInteger(allowance) || allowance < 0 || allowance > 200 ||
      attendance.length < 2 || attendance.length > 12)
    throw new Error('Choose 2–12 rounds, 2–8 teams, 1–10 spots per team and 0–200 extra Elo.')
  const n = roster.length
  if (n > 200 || new Set(roster.map(p => p.id)).size !== n)
    throw new Error('Choose up to 200 distinct players.')
  const ratings = roster.map(p => projectedElo(p.elo))
  const previous = roster.map(p => priorBenches?.[p.id] ?? 0)
  const debt = roster.map(() => 0)
  const lastRest = roster.map(() => -1)
  const teammates = new Uint8Array(n * n)
  const opponents = new Uint8Array(n * n)

  return attendance.map((status, round) => {
    const absent: string[] = []
    const pinned: number[] = []
    const flexible: number[] = []
    roster.forEach(({ id }, i) => {
      const entry = status.get(id)
      if (entry === 'absent') absent.push(id)
      else (entry === 'play' ? pinned : flexible).push(i)
    })
    const present = n - absent.length
    if (present < teams) throw new Error(`Round ${round + 1} needs at least ${teams} players. Check attendance or reduce the team count.`)
    const places = Math.min(teams * capacity, equal ? present - present % teams : present)
    if (pinned.length > places)
      throw new Error(`Round ${round + 1} has ${pinned.length} reserved players for ${places} spots. Release a spot or increase capacity.`)

    // Accrue only while eligible. Rotate equal claims before consulting history.
    const rests = present - places
    for (const p of flexible) debt[p] += rests / flexible.length
    flexible.sort((a, b) => Math.round((debt[b]! - debt[a]!) * 1e8) ||
      lastRest[a]! - lastRest[b]! || previous[a]! - previous[b]! || a - b)
    const bench = flexible.slice(0, rests)
    for (const p of bench) {
      debt[p] -= 1
      lastRest[p] = round
    }
    const pool = [...pinned, ...flexible.slice(rests)].sort((a, b) => a - b)
    const sizes = teamSizes(places, teams)
    const candidates: { split: Split; spread: number; cost: number }[] = []
    const pairs = (split: Split, commit: boolean) => {
      let cost = 0, repeatedTeammates = 0, repeatedOpponents = 0
      for (const [i, side] of split.entries()) for (const a of side) {
        for (let j = i; j < split.length; j++) for (const b of split[j]!) {
          if (i === j && b <= a) continue
          const key = Math.min(a, b) * n + Math.max(a, b)
          const matrix = i === j ? teammates : opponents
          if (matrix[key]) {
            cost += matrix[key]!
            if (i === j) repeatedTeammates++
            else repeatedOpponents++
          }
          if (commit) matrix[key]++
        }
      }
      return { cost, repeatedTeammates, repeatedOpponents }
    }
    const total = (side: number[]) => side.reduce((sum, i) => sum + ratings[i]!, 0)
    const consider = (split: Split) => {
      const spread = arrangementSpread(split.map(side => ({
        strength: teamStrength(total(side), side.length, places / teams),
      })))
      candidates.push({ split, spread, cost: pairs(split, false).cost })
    }
    if (places <= 9) partitions(pool, sizes, consider)
    else sample(pool, sizes, ratings, consider)
    const bestSpread = Math.min(...candidates.map(c => c.spread))
    const limit = bestSpread + allowance
    const chosen = candidates.filter(c => c.spread <= limit + 1e-8)
      .sort((a, b) => a.cost - b.cost || a.spread - b.spread)[0]!
    const { repeatedTeammates, repeatedOpponents } = pairs(chosen.split, true)
    return {
      absent, bestSpread, repeatedTeammates, repeatedOpponents,
      config: {
        version: 2, teamCount: teams, spread: chosen.spread, tolerance: limit,
        benchedIds: bench.map(i => roster[i]!.id),
        teams: chosen.split.map(side => ({
          sum: total(side),
          players: side.map(i => {
            const { id, name, tags } = roster[i]!
            return { id, name, elo: ratings[i]!, tags: [...tags] }
          }),
        })),
      },
    }
  })
}
