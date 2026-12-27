import { MAX_MATCH_PLAYERS, MAX_MATCH_TEAMS } from '../shared/elo'
import type { SolverTeam } from '../shared/balance'
import type { Player, RoundConfig } from '../shared/types'
import type { RematchTeam } from './rematch'

/** Only the displayed team fields belong in a snapshot. */
export function snapshot(
  teams: SolverTeam[], tolerance: number, spread: number, bench: string[],
): RoundConfig {
  return {
    version: 2, teamCount: teams.length, tolerance, spread,
    teams: teams.map(({ sum, players }) => ({
      sum, players: players.map(({ id, name, elo, tags }) => ({ id, name, elo, tags })),
    })),
    benchedIds: [...new Set(bench)],
  }
}

/** Copy only the player names on each team. Keep private roster metadata local. */
export function lineupText(config: RoundConfig): string {
  return config.teams.map(({ players }, i) =>
    `Team ${i + 1} — ${players.map((p) => p.name.replace(/[\r\n]+/g, ' ')).join(', ') || 'Empty'}`,
  ).join('\n')
}

export function lineupDraft(config: RoundConfig, players: Player[], unavailable: string[]):
  { teams: RematchTeam[] } | { error: string } {
  const { teams } = config
  if (teams.length < 2 || teams.length > MAX_MATCH_TEAMS ||
      teams.some((team) => !team.players.length || team.players.length > MAX_MATCH_PLAYERS))
    return { error: `Use 2–${MAX_MATCH_TEAMS} teams with 1–${MAX_MATCH_PLAYERS} players each. Adjust the teams in Custom first.` }
  const roster = new Map(players.map((p) => [p.id, p]))
  const seen = new Set<string>()
  const draft: RematchTeam[] = []
  for (const team of teams) {
    const entries: RematchTeam = []
    for (const { id, name } of team.players) {
      const current = roster.get(id)
      if (!current) return { error: `${name} has left the roster. Adjust the teams in Custom first.` }
      if (unavailable.includes(id))
        return { error: `${current.name} is unavailable. Mark them available or adjust the teams first.` }
      if (seen.has(id)) return { error: `${current.name} appears twice. Adjust the teams first.` }
      seen.add(id)
      entries.push({ key: crypto.randomUUID(), id, name: current.name, tracked: true, damage: '' })
    }
    draft.push(entries)
  }
  return { teams: draft }
}
