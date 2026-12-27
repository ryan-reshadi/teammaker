import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { MAX_DAMAGE, MAX_EVENTS, type MatchInput, type RatingEventView } from '../../shared/elo'
import type { Player } from '../../shared/types'
import { UncertainWrite, WriteConflict } from '../groupWrites'
import {
  appendReviewed, indexBatchHistory, MAX_BATCH_BYTES, MAX_BATCH_MATCHES, parseMatchBatch, reviewMatchBatch,
  type BatchMatch, type PlannedMatch,
} from '../matchBatch'
import '../workbench.css'

type Props = {
  players: readonly Player[]
  events: readonly RatingEventView[]
  total: number
  revision?: number
  logBehind: boolean
  onCommit: (input: MatchInput, revision?: number) => Promise<void>
  onLoadOlder?: () => Promise<void>
  onRefresh: () => Promise<boolean>
  onClose: () => void
}

const sample = 'match,team,winner,player,damage\nGame 1,1,2,Alex,120\nGame 1,2,2,Sam,230'
const message = (error: unknown) => error instanceof Error ? error.message : 'Could not finish this action.'
const count = (n: number) => `${n} match${n === 1 ? '' : 'es'}`

/** Drafts and source data live only in this dialog. The parent owns every write. */
export function MatchWorkbench({ players, events, total, revision, logBehind, onCommit, onLoadOlder, onRefresh, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const selector = useRef<HTMLSelectElement>(null)
  const active = useRef(false)
  const stop = useRef(false)
  const [source, setSource] = useState('')
  const [matches, setMatches] = useState<BatchMatch[]>([])
  const [adjustments, setAdjustments] = useState(0)
  const [index, setIndex] = useState(0)
  const [undo, setUndo] = useState<{ index: number; row: BatchMatch }[]>([])
  const [saved, setSaved] = useState<Set<number>>(new Set())
  const [approved, setApproved] = useState<number>()
  const [pending, setPending] = useState<{ row: PlannedMatch; base: number } | null>(null)
  const [refreshNeeded, setRefreshNeeded] = useState(false)
  const [busy, setBusy] = useState<'' | 'reading' | 'saving' | 'refreshing'>('')
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useLayoutEffect(() => {
    const node = dialog.current!
    active.current = true
    node.showModal()
    return () => {
      active.current = false
      node.close()
    }
  }, [])
  const reviewing = matches.length > 0
  useLayoutEffect(() => { if (reviewing) selector.current?.focus() }, [reviewing])

  const history = useMemo(() => indexBatchHistory(events), [events])
  const reviews = useMemo(() => reviewing
    ? reviewMatchBatch(matches, players, history, saved) : [], [matches, players, history, saved, reviewing])
  const queue: PlannedMatch[] = []
  const blocked: number[] = []
  const statuses = matches.map((match, i) => {
    if (saved.has(i)) return 'Saved'
    if (match.skipped) return 'Skipped'
    const { input, warning } = reviews[i]!
    if (!input || (warning && warning.key !== match.approved)) {
      blocked.push(i)
      return input ? 'Compare' : 'Fix'
    }
    queue.push({ index: i, input })
    return 'Ready'
  })
  const row = matches[index]
  const review = reviews[index]
  const locked = !!busy || !!pending
  const withinLimit = queue.length + total <= MAX_EVENTS
  const canAppend = !!queue.length && !blocked.length && withinLimit && !locked && !refreshNeeded && !logBehind &&
    revision !== undefined && approved === revision

  const close = () => {
    if (busy) return
    if ((pending || (reviewing ? queue.length || blocked.length : source.trim())) &&
        !window.confirm(pending
          ? 'The last result may have saved. Leave this review and discard the remaining drafts?'
          : 'Discard unsaved drafts? Matches already written will stay in the log.')) return
    onClose()
  }

  const preview = () => {
    setError('')
    try {
      const parsed = parseMatchBatch(source, players)
      setMatches(parsed.matches)
      setAdjustments(parsed.adjustments)
      setIndex(0)
      setNotice('')
    } catch (problem) {
      setError(message(problem))
    }
  }

  const readFile = async (file: File) => {
    if (file.size > MAX_BATCH_BYTES) {
      setError('Choose a file no larger than 2 MB.')
      return
    }
    setBusy('reading')
    setError('')
    try {
      const text = await file.text()
      if (active.current) setSource(text)
    } catch {
      setError('Could not read this file. Try pasting its contents.')
    } finally {
      setBusy('')
    }
  }

  const update = (patch: Partial<BatchMatch>) => {
    if (!row || locked || saved.has(index)) return
    setApproved(undefined)
    setUndo((stack) => [...stack.slice(-24), { index, row }])
    setMatches(matches.map((match, i) => i === index ? { ...match, approved: undefined, ...patch } : match))
  }

  const undoChange = () => {
    const last = undo.at(-1)
    if (!last || locked) return
    setApproved(undefined)
    setIndex(last.index)
    setMatches(matches.map((match, i) => i === last.index ? last.row : match))
    setUndo(undo.slice(0, -1))
  }

  const editSeat = (team: number, slot: number, patch: { target?: string | null; damage?: string }) =>
    update({ teams: row!.teams.map((seats, i) => i !== team ? seats :
      seats.map((seat, j) => j === slot ? { ...seat, ...patch } : seat)) })

  const refresh = async () => {
    setBusy('refreshing')
    setApproved(undefined)
    setError('')
    try {
      if (!await onRefresh()) throw new Error('Refresh failed. Your drafts are still here.')
      setRefreshNeeded(false)
      setNotice(pending ? 'Retry unchanged checks the original save and sends only that result if needed.' :
        'Group refreshed. Check the remaining player assignments and results.')
    } catch (problem) {
      setError(message(problem))
    } finally {
      setBusy('')
    }
  }

  const checkOlder = async () => {
    if (locked || !onLoadOlder) return
    setApproved(undefined)
    setBusy('reading')
    setError('')
    try {
      await onLoadOlder()
    } catch (problem) {
      if (problem instanceof WriteConflict) setRefreshNeeded(true)
      setError(message(problem))
    } finally {
      setBusy('')
    }
  }

  const commit = async () => {
    if (busy || refreshNeeded || (!pending && !canAppend)) return
    const plan = pending ? [pending.row] : queue
    const base = pending ? pending.base : revision
    if (base === undefined) return
    setBusy('saving')
    setApproved(undefined)
    setUndo([])
    setError('')
    setNotice('')
    stop.current = false
    const confirmed = new Set(saved)
    const failure = await appendReviewed(plan, base, onCommit, (i) => {
      if (!active.current) return
      confirmed.add(i)
      setSaved(new Set(confirmed))
    }, () => stop.current || !active.current)
    if (!active.current) return
    setBusy('')
    if (failure) {
      setIndex(failure.row.index)
      const uncertain = failure.error instanceof UncertainWrite
      setPending(uncertain ? { row: failure.row, base: failure.revision } : null)
      setRefreshNeeded(uncertain || failure.error instanceof WriteConflict)
      setError(`Stopped at entry ${failure.row.index + 1}. ${message(failure.error)}`)
      return
    }
    setPending(null)
    const next = matches.findIndex((match, i) => !confirmed.has(i) && !match.skipped)
    if (next >= 0) setIndex(next)
    setNotice(next >= 0 ? 'Paused. Review the remaining matches before continuing.' :
      'Finished. The confirmed matches are in the group log.')
  }

  return (
    <dialog ref={dialog} className="workbench" aria-labelledby="batch-title"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}>
      <header>
        <h2 id="batch-title">Match workbench</h2>
        <button type="button" className="quiet" disabled={!!busy} onClick={close}>Close</button>
      </header>
      <div className="batch-body">
        {!reviewing ? (
          <>
            <p>Bring in up to {MAX_BATCH_MATCHES} results in playing order. Preview stays on this device. Only confirmed match details go to the group.</p>
            <label>Choose a local file
              <input type="file" accept=".csv,.json,text/csv,application/json" disabled={!!busy}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void readFile(file)
                  event.target.value = ''
                }} />
            </label>
            <label>Paste JSON or CSV
              <textarea className="input" value={source} rows={7} disabled={!!busy}
                placeholder={sample} onChange={(event) => { setSource(event.target.value); setError('') }} />
            </label>
            <details>
              <summary>File formats and examples</summary>
              <p>Use one CSV row per player. Repeat the winning team on each row. Teams start at 1. Optional columns are label, playerId and tracked. Set tracked to false for a random.</p>
              <pre>{sample}</pre>
              <p>JSON accepts a match, an array of matches or an events list. The winner starts at 0. Rating adjustments are excluded. Each result is scored as a new match.</p>
              <pre>{JSON.stringify([{ label: 'Game 1', winner: 1, teams: ['Alex', 'Sam'].map((name, i) =>
                ({ players: [{ name, tracked: true, damage: i ? 230 : 120 }] })) }], null, 2)}</pre>
            </details>
          </>
        ) : row && review && (
          <>
            <div className="batch-counts" role="status">
              <span>{queue.length} ready</span><span>{blocked.length} to review</span>
              <span>{matches.filter((match) => match.skipped).length} skipped</span><span>{saved.size} saved</span>
            </div>
            {adjustments > 0 && <p className="batch-alert">Excluded {adjustments} rating adjustment{adjustments === 1 ? '' : 's'}. Only matches can be appended.</p>}
            {events.length < total && <div className="batch-alert">
              Duplicate checks cover {events.length} of {total} log entries. Older results may also match.
              {onLoadOlder && <button type="button" className="quiet" disabled={locked || refreshNeeded}
                onClick={() => void checkOlder()}>Check older results</button>}
            </div>}
            {queue.length > 0 && <details className="batch-order">
              <summary>Preview append order ({queue.length})</summary>
              <ol>{queue.map(({ index: i, input }) => (
                <li key={i}>
                  <button type="button" className="quiet" disabled={locked} onClick={() => {
                    setIndex(i)
                    selector.current?.focus()
                  }}>Entry {i + 1} · {input.label || 'Untitled'} · Team {input.winner + 1} won</button>
                  <span>{input.teams.map(team => team.players.map(p =>
                    (p.tracked ? p.name : p.name + ' (random)') + ' ' + p.damage).join(', ')).join(' vs ')}</span>
                </li>
              ))}</ol>
            </details>}
            <div className="batch-tools">
              <label>Review match
                <select className="input" ref={selector} disabled={locked} value={index}
                  onChange={(event) => setIndex(Number(event.target.value))}>
                  {matches.map((match, i) => <option key={i} value={i}>
                    {i + 1} · {statuses[i]} · {match.label || 'Untitled'}
                  </option>)}
                </select>
              </label>
              <button type="button" className="quiet" disabled={locked || matches.length < 2}
                onClick={() => setIndex((index + 1) % matches.length)}>Next match</button>
              <button type="button" className="quiet" disabled={locked || !undo.length}
                onClick={undoChange}>Undo change</button>
            </div>
            {blocked.length > 0 && !blocked.includes(index) && !locked &&
              <button type="button" className="quiet batch-jump" onClick={() => setIndex(blocked[0]!)}>
                Review flagged entry {blocked[0]! + 1}
              </button>}
            {!saved.has(index) && <label className="batch-check">
              <input type="checkbox" disabled={locked} checked={!!row.skipped}
                onChange={(event) => update({ skipped: event.target.checked })} /> Skip match
            </label>}
            <fieldset disabled={locked || row.skipped || saved.has(index)}>
              <legend>Entry {index + 1} of {matches.length} · {statuses[index]}</legend>
              <label>Match label
                <input className="input" maxLength={60} value={row.label}
                  onChange={(event) => update({ label: event.target.value })} />
              </label>
              <p className="batch-guide">Check the winning team, roster assignments and damage.</p>
              <div className="batch-teams">
                {row.teams.map((team, teamIndex) => <section key={teamIndex}>
                  <label className="batch-check">
                    <input type="radio" name="batch-winner" checked={teamIndex === row.winner}
                      onChange={() => update({ winner: teamIndex })} />
                    Team {teamIndex + 1} won
                  </label>
                  {team.map((seat, slot) => {
                    const name = `${seat.name}, team ${teamIndex + 1}, slot ${slot + 1}`
                    return <div className="batch-seat" key={slot}>
                      <span>{seat.name}</span><span className="batch-damage">Damage</span>
                      <select className="input" aria-label={`Roster player for ${name}`}
                        value={seat.target === null ? 'random' : seat.target ? 'id:' + seat.target : ''}
                        onChange={(event) => editSeat(teamIndex, slot, {
                          target: event.target.value === 'random' ? null : event.target.value.slice(3),
                        })}>
                        <option value="">Choose player…</option>
                        <option value="random">Untracked random</option>
                        {players.map((player) => <option key={player.id} value={'id:' + player.id}>
                          {player.name} · {player.username ? '@' + player.username : player.id.slice(-6)}
                        </option>)}
                      </select>
                      <input type="number" min="0" max={MAX_DAMAGE} step="1" inputMode="numeric"
                        className="input" aria-label={`Damage for ${name}`} value={seat.damage}
                        onChange={(event) => editSeat(teamIndex, slot, { damage: event.target.value })} />
                    </div>
                  })}
                </section>)}
              </div>
            </fieldset>
            {!saved.has(index) && review.issue && <p role="alert" className="batch-alert">{review.issue}</p>}
            {review.warning && <div className="batch-alert">
              <p>{review.warning.text} {pending
                ? 'This may be the result you just submitted.'
                : 'Skip this entry or keep it as another match. No result will be replaced.'}</p>
              {!pending && <label className="batch-check">
                <input type="checkbox" disabled={locked} checked={row.approved === review.warning.key}
                  onChange={(event) => update({ approved: event.target.checked ? review.warning?.key : undefined })} />
                Include as another match
              </label>}
            </div>}
            {!saved.size && !locked && <button type="button" className="quiet batch-jump"
              onClick={() => {
                if (undo.length && !window.confirm('Return to the source and discard draft edits?')) return
                setMatches([])
                setApproved(undefined)
                setUndo([])
                setError('')
                setNotice('')
              }}>Edit source</button>}
            {!withinLimit && <p role="alert" className="batch-alert">The log holds {MAX_EVENTS} entries. Select at most {Math.max(0, MAX_EVENTS - total)} to avoid compacting history.</p>}
          </>
        )}
      </div>
      <footer>
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert" className="batch-alert">{error}</p>}
        {approved !== undefined && approved !== revision &&
          <p role="alert" className="batch-alert">The group changed after review. Check the matches and confirm again.</p>}
        {logBehind && !busy &&
          <p role="alert" className="batch-alert">A save was confirmed. Refresh the log to check the remaining matches.</p>}
        {!reviewing ? (
          <button type="button" className="primary" disabled={!!busy || !source.trim()} onClick={preview}>
            {busy ? 'Reading…' : 'Preview matches'}
          </button>
        ) : busy === 'saving' ? (
          <button type="button" className="quiet" onClick={() => { stop.current = true; setNotice('Stopping after this match…') }}>
            Stop after current match
          </button>
        ) : revision === undefined ? (
          <p role="alert">This group has no revision yet. Batch saving needs a current server. You can still preview locally.</p>
        ) : refreshNeeded || logBehind ? (
          <button type="button" className="primary" disabled={!!busy} onClick={() => void refresh()}>
            {busy ? 'Refreshing…' : 'Refresh group'}
          </button>
        ) : pending ? (
          <button type="button" className="primary" onClick={() => void commit()}>Retry unchanged</button>
        ) : saved.size > 0 && !queue.length && !blocked.length ? (
          <button type="button" className="primary" onClick={close}>Done</button>
        ) : (
          <>
            <p>Append in file order using current ratings and K. Confirmed matches stay saved if a later entry fails.</p>
            <label className="batch-check">
              <input type="checkbox" disabled={!queue.length || !!blocked.length || !withinLimit}
                checked={approved === revision} onChange={(event) => setApproved(event.target.checked ? revision : undefined)} />
              I reviewed the matches and player assignments.
            </label>
            <button type="button" className="primary" disabled={!canAppend} onClick={() => void commit()}>
              Append {count(queue.length)}
            </button>
          </>
        )}
      </footer>
    </dialog>
  )
}
