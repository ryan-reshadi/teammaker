import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import {
  TEAM_SIZE_BONUS,
  teamSizeHint,
  teamSizePercent,
  teamSizes,
  type PairRule,
  type SolveResult,
  type SolverTeam,
} from '../../shared/balance'
import { expectationsFromStrengths, UNRANKED_SEED } from '../../shared/elo'
import type { OptimizeResult, OptimizeTeamGoal } from '../../shared/optimize'
import {
  roleCoverage,
  tagLabel,
  tagShort,
} from '../../shared/roles'
import type { GroupTag, Player, RoundConfig } from '../../shared/types'
import { teamColor } from '../colors'
import {
  compareTeams,
  customArrangement,
  type BuilderMode,
} from '../customTeams'
import type { DropTarget } from '../playerDrag'
import { syncPairRules } from '../pairRules'
import { optimizeInWorker, solveInWorker } from '../solverClient'
import { describeSolveResult } from '../solvePresentation'
import { OptimizeGoals } from './OptimizeGoals'
import { ResultStatus } from './ResultStatus'
import { Select } from './Select'

function countRoles(players: SolverTeam['players'], tagIds: string[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const player of players)
    for (const tag of player.tags ?? [])
      if (tagIds.includes(tag)) counts[tag] = (counts[tag] ?? 0) + 1
  return counts
}

type Props = {
  players: Player[]
  tags: GroupTag[]
  sitOutIds: string[]
  customTeams: string[][]
  builderMode: BuilderMode
  onBuilderMode: (mode: BuilderMode) => void
  /** Clears the custom draft and returns to the generated result. */
  onGenerateBalanced: () => void
  onClearCustom: () => void
  onAssignPlayer: (id: string, teamIndex: number | null) => void
  /** The team or roster under a pointer drag, for highlighting. */
  dropTarget: DropTarget | null
  /** The player picked by tap, whose name labels every target. */
  armedName?: string | null
  onPlace?: (teamIndex: number | null) => void
  teamCount: number
  tolerance: number
  onTeamCount: (value: number) => void
  onTolerance: (value: number) => void
  suggestions: string[]
  benchNote: string
  onSitOut: (ids: string[]) => void
  onSaveRound: (config: RoundConfig) => Promise<void>
  saved: string
}

function TeamColumn({
  team,
  index,
  max,
  odds,
  tags,
  reference,
  placeholder,
  dropEnabled,
  dropActive,
  placeName,
  onPlace,
  missing,
  onRemovePlayer,
}: {
  team: SolverTeam
  index: number
  max: number
  odds: number | null
  tags: GroupTag[]
  /** Shown in place of the player list when a custom team is empty. */
  placeholder?: string
  /** Marks this column as a drop zone while the custom draft is active. */
  dropEnabled?: boolean
  dropActive?: boolean
  /** The armed player this column can place with a tap, if any. */
  placeName?: string | null
  onPlace?: (teamIndex: number) => void
  /** Tag goals this team does not cover, shown as missing chips. */
  missing?: string[]
  onRemovePlayer?: (id: string) => void
  /** The even share of players, which an uneven team's size is measured against. */
  reference: number
}) {
  const roles = countRoles(team.players, tags.map((tag) => tag.id))
  const sizePercent = teamSizePercent(team.players.length, reference)
  // The bar is the win odds themselves: each team's share of the chance to win,
  // so the widths read against each other. A column with no odds to show (an
  // empty or incomparable custom team) keeps its size-weighted strength instead.
  const barPercent =
    team.players.length === 0
      ? 0
      : odds === null
        ? (team.strength / max) * 100
        : odds * 100
  const oddsText =
    odds === null ? 'Win odds unavailable' : `Win odds ${Math.round(odds * 100)}%`
  return (
    <div
      className={`team${dropActive ? ' drop-active' : ''}`}
      data-drop-kind={dropEnabled ? 'team' : undefined}
      data-team-index={dropEnabled ? index : undefined}
      style={
        {
          '--team-color': teamColor(index),
          '--team-index': index,
        } as CSSProperties
      }
    >
      <div className="team-head">
        <span className="team-name">Team {index + 1}</span>
        <span
          className="team-sum"
          title={team.players.length > 0 ? teamSizeHint(sizePercent) : undefined}
        >
          {team.sum}
        </span>
      </div>
      <div className="team-bar" aria-hidden="true">
        <span
          style={{
            width: team.players.length ? `${Math.max(6, barPercent)}%` : '0%',
          }}
        />
      </div>
      {/* The percentage stays off the card; the bar carries it, and this keeps
          the number readable to a screen reader. */}
      <span className="sr-only">{oddsText}</span>
      <div className="team-odds-row">
        <span className="team-odds-label">
          {odds === null ? (team.players.length ? 'strength' : 'empty') : 'win odds'}
          {team.players.length === 0 || sizePercent === 0
            ? ''
            : ` · size ${sizePercent > 0 ? '+' : ''}${sizePercent}%`}
        </span>
      </div>
      {Object.keys(roles).length > 0 && (
        <div className="team-roles">
          {Object.entries(roles).map(([role, count]) => (
            <span className="team-role" key={role} title={`${tagLabel(tags, role)}${count > 1 ? ` ×${count}` : ''}`}>
              {tagShort(tags, role)}
              {count > 1 ? count : ''}
            </span>
          ))}
        </div>
      )}
      {missing && missing.length > 0 && (
        <div className="team-missing">
          {missing.map((role) => (
            <span
              className="team-role missing"
              key={role}
              title={`Missing ${tagLabel(tags, role)}`}
            >
              {tagShort(tags, role)}
            </span>
          ))}
        </div>
      )}
      {placeName && onPlace && (
        <button
          type="button"
          className="team-place"
          title={`Place ${placeName} on Team ${index + 1}`}
          onClick={() => onPlace(index)}
        >
          Place {placeName} on Team {index + 1}
        </button>
      )}
      {team.players.length === 0 && placeholder ? (
        <p className="team-empty">{placeholder}</p>
      ) : (
        <ul className="team-list">
          {team.players.map((player) => (
            <li key={player.id}>
              <span className="team-player">{player.name}</span>
              <span className="team-skill">{player.elo}</span>
              {onRemovePlayer && (
                <button
                  type="button"
                  className="icon-button team-remove"
                  aria-label={`Take ${player.name} off Team ${index + 1}`}
                  title={`Take ${player.name} off this team`}
                  onClick={() => onRemovePlayer(player.id)}
                >
                  ×
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const toleranceHint = (tolerance: number) =>
  tolerance === 0
    ? 'Only a perfect split counts.'
    : tolerance <= 50
      ? 'Very tight — under half a rating point between teams.'
      : tolerance <= 150
        ? 'Balanced, with room to move.'
        : 'Loose — more combinations, more lopsided teams.'

export function Build({
  players,
  tags,
  sitOutIds,
  customTeams,
  builderMode,
  onBuilderMode,
  onGenerateBalanced,
  onClearCustom,
  onAssignPlayer,
  dropTarget,
  armedName = null,
  onPlace,
  teamCount,
  tolerance,
  onTeamCount,
  onTolerance,
  suggestions,
  benchNote,
  onSitOut,
  onSaveRound,
  saved,
}: Props) {
  const [result, setResult] = useState<SolveResult | null>(null)
  const [signature, setSignature] = useState('')
  const [index, setIndex] = useState(0)
  const [solving, setSolving] = useState(false)
  const [error, setError] = useState('')
  const [spreadRoles, setSpreadRoles] = useState(true)
  const [roleAllowance, setRoleAllowance] = useState(0)
  const [pairRules, setPairRules] = useState<PairRule[]>([])
  const [pairA, setPairA] = useState('')
  const [pairB, setPairB] = useState('')
  const [pairKind, setPairKind] = useState<PairRule['kind']>('together')
  const [pairNotice, setPairNotice] = useState('')
  const [optimizeGoals, setOptimizeGoals] = useState<OptimizeTeamGoal[]>([])
  const [eloAllowance, setEloAllowance] = useState(100)
  const [optimized, setOptimized] = useState<OptimizeResult | null>(null)
  const [optimizeIndex, setOptimizeIndex] = useState(0)
  const [optimizeSignature, setOptimizeSignature] = useState('')

  const benched = new Set(sitOutIds)
  const available = players.filter((player) => !benched.has(player.id))
  const hasRoles = tags.length > 0 && available.some((player) => player.tags.length > 0)
  // Each team starts with the even share of the roster as its size, so the
  // default fills every slot; the goal editor adjusts from there.
  const defaultSizes = teamSizes(available.length, teamCount)
  const goals = Array.from(
    { length: teamCount },
    (_, index): OptimizeTeamGoal =>
      optimizeGoals[index] ?? { size: Math.max(1, Math.min(10, defaultSizes[index] ?? 1)), tags: [] },
  )
  const slotTotal = goals.reduce((sum, goal) => sum + goal.size, 0)
  const { rules: activePairRules, notice: pairDrop } = syncPairRules(
    pairRules,
    available.map((player) => player.id),
  )
  useEffect(() => {
    if (!pairDrop) return
    setPairRules(activePairRules)
    setPairNotice(pairDrop)
  }, [activePairRules, pairDrop])
  const playerName = (id: string) =>
    players.find((player) => player.id === id)?.name ?? 'Player'
  const pairSignature = activePairRules
    .map((rule) => `${rule.kind}:${[rule.a, rule.b].sort().join('+')}`)
    .sort()
    .join(',')
  const rosterSignature = JSON.stringify(players.map((p) =>
    [p.id, p.name, p.elo, benched.has(p.id), p.tags],
  ))
  const currentSignature = `${teamCount}:${tolerance}:${spreadRoles}:${roleAllowance}:${pairSignature}:${rosterSignature}`
  const stale = Boolean(result) && signature !== currentSignature
  const optimizeCurrentSignature = `${goals
    .map((goal) => `${goal.size}:${goal.tags.join('+')}`)
    .join('|')}:${eloAllowance}:${pairSignature}:${rosterSignature}`
  const optimizeStale =
    Boolean(optimized) && optimizeSignature !== optimizeCurrentSignature
  const optimizedShown = optimized?.arrangements[optimizeIndex] ?? null
  const comparison = optimizedShown ? compareTeams(optimizedShown.teams) : null
  const optimizedMax = comparison
    ? Math.max(...comparison.teams.map((team) => team.strength), 1)
    : 1
  const arrangements = result?.arrangements ?? []
  const shown = arrangements[index] ?? null
  const max = shown ? Math.max(...shown.teams.map((team) => team.strength), 1) : 1
  const description = result ? describeSolveResult(result, index) : null
  const reference = shown
    ? shown.teams.reduce((count, team) => count + team.players.length, 0) /
      shown.teams.length
    : 0
  // A team above an even share counts for more, so an extra body is never
  // mistaken for a fair match on elo alone.
  const uneven = shown
    ? shown.teams.some(
        (team) => team.players.length !== shown.teams[0]!.players.length,
      )
    : false
  const odds = shown
    ? expectationsFromStrengths(shown.teams.map((team) => team.strength))
    : []
  const custom = useMemo(
    () =>
      builderMode === 'custom'
        ? customArrangement(customTeams, players, sitOutIds, tolerance)
        : null,
    [builderMode, customTeams, players, sitOutIds, tolerance],
  )
  const customMax = custom
    ? Math.max(...custom.teams.map((team) => team.strength), 1)
    : 1
  const customView = {
    bestEffort: false,
    coverage: null,
    notice: null,
    offerTolerance: false,
    offerClearPairs: false,
  }

  async function generate() {
    if (solving) return
    if (available.length < teamCount) {
      setError(`You need at least ${teamCount} available players.`)
      return
    }
    onGenerateBalanced()
    setSolving(true)
    setError('')
    try {
      const next = await solveInWorker(
        available.map((player) => ({
          id: player.id,
          name: player.name,
          elo: player.elo,
          tags: player.tags,
        })),
        {
          teamCount,
          tolerance,
          spreadRoles: hasRoles ? spreadRoles : false,
          roleAllowance: hasRoles && spreadRoles ? roleAllowance : 0,
          pairRules: activePairRules,
          tagIds: tags.map((tag) => tag.id),
          // A lopsided shape (2 v 5 out of seven) may be the only split inside
          // the tolerance. It is searched after the even sizes and always ranks
          // behind them.
          maxSizeGap: 2,
        },
      )
      setResult(next)
      setSignature(currentSignature)
      setIndex(0)
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'These teams could not be balanced.',
      )
    } finally {
      setSolving(false)
    }
  }

  async function optimizeTeams() {
    if (solving) return
    const planned = goals.map((goal) => ({
      size: Math.max(0, Math.min(goal.size, available.length)),
      tags: goal.tags,
    }))
    if (planned.reduce((sum, goal) => sum + goal.size, 0) === 0) {
      setError('Give at least one team a size to fill.')
      return
    }
    setSolving(true)
    setError('')
    try {
      const next = await optimizeInWorker(
        available.map((player) => ({
          id: player.id,
          name: player.name,
          elo: player.elo,
          tags: player.tags,
        })),
        {
          goals: planned,
          eloAllowance,
          pairRules: activePairRules,
          tagIds: tags.map((tag) => tag.id),
          // Slightly wider than the balancer's budget: this search also
          // decides who sits, and the ceiling keeps the interface responsive.
          timeBudgetMs: 400,
        },
      )
      setOptimized(next)
      setOptimizeSignature(optimizeCurrentSignature)
      setOptimizeIndex(0)
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'These teams could not be optimized.',
      )
    } finally {
      setSolving(false)
    }
  }

  const suggestedNames = players
    .filter((player) => suggestions.includes(player.id))
    .map((player) => player.name)

  const addPairRule = () => {
    if (!pairA || !pairB || pairA === pairB) {
      setError('Pick two different players for a pair rule.')
      return
    }
    const duplicate = pairRules.some(
      (rule) =>
        (rule.a === pairA && rule.b === pairB) ||
        (rule.a === pairB && rule.b === pairA),
    )
    if (duplicate) {
      setError('That pair already has a rule.')
      return
    }
    setPairRules((previous) => [...previous, { a: pairA, b: pairB, kind: pairKind }])
    setPairA('')
    setPairB('')
    setPairNotice('')
    setError('')
  }

  const removePairRule = (index: number) => {
    setPairRules((previous) => previous.filter((_rule, position) => position !== index))
    setPairNotice('')
  }

  const clearPairRules = () => {
    setPairRules([])
    setPairNotice('')
    setError('')
    // A failed search is only about those rules; clear it with them so the
    // warning does not outlive the rules that caused it.
    if (result?.constraintFailure) {
      setResult(null)
      setSignature('')
      setIndex(0)
    }
    if (optimized?.constraintFailure) {
      setOptimized(null)
      setOptimizeSignature('')
      setOptimizeIndex(0)
    }
  }

  return (
    <section className="panel build" aria-labelledby="build-title">
      <div className="panel-head">
        <div>
          <h2 id="build-title">Build</h2>
          <p className="sub">
            {available.length} available · {teamCount} teams ·{' '}
            {builderMode === 'optimize'
              ? `${slotTotal} slots`
              : `tolerance ±${tolerance} elo`}
          </p>
        </div>
        <div className="builder-mode">
          <Select
            className="builder-mode-select"
            size="pill"
            label="Team building function"
            value={builderMode}
            onChange={(event) =>
              onBuilderMode(event.target.value as BuilderMode)
            }
          >
            <option value="balanced">Balanced — even teams</option>
            <option value="custom">Custom — arrange by hand</option>
            <option value="optimize">Optimize — sizes, tags, rules</option>
          </Select>
        </div>
      </div>

      <div className="controls">
        <div className="control">
          <span className="control-label" id="teams-label">
            Teams
          </span>
          <div className="stepper" role="group" aria-labelledby="teams-label">
            <button
              type="button"
              aria-label="Fewer teams"
              disabled={teamCount <= 2}
              onClick={() => onTeamCount(teamCount - 1)}
            >
              −
            </button>
            <output aria-live="polite">{teamCount}</output>
            <button
              type="button"
              aria-label="More teams"
              disabled={teamCount >= 8}
              onClick={() => onTeamCount(teamCount + 1)}
            >
              +
            </button>
          </div>
        </div>
        {builderMode === 'optimize' ? (
          <div className="control grow">
            <label className="control-label" htmlFor="elo-allowance">
              Tag allowance{' '}
              <span className="control-value">±{eloAllowance} elo</span>
            </label>
            <input
              id="elo-allowance"
              className="range"
              type="range"
              min={0}
              max={1000}
              step={25}
              value={eloAllowance}
              onChange={(event) => setEloAllowance(Number(event.target.value))}
            />
            <p className="hint">
              {eloAllowance === 0
                ? 'Strongest lineup first; tags only break ties.'
                : `Placed elo may drop ${eloAllowance} below the strongest lineup for better tag coverage.`}
            </p>
          </div>
        ) : (
          <div className="control grow">
            <label className="control-label" htmlFor="tolerance">
              Tolerance <span className="control-value">±{tolerance} elo</span>
            </label>
            <input
              id="tolerance"
              className="range"
              type="range"
              min={0}
              max={2000}
              step={25}
              value={tolerance}
              onChange={(event) => onTolerance(Number(event.target.value))}
            />
            <p className="hint">{toleranceHint(tolerance)}</p>
          </div>
        )}
      </div>

      {available.some((player) => player.elo === 0) && (
        <p className="hint">Unrated players count as {UNRANKED_SEED} Elo until their first rated match.</p>
      )}

      {builderMode === 'balanced' && suggestions.length > 0 && (
        <div className="suggestion">
          <p>
            Play with all {available.length}, or sit {suggestions.length} for equal team sizes.
            {' '}Fewest sits {benchNote}:{' '}
            <strong>{suggestedNames.join(', ')}</strong>.
          </p>
          <button type="button" className="quiet" onClick={() => onSitOut(suggestions)}>
            Mark them unavailable
          </button>
        </div>
      )}

      {builderMode === 'optimize' && (
        <OptimizeGoals
          goals={goals}
          tags={tags}
          available={available.length}
          onChange={setOptimizeGoals}
        />
      )}

      {builderMode === 'balanced' && hasRoles && (
        <label className="role-toggle">
          <input
            type="checkbox"
            checked={spreadRoles}
            onChange={(event) => setSpreadRoles(event.target.checked)}
          />
          <span>
            <strong>Spread roles</strong> — among equally balanced splits, prefer
            the ones that give every team each shared role.
          </span>
        </label>
      )}

      {builderMode === 'balanced' && hasRoles && spreadRoles && (
        <label className="role-allowance">
          <span className="control-label">Role preference</span>
          <Select
            className="input"
            value={roleAllowance}
            onChange={(event) => setRoleAllowance(Number(event.target.value))}
          >
            <option value={0}>Tightest first</option>
            <option value={50}>Prefer roles within 50 elo</option>
            <option value={100}>Prefer roles within 100 elo</option>
          </Select>
          <span className="hint">
            How much extra spread to accept for better role coverage.
          </span>
        </label>
      )}

      {builderMode !== 'custom' && (
      <details className="pair-rules">
        <summary>
          Pair rules
          {activePairRules.length > 0 && ` · ${activePairRules.length}`}
        </summary>
        <p className="hint">
          Hard rules: every shown split keeps these players together or apart.
        </p>
        <div className="pair-rule-form">
          <Select
            className="input"
            value={pairA}
            label="First player for the pair rule"
            onChange={(event) => setPairA(event.target.value)}
          >
            <option value="">Player…</option>
            {available.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </Select>
          <Select
            className="input"
            value={pairKind}
            label="Pair rule relationship"
            onChange={(event) =>
              setPairKind(event.target.value === 'apart' ? 'apart' : 'together')
            }
          >
            <option value="together">with</option>
            <option value="apart">apart from</option>
          </Select>
          <Select
            className="input"
            value={pairB}
            label="Second player for the pair rule"
            onChange={(event) => setPairB(event.target.value)}
          >
            <option value="">Player…</option>
            {available.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </Select>
          <button type="button" className="quiet" onClick={addPairRule}>
            Add
          </button>
        </div>
        {activePairRules.length > 0 && (
          <ul className="pair-rule-list">
            {activePairRules.map((rule) => (
              <li key={`${rule.a}:${rule.b}:${rule.kind}`}>
                <span>
                  {playerName(rule.a)}{' '}
                  {rule.kind === 'together' ? 'with' : 'apart from'}{' '}
                  {playerName(rule.b)}
                </span>
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Remove pair rule for ${playerName(rule.a)} and ${playerName(rule.b)}`}
                  onClick={() => removePairRule(pairRules.indexOf(rule))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        {pairRules.length > 0 && (
          <button type="button" className="quiet" onClick={clearPairRules}>
            Clear pair rules
          </button>
        )}
      </details>
      )}
      {builderMode !== 'custom' && pairNotice && (
        <p className="hint pair-notice" role="status">
          {pairNotice}
        </p>
      )}

      <div className="build-actions">
        <button
          type="button"
          className="primary generate"
          onClick={() =>
            void (builderMode === 'optimize' ? optimizeTeams() : generate())
          }
          disabled={solving}
        >
          {builderMode === 'custom'
            ? 'Generate balanced teams'
            : builderMode === 'optimize'
              ? solving
                ? 'Optimizing…'
                : optimized
                  ? 'Optimize again'
                  : 'Optimize teams'
              : solving
                ? 'Balancing…'
                : result
                  ? 'Generate again'
                  : 'Generate teams'}
        </button>
        {builderMode === 'custom' && (
          <button type="button" className="quiet" onClick={onClearCustom}>
            Clear teams
          </button>
        )}
        {builderMode === 'custom' && (
          <span className="hint">Generating replaces your custom teams.</span>
        )}
        {builderMode === 'optimize'
          ? optimized &&
            optimizeStale && (
              <span className="stale">
                Roster or goals changed — optimize again to update.
              </span>
            )
          : builderMode === 'balanced' &&
            stale && (
              <span className="stale">
                Roster changed — generate again to update.
              </span>
            )}
      </div>

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <div className="results" aria-live="polite">
        {custom ? (
          <>
            <ResultStatus
              view={customView}
              spread={custom.spread}
              withinTolerance={custom.withinTolerance}
              totalElo={custom.totalElo}
              comparable={custom.comparable}
              unassigned={custom.unassignedCount}
              onWiden={() => {}}
            />

            <div className="teams">
              {custom.teams.map((team, position) => (
                <TeamColumn
                  key={position}
                  team={team}
                  index={position}
                  max={customMax}
                  odds={custom.odds[position] ?? null}
                  tags={tags}
                  reference={custom.reference}
                  placeholder={
                    armedName
                      ? 'Tap the button above to place'
                      : 'Drag a player here'
                  }
                  dropEnabled
                  dropActive={
                    dropTarget?.kind === 'team' &&
                    dropTarget.teamIndex === position
                  }
                  placeName={armedName}
                  onPlace={onPlace}
                  onRemovePlayer={(id) => onAssignPlayer(id, null)}
                />
              ))}
            </div>

            {custom.assignedCount === 0 && (
              <p className="caption">
                No players assigned yet. Tap a player to pick them up and tap a
                team, or drag one across, to see live elo, win odds and spread.
              </p>
            )}
            {!custom.comparable && custom.assignedCount > 0 && (
              <p className="caption">
                Put players on at least two teams to compare win odds and
                spread.
              </p>
            )}
            {custom.comparable && (
              <p className="caption odds-caption">
                Win odds are elo-only pre-match estimates; roles and damage can
                change the outcome.
              </p>
            )}
            {hasRoles &&
              custom.assignedCount > 0 &&
              custom.teams.every((team) => team.players.length > 0) &&
              (() => {
                const { missing } = roleCoverage(
                  custom.teams,
                  tags.map((tag) => tag.id),
                )
                if (missing.length === 0)
                  return (
                    <p className="caption role-gaps good">
                      Every shared role is on every team.
                    </p>
                  )
                const shownGaps = missing.slice(0, 3).map(
                  (gap) =>
                    `Team ${gap.teamIndex + 1} has no ${tagLabel(tags, gap.role)}`,
                )
                return (
                  <p className="caption role-gaps">
                    Role gaps: {shownGaps.join(' · ')}
                    {missing.length > 3 ? ` · +${missing.length - 3} more` : ''}
                  </p>
                )
              })()}

            <div className="result-actions">
              <button
                type="button"
                className="primary"
                disabled={custom.assignedCount === 0 || solving}
                onClick={() =>
                  void onSaveRound({
                    version: 2,
                    teamCount,
                    tolerance,
                    spread: custom.comparable ? custom.spread : 0,
                    teams: custom.teams.map((team) => ({
                      sum: team.sum,
                      players: team.players.map((player) => ({
                        id: player.id,
                        name: player.name,
                        elo: player.elo,
                        tags: player.tags,
                      })),
                    })),
                    // Anyone left off a team sits this round too. Without them
                    // the saved bench undercounts and the fairness history is
                    // wrong.
                    benchedIds: [
                      ...new Set([...sitOutIds, ...custom.unassignedIds]),
                    ],
                  })
                }
              >
                Save round
              </button>
              {saved && <span className="saved">{saved}</span>}
            </div>
          </>
        ) : builderMode === 'optimize' ? (
          !optimized ? (
            <p className="empty-state">
              Set a size and ideal tags for each team, add any pair rules, then
              optimize. We search the lineups that place the strongest roster
              and take the ones that cover the most team tags.
            </p>
          ) : !optimizedShown || !comparison ? (
            <div className="warning constraint-failure">
              <p>
                {optimized.exhaustive
                  ? 'No lineup fits these team sizes and pair rules. Every split was checked.'
                  : 'The search stopped before finding a lineup. Try again or adjust the team goals.'}
              </p>
              <div className="warning-actions">
                <button type="button" className="quiet" onClick={clearPairRules}>
                  Clear pair rules
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="result-head">
                <span className="arrangement-count">
                  Lineup {optimizeIndex + 1} of {optimized.arrangements.length}
                </span>
                {optimized.arrangements.length > 1 && (
                  <div className="pager">
                    <button
                      type="button"
                      aria-label="Previous lineup"
                      onClick={() =>
                        setOptimizeIndex(
                          (optimizeIndex - 1 + optimized.arrangements.length) %
                            optimized.arrangements.length,
                        )
                      }
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      aria-label="Next lineup"
                      onClick={() =>
                        setOptimizeIndex(
                          (optimizeIndex + 1) % optimized.arrangements.length,
                        )
                      }
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>

              <div className="result-meta">
                <span className="chip good">Elo {optimizedShown.totalElo}</span>
                {comparison.comparable && <span className="chip">Spread {Math.round(comparison.spread)}</span>}
                <span className="chip">
                  Tags {optimizedShown.hits}/{optimized.goalCount}
                </span>
                {optimizedShown.benchedIds.length > 0 && (
                  <span className="chip">
                    {optimizedShown.benchedIds.length} benched
                  </span>
                )}
                <span className="muted">
                  Best elo {optimized.bestElo} of {optimized.maxElo}
                </span>
              </div>

              <div
                className="teams"
                key={`${optimizeSignature}-${optimizeIndex}`}
              >
                {comparison.teams.map((team, position) => (
                  <TeamColumn
                    key={position}
                    team={team}
                    index={position}
                    max={optimizedMax}
                    odds={comparison.odds[position] ?? null}
                    tags={tags}
                    reference={comparison.reference}
                    missing={team.misses}
                  />
                ))}
              </div>
              <p className="caption">
                Optimized for the highest placed total elo; tag goals are best
                effort within {optimized.eloAllowance} elo.
                {!optimized.exhaustive
                  ? ' The search stopped early, so a stronger lineup may exist.'
                  : ''}
              </p>
              {optimizedShown.benchedIds.length > 0 && (
                <p className="caption">Bench · {optimizedShown.benchedIds.map(playerName).join(', ')}</p>
              )}

              <div className="result-actions">
                <button
                  type="button"
                  className="primary"
                  disabled={optimizeStale || solving}
                  title={
                    optimizeStale
                      ? 'The roster or goals changed — optimize again before saving.'
                      : undefined
                  }
                  onClick={() =>
                    void onSaveRound({
                      version: 2,
                      teamCount,
                      tolerance,
                      spread: comparison.spread,
                      teams: optimizedShown.teams.map((team) => ({
                        sum: team.sum,
                        players: team.players.map((player) => ({
                          id: player.id,
                          name: player.name,
                          elo: player.elo,
                          tags: player.tags,
                        })),
                      })),
                      benchedIds: [
                        ...new Set([
                          ...sitOutIds,
                          ...optimizedShown.benchedIds,
                        ]),
                      ],
                    })
                  }
                >
                  Save round
                </button>
                {saved && <span className="saved">{saved}</span>}
              </div>
            </>
          )
        ) : solving && !shown ? (
          <div className="skeleton" aria-label="Balancing teams">
            <span />
            <span />
            <span />
          </div>
        ) : !result || !description ? (
          <p className="empty-state">
            Rate your players, choose how many teams you need, then generate.
            We count the splits that fit your tolerance and show the most
            different ones.
          </p>
        ) : !shown ? (
          <div className="warning constraint-failure">
            <p>{description.notice ?? 'No split matches your pair rules.'}</p>
            <div className="warning-actions">
              {description.offerTolerance && (
                <button
                  type="button"
                  className="quiet"
                  onClick={() => onTolerance(Math.min(2000, tolerance + 100))}
                >
                  Widen tolerance by 100
                </button>
              )}
              {description.offerClearPairs && (
                <button type="button" className="quiet" onClick={clearPairRules}>
                  Clear pair rules
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="result-head">
              <span className="arrangement-count">
                Arrangement {index + 1} of {arrangements.length}
              </span>
              {arrangements.length > 1 && (
                <div className="pager">
                  <button
                    type="button"
                    aria-label="Previous arrangement"
                    onClick={() =>
                      setIndex((index - 1 + arrangements.length) % arrangements.length)
                    }
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    aria-label="Next arrangement"
                    onClick={() => setIndex((index + 1) % arrangements.length)}
                  >
                    ›
                  </button>
                </div>
              )}
            </div>

            <ResultStatus
              view={description}
              spread={shown.spread}
              withinTolerance={shown.withinTolerance}
              totalElo={shown.teams.reduce((sum, team) => sum + team.sum, 0)}
              onWiden={() => onTolerance(Math.ceil(shown.spread))}
            />

            <div className="teams" key={`${signature}-${index}`}>
              {shown.teams.map((team, position) => (
                <TeamColumn
                  key={position}
                  team={team}
                  index={position}
                  max={max}
                  odds={odds[position] ?? 0}
                  tags={tags}
                  reference={reference}
                />
              ))}
            </div>
            <p className="caption odds-caption">
              Win odds are elo-only pre-match estimates; roles and damage can
              change the outcome.{' '}
              {uneven
                ? `A team with more players than an even share counts ${Math.round(
                    TEAM_SIZE_BONUS * 100,
                  )}% higher per extra player, so an extra body outweighs an equal elo total.`
                : ''}
            </p>
            {result.roleAllowance > 0 && (
              <p className="caption role-first-caption">
                Role-first ranking: splits up to {result.roleAllowance} elo looser
                than the tightest stay eligible, then the fullest role coverage
                wins.
              </p>
            )}

            {description.coverage && (
              <p className="caption">{description.coverage}</p>
            )}
            {hasRoles &&
              (() => {
                const { missing } = roleCoverage(
                  shown.teams,
                  tags.map((tag) => tag.id),
                )
                if (missing.length === 0)
                  return (
                    <p className="caption role-gaps good">
                      Every shared role is on every team.
                    </p>
                  )
                const shownGaps = missing.slice(0, 3).map(
                  (gap) => `Team ${gap.teamIndex + 1} has no ${tagLabel(tags, gap.role)}`,
                )
                return (
                  <p className="caption role-gaps">
                    Role gaps: {shownGaps.join(' · ')}
                    {missing.length > 3 ? ` · +${missing.length - 3} more` : ''}
                  </p>
                )
              })()}

            <div className="result-actions">
              {/* A stale arrangement no longer matches the roster: saving it
                  would record a player both on a team and on the bench. */}
              <button
                type="button"
                className="primary"
                disabled={stale || solving}
                title={
                  stale
                    ? 'The roster changed — generate again before saving.'
                    : undefined
                }
                onClick={() =>
                  void onSaveRound({
                    version: 2,
                    teamCount,
                    tolerance,
                    spread: shown.spread,
                    teams: shown.teams.map((team) => ({
                      sum: team.sum,
                      players: team.players.map((player) => ({
                        id: player.id,
                        name: player.name,
                        elo: player.elo,
                        tags: player.tags,
                      })),
                    })),
                    benchedIds: players
                      .filter((player) => benched.has(player.id))
                      .map((player) => player.id),
                  })
                }
              >
                Save round
              </button>
              {saved && <span className="saved">{saved}</span>}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
