import { useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import {
  MAX_DAMAGE,
  MAX_MATCH_PLAYERS,
  MAX_MATCH_TEAMS,
  MIN_K_FACTOR,
  MAX_K_FACTOR,
  type MatchCorrection,
  type MatchEventView,
  type MatchInput,
  type RatingEventView,
  type RatingPreview,
  type SquashInfo,
} from '../../shared/elo'
import type { RivalsScan } from '../../shared/rivals'
import type { Player } from '../../shared/types'
import { UncertainWrite, WriteConflict } from '../groupWrites'
import {
  rematchDraft,
  type RematchPlayer as DraftPlayer,
  type RematchTeam as DraftTeam,
} from '../rematch'
import { RivalsImport } from './RivalsImport'
import { MatchIntelligence } from './MatchIntelligence'
import { LogExplorer } from './LogExplorer'
import { RatingImpact, type Proposal } from './RatingImpact'
import { MatchWorkbench } from './MatchWorkbench'
import { Select } from './Select'

export type MatchEntry = { start: (teams: DraftTeam[]) => string | void }

type Props = {
  entryRef?: Ref<MatchEntry>
  players: Player[]
  events: RatingEventView[]
  /** Every event in the kept log, not only the loaded page. */
  total?: number
  revision?: number
  logBehind?: boolean
  onLoadOlder?: () => Promise<void>
  kFactor: number
  squashed: SquashInfo | null
  remote: boolean
  /** Viewers can read the log but cannot log, edit or re-rate anything. */
  canEdit: boolean
  onSave: (input: MatchInput, id?: string, revision?: number) => Promise<void>
  onPreview?: (id: string, change: MatchCorrection, revision: number) => Promise<RatingPreview>
  onDelete: (id: string, revision?: number) => Promise<void>
  onMove: (id: string, position: number, revision?: number) => Promise<void>
  onKFactor: (kFactor: number) => Promise<void>
  onRefresh: () => Promise<void>
  onReviewChanges?: () => Promise<boolean>
  onScan: (
    file: File,
    onProgress?: (message: string) => void,
    signal?: AbortSignal,
  ) => Promise<RivalsScan>
}

const emptyTeams = (): DraftTeam[] => [[], []]

/** Copies the outer array too, so adding or removing a team is a new value. */
const cloneTeams = (teams: DraftTeam[]): DraftTeam[] =>
  teams.map((team) => [...team])

const formatWhen = (timestamp: number) =>
  new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`)
/** One decimal place with a sign, so the two halves of a delta read as elo. */
const term = (value: number) =>
  `${value >= 0 ? '+' : '-'}${Math.abs(value).toFixed(1)}`

export function Matches({
  entryRef,
  players,
  events,
  total,
  revision,
  logBehind = false,
  onLoadOlder,
  kFactor,
  squashed,
  remote,
  canEdit,
  onSave,
  onPreview,
  onDelete,
  onMove,
  onKFactor,
  onRefresh,
  onReviewChanges,
  onScan,
}: Props) {
  const [label, setLabel] = useState('')
  const [teams, setTeams] = useState<DraftTeam[]>(emptyTeams)
  const [winner, setWinner] = useState<number | null>(null)
  const [editing, setEditing] = useState<{ id: string; revision?: number } | null>(null)
  // A retry must send the original snapshot, even if a live update has arrived.
  const [uncertain, setUncertain] = useState<{ input: MatchInput; revision?: number } | null>(null)
  const [conflict, setConflict] = useState(false)
  const [logNeedsReview, setLogNeedsReview] = useState(false)
  const [mode, setMode] = useState<'manual' | 'import'>('manual')
  const [manualSaving, setManualSaving] = useState(false)
  const [importState, setImportState] = useState<'idle' | 'draft' | 'busy'>('idle')
  const saving = manualSaving || (mode === 'import' && importState === 'busy')
  const [busy, setBusy] = useState(false)
  const [logError, setLogError] = useState('')
  const [insights, setInsights] = useState(false)
  const [exploring, setExploring] = useState(false)
  const [proposal, setProposal] = useState<Proposal | null>(null)
  const staleProposal = !!proposal && (proposal.conflict || proposal.base !== revision || logBehind)
  const logRef = useRef<HTMLUListElement>(null)
  const jumpToEvent = (id: string) => {
    // Wait for the dialog to restore focus to its launcher before navigating.
    window.requestAnimationFrame(() => {
      const row = Array.from(logRef.current?.children ?? [])
        .find(node => node.getAttribute('data-event-id') === id) as HTMLElement | undefined
      if (!row) {
        setLogError('The log changed. Reopen the explorer to find that entry.')
        return
      }
      const details = row.querySelector('details')
      if (details) details.open = true
      const target = row.querySelector('summary') ?? row
      target.focus({ preventScroll: true })
      target.scrollIntoView?.({ block: 'center' })
    })
  }
  const [workbench, setWorkbench] = useState(false)
  const [error, setError] = useState('')
  const [kDraft, setKDraft] = useState(String(kFactor))
  const formRef = useRef<HTMLFormElement>(null)

  useEffect(() => setKDraft(String(kFactor)), [kFactor])

  const used = useMemo(
    () => new Set(teams.flat().filter((player) => player.tracked).map((player) => player.id)),
    [teams],
  )
  const available = players.filter((player) => !used.has(player.id))
  const trackedCount = teams.flat().filter((player) => player.tracked).length
  const staleEdit = editing !== null && !uncertain && editing.revision !== revision
  const current = editing && events.find(
    (event): event is MatchEventView => event.kind === 'match' && event.id === editing?.id,
  )
  const saveBlocked = saving || busy || staleEdit || conflict || logNeedsReview ||
    (!uncertain && (players.length === 0 || (editing !== null && logBehind)))

  const reset = () => {
    setLabel('')
    setTeams(emptyTeams())
    setWinner(null)
    setEditing(null)
    setUncertain(null)
    setConflict(false)
    setError('')
  }

  const focusEntry = () => {
    const reduceMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView?.({
        behavior: reduceMotion ? 'auto' : 'smooth',
        block: 'start',
      })
      formRef.current
        ?.querySelector<HTMLInputElement>('.damage-input')
        ?.focus({ preventScroll: true })
    })
  }

  const canReplace = () =>
    !(editing || winner !== null || label || teams.some((team) => team.length) || importState === 'draft') ||
    window.confirm('Replace the current match entry? Unsaved details will be lost.')

  useImperativeHandle(entryRef, () => ({
    start(next) {
      if (busy || saving) return 'Wait for the current update to finish.'
      if (!canReplace()) return
      reset()
      setMode('manual')
      setTeams(next)
      focusEntry()
    },
  }))

  const startRematch = (event: MatchEventView) => {
    const result = rematchDraft(event, players)
    if ('error' in result) {
      setLogError(result.error)
      return
    }
    if (!canReplace()) return
    reset()
    setMode('manual')
    setLabel(result.draft.label)
    setTeams(result.draft.teams)
    setWinner(result.draft.winner)
    focusEntry()
  }

  const startEdit = (event: MatchEventView) => {
    if (!canReplace()) return
    reset()
    setMode('manual')
    setEditing({ id: event.id, revision })
    setLabel(event.label)
    setWinner(event.winner)
    setTeams(
      event.teams.map((team) =>
        team.players.map((player) => ({
          key: crypto.randomUUID(),
          id: player.id ?? crypto.randomUUID(),
          name: player.name,
          tracked: player.tracked,
          damage: String(player.damage),
        })),
      ),
    )
    focusEntry()
  }

  const addTracked = (team: number, id: string) => {
    const player = players.find((entry) => entry.id === id)
    if (!player) return
    setTeams((previous) => {
      const next = cloneTeams(previous)
      if (next[team]!.length >= MAX_MATCH_PLAYERS) return previous
      next[team]!.push({
        key: crypto.randomUUID(),
        id: player.id,
        name: player.name,
        tracked: true,
        damage: '',
      })
      return next
    })
  }

  const addRandom = (team: number) => {
    setTeams((previous) => {
      const next = cloneTeams(previous)
      if (next[team]!.length >= MAX_MATCH_PLAYERS) return previous
      const taken = next[team]!.filter((entry) => !entry.tracked).length + 1
      const key = crypto.randomUUID()
      next[team]!.push({
        key,
        id: key,
        name: `Random ${taken}`,
        tracked: false,
        damage: '',
      })
      return next
    })
  }

  const updateDamage = (team: number, key: string, damage: string) => {
    setTeams((previous) => {
      const next = cloneTeams(previous)
      next[team] = next[team]!.map((player) =>
        player.key === key ? { ...player, damage } : player,
      )
      return next
    })
  }

  const remove = (team: number, key: string) => {
    setTeams((previous) => {
      const next = cloneTeams(previous)
      next[team] = next[team]!.filter((player) => player.key !== key)
      return next
    })
  }

  const addTeam = () => {
    setTeams((previous) =>
      previous.length >= MAX_MATCH_TEAMS ? previous : [...previous, []],
    )
  }

  const removeTeam = (team: number) => {
    setTeams((previous) =>
      previous.length <= 2
        ? previous
        : previous.filter((_entry, index) => index !== team),
    )
    setWinner((previous) => {
      if (previous === null || previous === team) return null
      return previous > team ? previous - 1 : previous
    })
  }

  const submitDraft = async (input: MatchInput, base?: number) => {
    setManualSaving(true)
    setError('')
    try {
      await onSave(input, editing?.id, base)
      reset()
    } catch (problem) {
      if (problem instanceof UncertainWrite) {
        setUncertain({ input, revision: base })
      } else if (problem instanceof WriteConflict) {
        setUncertain(null)
        setConflict(true)
      } else {
        setError(problem instanceof Error ? problem.message : 'That match could not be saved.')
      }
    } finally {
      setManualSaving(false)
    }
  }

  const preview = async (request: Proposal) => {
    if (!onPreview) return
    setProposal(request)
    try {
      const result = await onPreview(request.id, request.change, request.base)
      // A cancelled or replaced request must never reopen the dialog.
      setProposal(current => current === request ? { ...request, result } : current)
    } catch (problem) {
      setProposal(current => current === request ? {
        ...request, conflict: problem instanceof WriteConflict,
        error: problem instanceof Error ? problem.message : 'Could not preview this change.',
      } : current)
    }
  }

  const save = async (submit: React.FormEvent, inspect = false) => {
    submit.preventDefault()
    if (!remote || !canEdit || saveBlocked) return
    if (uncertain) return submitDraft(uncertain.input, uncertain.revision)
    if (teams.some((team) => team.length === 0 || team.length > MAX_MATCH_PLAYERS)) {
      setError(`Each team needs 1 to ${MAX_MATCH_PLAYERS} players.`)
      return
    }
    if (trackedCount === 0) {
      setError('Add at least one player from your roster.')
      return
    }
    if (winner === null) {
      setError('Choose the winning team before logging this match.')
      formRef.current?.querySelector<HTMLInputElement>('input[name="winner"]')?.focus()
      return
    }
    const damages = teams.map((team) =>
      team.map((player) => player.damage.trim()),
    )
    if (damages.some((team) => team.some((damage) => damage === '' || !/^\d+$/.test(damage)))) {
      setError('Enter whole-number damage for every player.')
      return
    }
    const numbers = damages.map((team) => team.map(Number))
    if (numbers.some((team) => team.some((damage) => damage < 0 || damage > MAX_DAMAGE))) {
      setError(`Damage is 0 to ${MAX_DAMAGE.toLocaleString()}.`)
      return
    }
    if (numbers.flat().reduce((sum, damage) => sum + damage, 0) === 0) {
      setError('A match needs some damage on the board.')
      return
    }
    const input: MatchInput = {
      label: label.trim().slice(0, 60),
      winner,
      teams: teams.map((team, teamIndex) => ({
        players: team.map((player, slot) => ({
          id: player.id,
          name: player.name,
          damage: numbers[teamIndex]![slot]!,
          tracked: player.tracked,
        })),
      })),
    }
    if (inspect && editing && editing.revision !== undefined) {
      setError('')
      return preview({ id: editing.id, base: editing.revision, change: { input },
        action: 'Save changes', label: input.label, placement: current?.placement })
    }
    await submitDraft(input, editing ? editing.revision : revision)
  }

  const run = async (action: () => Promise<void>) => {
    if (saving || busy) return
    setBusy(true)
    setLogError('')
    try {
      await action()
    } catch (problem) {
      if (problem instanceof WriteConflict || problem instanceof UncertainWrite)
        setLogNeedsReview(true)
      setLogError(
        problem instanceof Error ? problem.message : 'The log could not be updated.',
      )
    } finally {
      setBusy(false)
    }
  }

  const changeRow = (event: MatchEventView, action: 'Move earlier' | 'Move later' | 'Delete match',
    position?: number) => {
    if (onPreview && revision !== undefined) {
      void preview({ id: event.id, label: event.label, base: revision, action,
        change: position === undefined ? { remove: true } : { position } })
    } else if (position !== undefined) {
      void run(() => onMove(event.id, position))
    } else if (window.confirm('Delete this match and recalculate all later ratings?')) {
      void run(() => onDelete(event.id))
    }
  }

  const applyPreview = () => {
    if (!proposal?.result || staleProposal || !canEdit || saving || busy) return
    const { id, change, base } = proposal
    setProposal(null)
    if ('input' in change) void submitDraft(change.input, base)
    else if ('remove' in change) void run(() => onDelete(id, base))
    else void run(() => onMove(id, change.position, base))
  }

  const reviewChanges = async () => {
    if (onReviewChanges) {
      if (!(await onReviewChanges()))
        throw new Error('Could not refresh this group. Your entry is still here.')
    } else {
      await onRefresh()
    }
    setLogNeedsReview(false)
    setConflict(false)
  }

  const applyK = async () => {
    const value = Number(kDraft)
    if (!Number.isInteger(value) || value < MIN_K_FACTOR || value > MAX_K_FACTOR) {
      setError(`K is a whole number from ${MIN_K_FACTOR} to ${MAX_K_FACTOR}.`)
      return
    }
    setError('')
    await run(() => onKFactor(value))
  }

  const ordered = [...events].sort(
    (a, b) => a.position - b.position || a.createdAt - b.createdAt,
  )
  const shown = ordered.reverse()
  // The API takes a zero-based index into the full kept log, including
  // adjustments. Stored positions can have gaps after deletes and squashes.
  const logLength = Math.max(total ?? 0, events.length)

  return (
    <section className="panel matches" aria-labelledby="matches-title">
      <div className="panel-head">
        <div>
          <h2 id="matches-title">Matches</h2>
          <p className="sub">
            {events.length
              ? `${total ?? events.length} logged · elo tunes from damage and the result`
              : 'Log damage after a match; elo follows.'}
          </p>
        </div>
        {remote && canEdit && (
          <div className="k-control">
            <label htmlFor="k-factor" title="Past ratings stay frozen">
              K for new matches
            </label>
            <input
              id="k-factor"
              className="k-input"
              type="number"
              min={MIN_K_FACTOR}
              max={MAX_K_FACTOR}
              step={1}
              disabled={saving || busy || logNeedsReview}
              value={kDraft}
              onChange={(event) => setKDraft(event.target.value)}
            />
            <button type="button" className="quiet" disabled={saving || busy || logNeedsReview} onClick={() => void applyK()}>
              Apply
            </button>
          </div>
        )}
      </div>

      {remote && (
        <div className="match-tools" role="group" aria-label="Match tools">
          <button type="button" className="tool-button" aria-haspopup="dialog"
            onClick={() => setExploring(true)}>Search log</button>
          <button type="button" className="tool-button" aria-haspopup="dialog"
            onClick={() => setInsights(true)}>Match intelligence</button>
          {canEdit && <button type="button" className="tool-button" aria-haspopup="dialog"
            disabled={saving || busy || logNeedsReview || logBehind || !!uncertain || conflict}
            onClick={() => setWorkbench(true)}>Import matches</button>}
        </div>
      )}
      {remote && insights && <MatchIntelligence events={events} players={players} total={logLength}
        onLoadMore={onLoadOlder} onClose={() => setInsights(false)} />}
      {remote && exploring && <LogExplorer players={players} events={events} total={logLength}
        canExport={canEdit} onLoadOlder={onLoadOlder} onJump={jumpToEvent} onClose={() => setExploring(false)} />}
      {remote && canEdit && proposal && <RatingImpact proposal={proposal} stale={staleProposal}
        onClose={() => setProposal(null)} onApply={applyPreview}
        onRefresh={() => { setProposal(null); void run(reviewChanges) }}
        onRetry={() => void preview({ ...proposal, error: undefined })} />}
      {remote && canEdit && workbench && <MatchWorkbench
        players={players} events={events} total={logLength} revision={revision} logBehind={logBehind}
        onCommit={(input, base) => onSave(input, undefined, base)}
        onLoadOlder={onLoadOlder}
        onRefresh={onReviewChanges ?? (async () => { await onRefresh(); return true })}
        onClose={() => setWorkbench(false)} />}

      {!remote ? (
        <p className="empty-state">
          Sign in to log matches, tune elo and keep a rating history. Ratings on
          this device still work.
        </p>
      ) : !canEdit ? (
        <p className="empty-state view-only">
          You have view-only access to this group. Mark who is unavailable and
          generate teams as much as you like — the log updates here as editors
          record matches.
        </p>
      ) : (
        <>
          <div className="match-mode" role="tablist" aria-label="Match entry">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'manual'}
              className={`chip${mode === 'manual' ? ' good' : ''}`}
              disabled={saving || busy}
              onClick={() => {
                if (mode === 'import' && importState === 'draft' &&
                    !window.confirm('Discard the screenshot review and return to manual entry?')) return
                setMode('manual')
              }}
            >
              Log manually
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'import'}
              className={`chip${mode === 'import' ? ' good' : ''}`}
              disabled={saving || busy || Boolean(uncertain) || conflict}
              onClick={() => setMode('import')}
            >
              Import from RIVALS Screenshot
            </button>
          </div>
          {mode === 'import' ? (
            <RivalsImport
              players={players}
              onScan={onScan}
              revision={revision}
              disabled={busy || logNeedsReview}
              onActivity={setImportState}
              onSave={(input, base) => onSave(input, undefined, base)}
              onRefresh={reviewChanges}
            />
          ) : (
          <form className="match-form" onSubmit={event => void save(event)} ref={formRef}>
          <fieldset className="match-fields" aria-label="Match details" disabled={saving || Boolean(uncertain)}>
          <div className="match-form-head">
            <input
              className="input"
              value={label}
              maxLength={60}
              placeholder="Label (optional) — e.g. Tuesday scrim"
              aria-label="Match label"
              onChange={(event) => setLabel(event.target.value)}
            />
            {editing && (
              <span className="chip warn">Editing a logged match</span>
            )}
          </div>

          <p className="hint">{current?.placement
            ? 'The original finishing order and team count are fixed. Check players and damage before previewing.'
            : 'Select the winning team and enter damage for every player. Use 0 for no damage.'}</p>

          <div className="match-teams">
            {teams.map((team, teamIndex) => (
              <div className="match-team" key={teamIndex}>
                <div className="match-team-head">
                  <div className="match-team-actions">
                    <span className="match-team-name">Team {teamIndex + 1}</span>
                    {!current?.placement && teams.length > 2 && (
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove team ${teamIndex + 1}`}
                        onClick={() => removeTeam(teamIndex)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                  {current?.placement ? (
                    <span>{current.places ? 'Place ' + current.places[teamIndex] : 'Placement unavailable'}</span>
                  ) : <label className="winner-choice">
                    <input
                      type="radio"
                      name="winner"
                      aria-label={`Team ${teamIndex + 1} won`}
                      checked={winner === teamIndex}
                      onChange={() => setWinner(teamIndex)}
                    />
                    {winner === teamIndex ? 'Won' : 'Winner'}
                  </label>}
                </div>
                <ul className="match-player-list">
                  {team.map((player) => (
                    <li className="match-player" key={player.key}>
                      <span className="match-player-name">
                        {player.name}
                        {!player.tracked && <span className="rand-tag">random</span>}
                      </span>
                      <input
                        className="damage-input"
                        type="number"
                        min={0}
                        max={MAX_DAMAGE}
                        step={1}
                        inputMode="numeric"
                        placeholder="dmg"
                        aria-label={`Damage for ${player.name}`}
                        value={player.damage}
                        onChange={(event) =>
                          updateDamage(teamIndex, player.key, event.target.value)
                        }
                      />
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove ${player.name} from this match`}
                        onClick={() => remove(teamIndex, player.key)}
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <div className="match-add">
                  <Select
                    className="input"
                    value=""
                    label={`Add a player to team ${teamIndex + 1}`}
                    onChange={(event) => addTracked(teamIndex, event.target.value)}
                  >
                    <option value="">Add from roster…</option>
                    {available.map((player) => (
                      <option key={player.id} value={player.id}>
                        {player.name} · {player.elo}
                      </option>
                    ))}
                  </Select>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => addRandom(teamIndex)}
                  >
                    + Random
                  </button>
                </div>
              </div>
            ))}
          </div>

          {!current?.placement && <div className="match-teams-foot">
            <button
              type="button"
              className="quiet"
              disabled={teams.length >= MAX_MATCH_TEAMS || saving}
              onClick={addTeam}
            >
              + Team
            </button>
          </div>}
          </fieldset>

          {conflict || uncertain ? (
            <div className="warning match-review" role="alert">
              <p>{uncertain
                ? 'The save could not be confirmed. Check the log first. If the result is missing, retry the same entry.'
                : 'The group changed before this match could be saved. Refresh to review the latest results. Your entry is still here.'}</p>
              <button type="button" className="quiet" disabled={saving || busy}
                onClick={() => void run(reviewChanges)}>
                {uncertain ? 'Check the match log' : 'Refresh group'}
              </button>
            </div>
          ) : staleEdit && editing && (
            <div className="warning match-review" role="alert">
              {current ? (
                <>
                  <div>
                    <strong>The group changed. Compare your draft with the saved match.</strong>
                    <p>{current.label || 'Untitled match'} · {current.placement
                      ? 'Placement' : 'Team ' + (current.winner + 1) + ' won'}</p>
                    {current.teams.map((team, index) => (
                      <p key={index}>
                        Team {index + 1} · {team.players.map((player) =>
                          `${player.name} (${player.damage})`).join(', ')}
                      </p>
                    ))}
                  </div>
                  <button type="button" className="quiet" disabled={saving || busy || logBehind}
                    onClick={() => setEditing({ id: editing.id, revision })}>
                    Keep my draft for this version
                  </button>
                </>
              ) : (
                <p>{logLength > events.length && onLoadOlder
                  ? 'Load older matches to find the saved result and compare it with your draft.'
                  : 'This match is no longer in the log. Your draft is still here, but the original cannot be updated.'}</p>
              )}
            </div>
          )}

          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}

          <div className="match-actions">
            <button className="primary" disabled={saveBlocked}>
              {saving ? 'Saving…' : uncertain ? 'Retry unchanged' : editing ? 'Save changes' : 'Log match'}
            </button>
            {editing && !uncertain && onPreview && revision !== undefined && (
              <button type="button" className="quiet" aria-haspopup="dialog" disabled={saveBlocked}
                onClick={event => void save(event, true)}>Preview ratings</button>
            )}
            {(editing || trackedCount > 0) && (
              <button type="button" className="quiet" disabled={saving || busy} onClick={reset}>
                {editing ? 'Cancel' : 'Clear entry'}
              </button>
            )}
            <span className="hint">
              {!editing && trackedCount === 1
                ? 'This match will be logged without changing Elo. Rating changes need two roster players.'
                : 'Damage is compared per enemy faced. New matches exchange Elo between roster players.'}
            </span>
          </div>
        </form>
          )}
        </>
      )}

      {logBehind && (
        <div className="warning" role="alert">
          <p>Changes saved. The match log could not refresh. You can reload it without submitting again.</p>
          <button type="button" className="quiet" disabled={busy || saving}
            onClick={() => void run(onRefresh)}>Refresh match log</button>
        </div>
      )}
      {logError && <p role="alert" className="error">{logError}</p>}
      {logNeedsReview && (
        <button type="button" className="quiet" disabled={saving || busy}
          onClick={() => void run(reviewChanges)}>Refresh group</button>
      )}
      {events.length > 0 && (
        <ul className="match-log" ref={logRef}>
          {shown.map((event, offset) => {
            const index = logLength - 1 - offset
            if (event.kind === 'adjust') {
              return (
                <li className="match-row adjustment" key={event.id} data-event-id={event.id} tabIndex={-1}>
                  <div className="match-row-head">
                    <span className="match-when">{formatWhen(event.createdAt)}</span>
                    <span className="match-title">
                      Manual · {event.name || 'player'}
                    </span>
                    <span className="match-score">
                      {event.eloBefore} → {event.eloAfter}{' '}
                      <span className={event.delta >= 0 ? 'good' : 'bad'}>
                        {signed(event.delta)}
                      </span>
                    </span>
                    <span className="match-reason">{event.reason}</span>
                  </div>
                </li>
              )
            }
            const rematchable = event.teams.every((team) =>
              team.players.every(
                (player) =>
                  !player.tracked || players.some((entry) => entry.id === player.id),
              ),
            )
            return (
              <li className="match-row" key={event.id} data-event-id={event.id}>
                <details>
                  <summary>
                    <span className="match-when">{formatWhen(event.createdAt)}</span>
                    <span className="match-title">
                      {event.label || 'Match'}
                      <span className="match-sub">
                        {event.teams
                          .map((team) => team.players.map((player) => player.name).join(', '))
                          .join(' vs ')}
                      </span>
                    </span>
                    <span className="match-score">
                      {event.placement ? 'Placement' : 'Team ' + (event.winner + 1) + ' won'}
                    </span>
                    <span className="match-caret" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <div className="match-detail">
                    {event.teams.map((team, teamIndex) => (
                      <div className="match-detail-team" key={teamIndex}>
                        <span className="match-detail-name">
                          Team {teamIndex + 1}
                          {event.places ? ' · Place ' + event.places[teamIndex]
                            : !event.placement && teamIndex === event.winner ? ' · won' : ''}
                        </span>
                        <ul>
                          {team.players.map((player, slot) => (
                            <li key={`${teamIndex}:${slot}`}>
                              <span>
                                {player.name}
                                {!player.tracked && (
                                  <span className="rand-tag">random</span>
                                )}
                              </span>
                              <span className="match-detail-dmg">{player.damage}</span>
                              <span className="match-detail-elo">
                                {player.tracked
                                  ? `${player.eloBefore} → ${player.eloAfter}`
                                  : `~${player.elo}`}
                              </span>
                              <span className={player.delta >= 0 ? 'good' : 'bad'}>
                                {player.tracked ? signed(player.delta) : '—'}
                              </span>
                              {player.breakdown?.unrated ? (
                                <span className="match-detail-breakdown">
                                  Unrated · only one roster player
                                </span>
                              ) : player.breakdown && (
                                <span
                                  className="match-detail-breakdown"
                                  title={player.breakdown.balance === undefined
                                    ? `K ${player.breakdown.k}. Result and performance are shown in Elo points.`
                                    : `K ${player.breakdown.k}. Balance accounts for rounding and rating limits so gains equal losses.`}
                                >
                                  expected win share{' '}
                                  {Math.round(player.breakdown.winShare * 100)}% · result{' '}
                                  {term(player.breakdown.result * player.breakdown.k)} ·
                                  performance{' '}
                                  {term(player.breakdown.performance * player.breakdown.k)}
                                  {player.breakdown.balance !== undefined &&
                                    ` · balance ${signed(player.breakdown.balance)}`}
                                </span>
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                    <div className="match-row-actions">
                      {canEdit && !logBehind && !logNeedsReview && (
                        <>
                      <button
                        type="button"
                        className="quiet"
                        disabled={saving || busy}
                        onClick={() => startEdit(event)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        disabled={!rematchable || saving || busy}
                        title={
                          rematchable
                            ? 'Set up the same line-ups for a new match'
                            : 'A player from this match is no longer on the roster'
                        }
                        onClick={() => startRematch(event)}
                      >
                        Rematch
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        disabled={index <= 0 || saving || busy}
                        aria-haspopup={onPreview && revision !== undefined ? 'dialog' : undefined}
                        onClick={() => changeRow(event, 'Move earlier', index - 1)}
                      >
                        Earlier
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        disabled={index >= logLength - 1 || saving || busy}
                        aria-haspopup={onPreview && revision !== undefined ? 'dialog' : undefined}
                        onClick={() => changeRow(event, 'Move later', index + 1)}
                      >
                        Later
                      </button>
                      <button
                        type="button"
                        className="quiet"
                        disabled={saving || busy}
                        aria-haspopup={onPreview && revision !== undefined ? 'dialog' : undefined}
                        onClick={() => changeRow(event, 'Delete match')}
                      >
                        Delete
                      </button>
                        </>
                      )}
                    </div>
                  </div>
                </details>
              </li>
            )
          })}
        </ul>
      )}

      {(total ?? 0) > events.length && onLoadOlder && (
        <button
          type="button"
          className="quiet load-older"
          disabled={saving || busy || logBehind || logNeedsReview}
          onClick={() => void run(onLoadOlder)}
        >
          Load older matches
        </button>
      )}

      {squashed && (
        <p className="match-note">
          {squashed.removed.toLocaleString()} older{' '}
          {squashed.removed === 1 ? 'entry was' : 'entries were'} squashed on{' '}
          {formatWhen(squashed.at)} to keep the log under its limit. Every rating
          still counts them.
        </p>
      )}
    </section>
  )
}
