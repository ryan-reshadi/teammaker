import { useEffect, useMemo, useRef, useState } from 'react'
import type { MatchInput } from '../../shared/elo'
import {
  RIVALS_ACCEPTED_TYPES,
  RIVALS_MAX_BYTES,
  type RosterMatchStatus,
  type RivalsScan,
} from '../../shared/rivals'
import type { Player } from '../../shared/types'
import { UncertainWrite, WriteConflict } from '../groupWrites'
import {
  buildImportInput,
  choosePlayer,
  draftFromScan,
  draftStatuses,
  markRandom,
  moveRow,
  removeRow,
  rowCandidates,
  setDamage,
  setLabel,
  setUsername,
  setWinner,
  swapTeams,
  type ImportDraft,
} from '../rivalsImport'
import { Select } from './Select'

type Props = {
  players: Player[]
  revision?: number
  disabled?: boolean
  onActivity?: (state: 'idle' | 'draft' | 'busy') => void
  onScan: (
    file: File,
    onProgress?: (message: string) => void,
    signal?: AbortSignal,
  ) => Promise<RivalsScan>
  onSave: (input: MatchInput, revision?: number) => Promise<void>
  onRefresh: () => Promise<void>
  /** How long a scan may run before it is stopped. Tests pass a short budget. */
  scanTimeoutMs?: number
}

type Stage = 'idle' | 'scanning' | 'review' | 'saving' | 'conflict' | 'uncertain'

const STATUS_LABEL: Record<RosterMatchStatus, string> = {
  matched: 'Matched',
  suggested: 'Suggested match',
  unmatched: 'Unmatched',
  manual: 'Manually assigned',
  review: 'Needs review',
}

const STATUS_TONE: Record<RosterMatchStatus, string> = {
  matched: 'good',
  suggested: 'warn',
  unmatched: '',
  manual: 'good',
  review: 'warn',
}

const percent = (value: number) => `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`

/**
 * A cold import downloads ~28 MB of engine and models before it reads anything,
 * which is minutes on a slow connection — so the ceiling is deliberately far
 * above any honest scan. It is the backstop that stops a wedged engine from
 * parking the panel on "Reading the scoreboard…" with no way out; the Cancel
 * button is the fast path for someone who is merely impatient.
 */
const SCAN_TIMEOUT_MS = 300_000

/**
 * Upload → OCR → review → the existing match form. Nothing here records a
 * match itself: a confirmed review becomes a plain `MatchInput` and goes
 * through the same authenticated route the manual form uses.
 */
export function RivalsImport({
  players,
  revision,
  disabled = false,
  onActivity,
  onScan,
  onSave,
  onRefresh,
  scanTimeoutMs = SCAN_TIMEOUT_MS,
}: Props) {
  const [stage, setStage] = useState<Stage>('idle')
  const [checking, setChecking] = useState(false)
  const [uncertain, setUncertain] = useState<{ input: MatchInput; revision?: number } | null>(null)
  const [draft, setDraft] = useState<ImportDraft | null>(null)
  const [preview, setPreview] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [progress, setProgress] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const busy = useRef(false)
  const previewRef = useRef('')
  const scanRef = useRef<AbortController | null>(null)

  useEffect(() => {
    onActivity?.(checking || stage === 'saving' ? 'busy' : stage === 'idle' ? 'idle' : 'draft')
  }, [checking, stage, onActivity])
  useEffect(() => () => onActivity?.('idle'), [onActivity])

  useEffect(
    () => () => {
      scanRef.current?.abort()
      if (previewRef.current) URL.revokeObjectURL(previewRef.current)
    },
    [],
  )

  /**
   * Ctrl+V, while the panel is waiting for a screenshot.
   *
   * A capture is usually already on the clipboard — Print Screen and every
   * snipping tool put it there — so choosing it through the file picker again is
   * the slow path. The listener sits on the document because nothing in this
   * stage is focused and the drop zone cannot hold focus; it is attached only in
   * the idle stage, so a paste cannot replace a scan in progress or a review the
   * user is working through.
   */
  useEffect(() => {
    if (stage !== 'idle') return
    const onPaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items
      if (!items) return
      for (let index = 0; index < items.length; index += 1) {
        const item = items[index]
        if (!item || item.kind !== 'file' || !item.type.startsWith('image/')) continue
        const file = item.getAsFile()
        if (!file) continue
        event.preventDefault()
        acceptFile(file)
        return
      }
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [stage])

  const statuses = useMemo(
    () => (draft ? draftStatuses(draft, players) : {}),
    [draft, players],
  )
  const outcome = useMemo(() => {
    if (!draft) return null
    // A live update must never silently turn a credited player into a random.
    const roster = new Set(players.map((player) => player.id))
    const removed = draft.rows.filter((row) =>
      row.choice?.kind === 'roster' && !roster.has(row.choice.playerId),
    )
    if (removed.length) return {
      ok: false as const,
      errors: removed.map((row) =>
        `The roster player for ${row.username || 'this row'} left. Choose another player or mark the row random.`),
    }
    return buildImportInput(draft, players)
  }, [draft, players])

  const clearPreview = () => {
    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current)
      previewRef.current = ''
    }
    setPreview('')
  }

  const reset = () => {
    clearPreview()
    setDraft(null)
    setUncertain(null)
    setStage('idle')
    setError('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const runScan = async (file: File) => {
    clearPreview()
    const url = URL.createObjectURL(file)
    previewRef.current = url
    setPreview(url)
    setStage('scanning')
    setProgress('Preparing the screenshot…')
    setError('')
    setNotice('')

    // A scan cannot be interrupted mid-inference, so it stops between passes:
    // the scanner checks this signal before each OCR call. The timer is the
    // backstop that keeps a wedged import from parking the panel forever.
    const controller = new AbortController()
    scanRef.current = controller
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      controller.abort()
    }, scanTimeoutMs)

    try {
      const scan = await onScan(file, setProgress, controller.signal)
      // Cancelled after the last pass: `cancelScan` already reset the panel.
      if (controller.signal.aborted) return
      setDraft(draftFromScan(scan, players))
      setStage('review')
      setProgress('')
    } catch (problem) {
      if (controller.signal.aborted) {
        if (timedOut) {
          const seconds = Math.max(1, Math.round(scanTimeoutMs / 1000))
          setProgress('')
          clearPreview()
          setDraft(null)
          setStage('idle')
          setError(
            `The scan took longer than ${seconds} ${
              seconds === 1 ? 'second' : 'seconds'
            } and was stopped. Nothing was saved — try again, or log the match by hand.`,
          )
          if (inputRef.current) inputRef.current.value = ''
        }
        return
      }
      setProgress('')
      clearPreview()
      setDraft(null)
      setStage('idle')
      setError(
        problem instanceof Error
          ? problem.message
          : 'That screenshot could not be read.',
      )
      if (inputRef.current) inputRef.current.value = ''
    } finally {
      clearTimeout(timer)
      if (scanRef.current === controller) scanRef.current = null
    }
  }

  /**
   * Stops the scan and returns to the upload screen. The engine keeps whatever
   * pass it is in until that pass returns; its result is then discarded by the
   * aborted branch in `runScan`.
   */
  const cancelScan = () => {
    const controller = scanRef.current
    if (!controller) return
    scanRef.current = null
    controller.abort()
    setProgress('')
    clearPreview()
    setDraft(null)
    setStage('idle')
    setError('Scan cancelled. Nothing was saved.')
    if (inputRef.current) inputRef.current.value = ''
  }

  /**
   * One gate for every way a screenshot arrives: the file picker and the
   * clipboard are validated against the same type and size rules, so a pasted
   * image cannot skip a check an uploaded one has to pass.
   */
  const acceptFile = (file: File) => {
    const limit = RIVALS_MAX_BYTES
    const types: readonly string[] = RIVALS_ACCEPTED_TYPES
    const looksImage =
      types.includes(file.type) || /\.(png|jpe?g|webp)$/i.test(file.name)
    if (!looksImage) {
      setError('Choose a PNG, JPEG or WebP screenshot.')
      return
    }
    if (file.size > limit) {
      setError(`That screenshot is larger than ${Math.round(limit / 1024 / 1024)} MB.`)
      return
    }
    void runScan(file)
  }

  const chooseFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) acceptFile(file)
  }

  const update = (next: ImportDraft) => setDraft(next)

  const submit = async () => {
    if (!draft || disabled || stage === 'conflict' || busy.current) return
    // The roster can change while a response is in flight. A retry must use
    // the exact submitted names and IDs, not a new mapping of the screenshot.
    const attempt = uncertain ?? (outcome?.ok ? { input: outcome.input, revision } : null)
    if (!attempt) return
    busy.current = true
    setStage('saving')
    setError('')
    setNotice('')
    try {
      await onSave(attempt.input, attempt.revision)
      reset()
      setNotice('Match logged — check the log below before trusting the ratings.')
    } catch (problem) {
      if (problem instanceof UncertainWrite) {
        setUncertain(attempt)
        setStage('uncertain')
        setError('The save could not be confirmed. Check the log first. If the result is missing, retry the same entry.')
      } else if (problem instanceof WriteConflict) {
        setUncertain(null)
        setStage('conflict')
        setError('The group changed. Refresh and check your player assignments before saving.')
      } else {
        setStage(uncertain ? 'uncertain' : 'review')
        setError(problem instanceof Error ? problem.message : 'That match could not be saved.')
      }
    } finally {
      busy.current = false
    }
  }

  const checkLog = async () => {
    if (busy.current || disabled) return
    busy.current = true
    setChecking(true)
    try {
      await onRefresh()
      if (uncertain) {
        setError('Log refreshed. Retry only if this match is missing.')
      } else {
        setStage('review')
        setError('')
        setNotice('Group refreshed. Check the roster matches and damage before saving.')
      }
    } catch (problem) {
      setError(
        problem instanceof Error
          ? problem.message
          : 'The match log could not be refreshed.',
      )
    } finally {
      busy.current = false
      setChecking(false)
    }
  }

  if (stage === 'idle' || stage === 'scanning')
    return (
      <div className="match-form rivals-import">
        <div className="rivals-upload">
          <label className="rivals-drop" htmlFor="rivals-file">
            <span className="rivals-drop-title">
              Import from RIVALS Screenshot
            </span>
            <span className="rivals-drop-hint">
              Upload a screenshot of the in-game Tab scoreboard, or press Ctrl+V
              to paste one from the clipboard. Teams are read from the row
              colours (gold and purple), damage from the DMG column and the
              winner from the two team scores.
            </span>
            <input
              id="rivals-file"
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={stage === 'scanning'}
              onChange={chooseFile}
            />
          </label>
          <p className="hint">
            PNG, JPEG or WebP up to 8 MB. The screenshot is read on this device
            and is never uploaded or stored.
          </p>
        </div>
        {stage === 'scanning' && (
          <div className="rivals-scanning">
            {preview && (
              <img className="rivals-preview" src={preview} alt="Uploaded scoreboard" />
            )}
            <p className="rivals-progress" role="status">
              {progress || 'Reading the scoreboard…'}
            </p>
            <button type="button" className="quiet" onClick={cancelScan}>
              Cancel scan
            </button>
          </div>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        {notice && <p className="notice">{notice}</p>}
      </div>
    )

  if (!draft) return null

  const colors = draft.colors
  const teamName = (slot: number) =>
    `Team ${slot + 1} · ${colors[slot] === 'gold' ? 'Gold' : 'Purple'}`

  return (
    <div className="match-form rivals-import">
      <fieldset className="match-fields" aria-label="Screenshot details"
        disabled={stage === 'saving' || checking || Boolean(uncertain)}>
      <div className="rivals-summary">
        {preview && (
          <img className="rivals-preview" src={preview} alt="RIVALS scoreboard screenshot" />
        )}
        <div className="rivals-summary-body">
          <p className="rivals-score">
            <span className="rivals-score-team">{teamName(0)}</span>
            <strong>{draft.scores[0] ?? '?'}</strong>
            <span className="rivals-score-dash">—</span>
            <strong>{draft.scores[1] ?? '?'}</strong>
            <span className="rivals-score-team">{teamName(1)}</span>
          </p>
          <p className="hint">
            Tier scores and the winner are read from the top of the scoreboard.
            A tie or an unreadable score needs a manual winner.
          </p>
          <div className="rivals-summary-actions">
            <input
              className="input"
              value={draft.label}
              maxLength={60}
              aria-label="Match label"
              onChange={(event) => update(setLabel(draft, event.target.value))}
            />
            <button
              type="button"
              className="quiet"
              onClick={() => update(swapTeams(draft))}
            >
              Swap teams
            </button>
          </div>
        </div>
      </div>

      <div className="match-teams">
        {[0, 1].map((slot) => (
          <div className="match-team" key={slot}>
            <div className="match-team-head">
              <div className="match-team-actions">
                <span className="match-team-name">{teamName(slot)}</span>
                <span className="chip">{draft.scores[slot] ?? '?'}</span>
              </div>
              <label className="winner-choice">
                <input
                  type="radio"
                  name="rivals-winner"
                  checked={draft.winner === slot}
                  onChange={() => update(setWinner(draft, slot))}
                />
                Winner
              </label>
            </div>
            <ul className="match-player-list">
              {draft.rows
                .filter((row) => row.teamSlot === slot)
                .map((row) => {
                  const status = statuses[row.key] ?? 'unmatched'
                  const candidates = rowCandidates(row, players).candidates
                  const suggested = new Map(candidates.map((entry) => [entry.id, entry.score]))
                  return (
                    <li className="match-player rivals-row" key={row.key}>
                      <div className="rivals-row-fields">
                        <input
                          className="input"
                          value={row.username}
                          maxLength={64}
                          placeholder="Username"
                          aria-label="Detected username"
                          onChange={(event) =>
                            update(setUsername(draft, row.key, event.target.value))
                          }
                        />
                        <Select
                          className="input"
                          label={`Roster player for ${row.username || 'this row'}`}
                          value={
                            row.choice?.kind === 'roster' ? row.choice.playerId : ''
                          }
                          onChange={(event) =>
                            update(choosePlayer(draft, row.key, event.target.value))
                          }
                        >
                          <option value="">Not matched…</option>
                          {players.map((player) => {
                            const score = suggested.get(player.id)
                            const suffix =
                              score !== undefined && score < 1
                                ? ` · similar ${percent(score)}`
                                : ''
                            return (
                              <option key={player.id} value={player.id}>
                                {player.name}
                                {player.username ? ` (${player.username})` : ''}
                                {suffix}
                              </option>
                            )
                          })}
                        </Select>
                        <input
                          className="damage-input"
                          type="text"
                          inputMode="numeric"
                          placeholder="dmg"
                          aria-label={`Damage for ${row.username || 'this row'}`}
                          value={row.damage}
                          onChange={(event) =>
                            update(setDamage(draft, row.key, event.target.value))
                          }
                        />
                      </div>
                      <div className="rivals-row-meta">
                        <span className={`chip ${STATUS_TONE[status]}`.trim()}>
                          {STATUS_LABEL[status]}
                        </span>
                        <span className="rivals-confidence">
                          name {percent(row.usernameConfidence)} · dmg{' '}
                          {percent(row.damageConfidence)}
                        </span>
                        {row.issues.map((issue, index) => (
                          <span className="rivals-issue" key={index}>
                            {issue}
                          </span>
                        ))}
                        <div className="rivals-row-actions">
                          <button
                            type="button"
                            className="quiet"
                            onClick={() => update(markRandom(draft, row.key))}
                          >
                            {row.choice?.kind === 'random'
                              ? 'Untracked random'
                              : 'Mark random'}
                          </button>
                          <button
                            type="button"
                            className="quiet"
                            onClick={() =>
                              update(moveRow(draft, row.key, slot === 0 ? 1 : 0))
                            }
                          >
                            To team {slot === 0 ? 2 : 1}
                          </button>
                          <button
                            type="button"
                            className="icon-button"
                            aria-label={`Remove ${row.username || 'row'} from the match`}
                            onClick={() => update(removeRow(draft, row.key))}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </li>
                  )
                })}
            </ul>
          </div>
        ))}
      </div>
      </fieldset>
      {(stage === 'uncertain' || stage === 'conflict') && error && (
        <div className="rivals-uncertain" role="alert">
          <p className="error">{error}</p>
          <button type="button" className="quiet" disabled={disabled || checking} onClick={() => void checkLog()}>
            {checking ? 'Refreshing…' : uncertain ? 'Check the match log' : 'Refresh group'}
          </button>
        </div>
      )}

      {stage !== 'uncertain' && stage !== 'conflict' && error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {notice && <p className="notice">{notice}</p>}

      {!uncertain && outcome && !outcome.ok && (
        <ul className="rivals-errors" role="alert">
          {outcome.errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      )}

      <div className="match-actions">
        <button
          type="button"
          className="primary"
          disabled={disabled || checking || stage === 'saving' || stage === 'conflict' || (!uncertain && !outcome?.ok)}
          onClick={() => void submit()}
        >
          {stage === 'saving' ? 'Logging…' : uncertain ? 'Retry unchanged' : 'Log match'}
        </button>
        <button type="button" className="quiet" disabled={stage === 'saving' || checking} onClick={reset}>
          Reject screenshot
        </button>
        <span className="hint">
          {outcome?.ok && outcome.input.teams.flatMap((team) => team.players)
            .filter((player) => player.tracked).length === 1
            ? 'Only one roster player is matched. This match will be logged without changing Elo.'
            : 'Check each name and damage value before logging the match.'}
        </span>
      </div>
    </div>
  )
}
