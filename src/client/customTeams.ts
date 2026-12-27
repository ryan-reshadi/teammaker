import {
  arrangementSpread,
  teamStrength,
  type SolverPlayer,
  type SolverTeam,
} from '../shared/balance'
import { expectationsFromStrengths, projectedElo } from '../shared/elo'
import type { Player } from '../shared/types'

export type BuilderMode = 'balanced' | 'custom' | 'optimize'

export type CustomArrangement = {
  /** One team per column, including empty ones, in display order. */
  teams: SolverTeam[]
  /** The even share of players the size weighting uses, over the filled teams. */
  reference: number
  assignedCount: number
  /** Available players not yet on a team. */
  unassignedCount: number
  /** Those unassigned players, in roster order, for the saved round's bench. */
  unassignedIds: string[]
  totalElo: number
  spread: number
  /** True once at least two teams have players. */
  comparable: boolean
  withinTolerance: boolean
  /** Win odds per column, or null for an empty or incomparable team. */
  odds: (number | null)[]
}

export function emptyTeams(teamCount: number): string[][] {
  return Array.from({ length: Math.max(0, teamCount) }, () => [])
}

/** Keep the first teams and their players, adding empty columns as needed. */
export function resizeTeams(teams: string[][], teamCount: number): string[][] {
  const count = Math.max(0, teamCount)
  const next = teams.slice(0, count).map((team) => [...team])
  while (next.length < count) next.push([])
  return next
}

/** A player belongs to at most one team, so assigning always moves them. */
export function assignPlayer(
  teams: string[][],
  playerId: string,
  teamIndex: number,
): string[][] {
  if (teamIndex < 0 || teamIndex >= teams.length) return teams
  return teams.map((team, index) => {
    const without = team.filter((id) => id !== playerId)
    return index === teamIndex ? [...without, playerId] : without
  })
}

export function unassignPlayer(teams: string[][], playerId: string): string[][] {
  return teams.map((team) => team.filter((id) => id !== playerId))
}

export function teamOfPlayer(teams: string[][], playerId: string): number | null {
  const index = teams.findIndex((team) => team.includes(playerId))
  return index < 0 ? null : index
}

/**
 * Drop players who left the roster or were sat out, and collapse duplicates.
 * New players are simply absent, so they start unassigned.
 */
export function reconcileTeams(
  teams: string[][],
  players: Player[],
  sitOutIds: string[],
): string[][] {
  const benched = new Set(sitOutIds)
  const allowed = new Set(
    players.filter((player) => !benched.has(player.id)).map((player) => player.id),
  )
  const seen = new Set<string>()
  return teams.map((team) =>
    team.filter((id) => {
      if (!allowed.has(id) || seen.has(id)) return false
      seen.add(id)
      return true
    }),
  )
}

/** The custom columns shaped exactly like a solver arrangement, plus stats. */
export function customArrangement(
  teams: string[][],
  players: Player[],
  sitOutIds: string[],
  tolerance: number,
): CustomArrangement {
  const benched = new Set(sitOutIds)
  const byId = new Map(players.map((player) => [player.id, player]))
  const assigned = new Set<string>()
  let assignedCount = 0

  const built: SolverTeam[] = teams.map((ids) => {
    const members: SolverPlayer[] = []
    for (const id of ids) {
      const player = byId.get(id)
      if (!player || benched.has(id) || assigned.has(id)) continue
      assigned.add(id)
      members.push({
        id: player.id,
        name: player.name,
        elo: projectedElo(player.elo),
        tags: player.tags,
      })
    }
    assignedCount += members.length
    return {
      players: members,
      sum: members.reduce((sum, player) => sum + player.elo, 0),
      strength: 0,
    }
  })

  const unassignedIds = players
    .filter((player) => !benched.has(player.id) && !assigned.has(player.id))
    .map((player) => player.id)
  const stats = compareTeams(built)
  return {
    ...stats,
    assignedCount,
    unassignedCount: unassignedIds.length,
    unassignedIds,
    totalElo: built.reduce((sum, team) => sum + team.sum, 0),
    withinTolerance: stats.comparable && stats.spread <= tolerance,
  }
}

/** Compare a lineup independently of the objective that selected its players. */
export function compareTeams<T extends SolverTeam>(lineup: T[]) {
  const assignedCount = lineup.reduce((sum, team) => sum + team.players.length, 0)
  const count = lineup.filter((team) => team.players.length > 0).length
  // An empty column is not a team this round: measuring the filled teams
  // against the empty slots would shrink the even share and inflate the size
  // weighting on every player, and with it the spread.
  const reference = count > 0 ? assignedCount / count : 0
  const built = lineup.map((team) => ({
    ...team,
    strength: teamStrength(team.sum, team.players.length, reference),
  }))
  const filled = built.filter((team) => team.players.length > 0)
  const comparable = filled.length >= 2
  const spread = comparable ? arrangementSpread(filled) : 0
  const filledOdds = comparable
    ? expectationsFromStrengths(filled.map((team) => team.strength))
    : []

  return {
    teams: built,
    reference,
    spread,
    comparable,
    odds: built.map((team) => {
      const index = filled.indexOf(team)
      return index < 0 ? null : (filledOdds[index] ?? null)
    }),
  }
}
