import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { RatingEventView } from '../../shared/elo'
import type { Player } from '../../shared/types'
import {
  emptyFilters, filterLog, indexExplorer, planLogExport,
  type LogFilters, type LogRow,
} from '../logExplorer'
import { MAX_BATCH_BYTES, MAX_BATCH_MATCHES } from '../matchBatch'
import { Select } from './Select'
import '../logExplorer.css'

type Props = {
  players: readonly Player[]
  events: readonly RatingEventView[]
  total: number
  canExport: boolean
  onLoadOlder?: () => Promise<void>
  onJump: (id: string) => void
  onClose: () => void
}

const date = new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
const signed = (n: number) => n > 0 ? '+' + n : String(n)
const count = (n: number, one: string, many = one + 's') => n + ' ' + (n === 1 ? one : many)

function Result({ row, playerId, jump }: {
  row: LogRow
  playerId: string
  jump: () => void
}) {
  const { event, winner, placement, day } = row
  const team = row.members.get(playerId)
  const seat = event.kind === 'match' && team !== undefined
    ? event.teams[team]?.players.find((p) => p.id === playerId && p.tracked)
    : null
  const match = event.kind === 'match'
  return (
    <li className="log-hit">
      <div>
        <div className="log-hit-meta">
          <span>Position {event.position}</span>
          {day ? <time dateTime={day}>{date.format(event.createdAt)}</time> : 'Date unknown'}
          {match ? (
            <strong>
              {placement ? 'Placement' : winner === null ? 'Outcome unknown' :
                (seat ? (winner === team ? 'Win · ' : 'Loss · ') : '') + 'Team ' + (winner + 1) + ' won'}
              {seat && (seat.breakdown?.unrated ? ' · Unrated' :
                seat.eloBefore && seat.eloAfter ? ' · ' + signed(seat.delta) + ' Elo' : '')}
            </strong>
          ) : <strong>Adjustment · {event.eloBefore} → {event.eloAfter} ({signed(event.delta)})</strong>}
        </div>
        <h3>{match ? event.label || 'Untitled match' : event.name || 'Manual rating'}</h3>
        {match ? (
          <div className="log-sides">
            {event.teams.map((side, index) => (
              <div key={index} data-selected={team === index}>
                <span className="log-number"><span className="sr-only">Team </span>{index + 1}</span>
                <span>{side.players.map((player, i) => (
                  <span key={i}>
                    {i > 0 && ', '}
                    {player.tracked && player.id === playerId ? <mark>{player.name}</mark> : player.name}
                    {!player.tracked && ' (random)'}
                  </span>
                ))}</span>
              </div>
            ))}
          </div>
        ) : <p>{event.reason || 'Manual change'}</p>}
      </div>
      <button type="button" className="log-jump"
        aria-label={`Open in log at position ${event.position}`} onClick={jump}>
        Open in log <span aria-hidden="true">↗</span>
      </button>
    </li>
  )
}

function ExportReview({ rows, partial }: { rows: LogRow[]; partial: boolean }) {
  const [labels, setLabels] = useState(false)
  const [index, setIndex] = useState(0)
  const [notice, setNotice] = useState('')
  const plan = useMemo(() => planLogExport(rows, labels), [rows, labels])
  const part = plan.parts[index]
  const download = () => {
    if (!part) return
    try {
      const link = document.createElement('a')
      const url = URL.createObjectURL(new Blob([part.json], { type: 'application/json' }))
      try {
        link.href = url
        link.download = `teammaker-results-${index + 1}-of-${plan.parts.length}.json`
        document.body.appendChild(link)
        link.click()
        setNotice(`Download requested for file ${index + 1} of ${plan.parts.length}.`)
      } finally {
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch {
      setNotice('Download failed. Check your browser’s download settings.')
    }
  }

  return (
    <section className="log-export" aria-labelledby="log-export-title">
      <h3 id="log-export-title">{count(plan.matches, 'match', 'matches')} ready for the workbench</h3>
      <p>{partial && 'Only loaded entries are included. '}The file includes player names, tracked player IDs,
        teams, damage and winners. Keep it private. It excludes account details, ratings, dates and log IDs.</p>
      <p>Skipped {count(plan.adjustments, 'adjustment')}, {count(plan.placements, 'placement result')} and {count(plan.invalid, 'incomplete result')}.</p>
      {plan.matches > 0 && (
        <>
          <label className="log-check">
            <input type="checkbox" checked={labels}
              onChange={(event) => { setLabels(event.target.checked); setIndex(0); setNotice('') }} />
            Include match labels, which may contain private notes
          </label>
          <p>Files hold up to {MAX_BATCH_MATCHES} matches or {MAX_BATCH_BYTES / (1024 * 1024)} MB each.
            Import in order, oldest first. Review player assignments and possible duplicates before appending.</p>
          <div className="log-flex">
            {plan.parts.length > 1 && (
              <label>Export file
                <Select value={index} label="Export file"
                  onChange={(event) => { setIndex(Number(event.target.value)); setNotice('') }}>
                  {plan.parts.map((batch, i) => (
                    <option key={i} value={i}>{i + 1} of {plan.parts.length} · {count(batch.count, 'match', 'matches')}</option>
                  ))}
                </Select>
              </label>
            )}
            <button type="button" className="primary" onClick={download}>Download JSON</button>
          </div>
          <p role="status">{notice}</p>
        </>
      )}
    </section>
  )
}

const PAGE_SIZE = 20

export function LogExplorer({ players, events, total, canExport, onLoadOlder, onJump, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const [filters, setFilters] = useState(emptyFilters)
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [review, setReview] = useState<LogRow[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const index = useMemo(() => indexExplorer(events, players), [events, players])
  const rows = useMemo(() => filterLog(index.rows, filters), [index, filters])
  const matches = rows.reduce((n, row) => n + Number(row.event.kind === 'match'), 0)
  const partial = index.rows.length < total
  const reversed = Boolean(filters.to && filters.from && filters.to < filters.from)
  const reviewing = review === rows

  useLayoutEffect(() => {
    const node = dialog.current!
    const opener = document.activeElement
    node.showModal()
    search.current?.focus({ preventScroll: true })
    return () => {
      node.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  const update = (patch: Partial<LogFilters>) => {
    setFilters((current) => ({ ...current, ...patch }))
    setReview(null)
    setLimit(PAGE_SIZE)
  }

  const load = async () => {
    if (loading || !onLoadOlder) return
    setLoading(true)
    setReview(null)
    setError('')
    try {
      await onLoadOlder()
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Could not load the earlier page. Try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <dialog ref={dialog} className="log-explorer" aria-labelledby="explorer-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}>
      <header className="log-flex">
        <h2 id="explorer-title">Log explorer</h2>
        <button type="button" className="quiet" onClick={onClose}>Close</button>
      </header>
      <div className="log-scroll" tabIndex={0} role="region" aria-label="Search the match log">
        <div className="log-flex log-coverage">
          <span role="status">
            {partial && 'Partial history · '}{index.rows.length} of {total} retained entries loaded
          </span>
          {partial && onLoadOlder && (
            <button type="button" className="quiet" disabled={loading} onClick={() => void load()}>
              {loading ? 'Loading…' : 'Load older entries'}
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="log-filters">
          <label>Search by label or player
            <input type="search" className="input" ref={search} maxLength={140} autoComplete="off"
              placeholder="Label, name or reason" value={filters.query}
              onChange={(event) => update({ query: event.target.value })} />
          </label>
          <label>Player
            <Select value={filters.playerId} label="Player"
              onChange={(event) => update({ playerId: event.target.value, outcome: 'all' })}>
              <option value="">All players</option>
              {index.options.map((option) => (
                <option key={option.id} value={option.id}>{option.label}</option>
              ))}
            </Select>
          </label>
          <label>Entry type
            <Select value={filters.kind} label="Entry type"
              onChange={(event) => update({ kind: event.target.value as LogFilters['kind'], outcome: 'all' })}>
              <option value="all">All entries</option>
              <option value="match">Matches</option>
              <option value="adjust">Adjustments</option>
            </Select>
          </label>
          {filters.kind === 'adjust' ? (
            <p>Manual ratings have no match outcome.</p>
          ) : (
            <label>Outcome
              <Select value={filters.outcome} label="Outcome"
                onChange={(event) => update({ outcome: event.target.value as LogFilters['outcome'] })}>
                <option value="all">Any outcome</option>
                {filters.playerId ? (
                  <><option value="win">Player won</option><option value="loss">Player lost</option></>
                ) : Array.from({ length: index.teamCount }, (_, i) => (
                  <option key={i} value={'team-' + (i + 1)}>Team {i + 1} won</option>
                ))}
                <option value="other">Placement or unknown</option>
              </Select>
            </label>
          )}
          <label>From
            <input type="date" className="input" value={filters.from} aria-invalid={reversed}
              aria-describedby="log-date-note" onChange={(event) => update({ from: event.target.value })} />
          </label>
          <label>Through
            <input type="date" className="input" value={filters.to} aria-invalid={reversed}
              aria-describedby="log-date-note" onChange={(event) => update({ to: event.target.value })} />
          </label>
        </div>
        <p id="log-date-note" role={reversed ? 'alert' : undefined}>
          {reversed ? 'The end date must be on or after the start date.' :
            'Dates use local logging time. Results keep their original positions, starting at zero.'}
        </p>
        <div className="log-flex log-toolbar">
          <strong role="status">{count(matches, 'match', 'matches')} · {count(rows.length - matches, 'adjustment')}</strong>
          <button type="button" className="quiet"
            onClick={() => { update(emptyFilters); search.current?.focus() }}>Reset filters</button>
          {canExport && <button type="button" className="log-jump" disabled={matches === 0 || loading}
            aria-expanded={reviewing} onClick={() => setReview(reviewing ? null : rows)}>
            {reviewing ? 'Close export' : 'Review export'}
          </button>}
        </div>
        {canExport && reviewing && <ExportReview rows={rows} partial={partial} />}
        {rows.length ? (
          <>
            <ul className="log-hits" aria-label="Filtered log entries">
              {rows.slice(0, limit).map((row) => (
                <Result key={row.event.id} row={row} playerId={filters.playerId}
                  jump={() => { onClose(); onJump(row.event.id) }} />
              ))}
            </ul>
            {rows.length > limit && (
              <button type="button" className="quiet" onClick={() => setLimit(limit + PAGE_SIZE)}>
                Show more results ({limit} of {rows.length} shown)
              </button>
            )}
          </>
        ) : !reversed && (
          <p className="log-empty">
            {total === 0 ? 'The log has no entries yet.' :
              partial ? 'No matches in the loaded entries. Try loading older entries or changing filters.' :
                'No entries match these filters.'}
          </p>
        )}
      </div>
    </dialog>
  )
}
