import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { RatingEventView } from '../../shared/elo'
import {
  analyzePlayer, exportSummary, indexLog, winRange,
  type PlayerReport, type TimelineEntry,
} from '../../shared/intelligence'
import type { Player } from '../../shared/types'
import { Select } from './Select'
import '../intelligence.css'

type Props = {
  events: readonly RatingEventView[]
  players: readonly Player[]
  total: number
  onLoadMore?: () => Promise<void>
  onClose: () => void
}

const percent = (p: number | null) => p === null ? '—' : Math.round(100 * p) + '%'
const signed = (n: number | null) => n === null ? '—' : (n > 0 ? '+' : '') + n
type RecordCount = PlayerReport['record']
const rate = (row: RecordCount) => percent(row.decided ? row.wins / row.decided : null)
const range = (row: RecordCount) => {
  const bounds = winRange(row)
  return bounds ? percent(bounds[0]) + '–' + percent(bounds[1]) : '—'
}

function RatingChart({ rows }: { rows: TimelineEntry[] }) {
  const known = rows.flatMap(({ before, after }) => [before, after])
    .filter((n): n is number => n !== null)
  if (!known.length) return <p>No Elo readings in this selection.</p>
  const high = Math.max(...known)
  const low = Math.min(...known)
  const pad = Math.max(5, Math.ceil((high - low) / 10))
  const y = (value: number) => 100 * (high + pad - value) / (high - low + pad * 2)
  const x = (i: number) => 600 * i / rows.length
  // Each segment uses its recorded endpoints. Missing readings and fresh
  // seeds break the line instead of implying an unrecorded rating change.
  let games = '', manual = ''
  rows.forEach(({ before, after, outcome }, i) => {
    if (before === null && after === null) return
    const line = before !== null && after !== null
      ? `M${x(i)} ${y(before)} L${x(i + 1)} ${y(after)}`
      : `M${x(before === null ? i + 1 : i)} ${y((before ?? after)!)} m0 -2 v4`
    if (outcome === 'Manual') manual += line
    else games += line
  })
  const first = known[0]!
  const last = known[known.length - 1]!
  return (
    <>
      <div className="intel-row">
        <h3>Elo history</h3>
        <strong>{first} → {last}</strong>
      </div>
      <div className="intel-plot">
        <div aria-hidden="true"><span>{high + pad}</span><span>{low - pad}</span></div>
        <svg viewBox="0 0 600 100" preserveAspectRatio="none" role="img"
          aria-label={`Elo in log order, from ${first} to ${last}. Lowest ${low}, highest ${high}. Exact readings follow in the table.`}>
          <path d="M0 0H600 M0 50H600 M0 100H600" className="intel-grid" />
          <path d={games} className="intel-games" />
          <path d={manual} className="intel-manual" />
        </svg>
      </div>
      <div className="intel-legend">
        <span>Matches</span><span>Manual changes</span><small>Oldest to newest</small>
      </div>
    </>
  )
}

function RatingDetails({ rows }: { rows: TimelineEntry[] }) {
  const [open, setOpen] = useState(false)
  const [count, setCount] = useState(10)
  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>Rating details ({rows.length})</summary>
      {open && (
        <>
          <table>
            <caption className="sr-only">Elo changes in reverse log order</caption>
            <thead><tr><th scope="col">Entry</th><th scope="col">Before</th><th scope="col">After</th><th scope="col">Change</th></tr></thead>
            <tbody>
              {rows.slice(-count).reverse().map((point, i) => (
                <tr key={rows.length - i}>
                  <th scope="row">
                    {point.outcome}{point.unrated && ' · Unrated'}
                    <small>{new Date(point.at).toLocaleDateString()}</small>
                  </th>
                  <td>{point.before ?? '—'}</td>
                  <td>{point.after ?? '—'}</td>
                  <td>{signed(point.delta)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {count < rows.length && <button type="button" className="quiet"
            onClick={() => setCount(count + 20)}>Show more entries</button>}
        </>
      )}
    </details>
  )
}

function PairTable({ report }: { report: PlayerReport }) {
  const [mode, setMode] = useState<'teammates' | 'opponents'>('teammates')
  const [min, setMin] = useState(1)
  const [count, setCount] = useState(5)
  const rows = report[mode].filter((row) => row.games >= min)
  return (
    <section className="intel-splits">
      <h3>Team splits</h3>
      <div className="intel-row">
        <div className="intel-switch" role="group" aria-label="Compare players">
          {(['teammates', 'opponents'] as const).map((option) => (
            <button type="button" key={option} aria-pressed={mode === option}
              onClick={() => { setMode(option); setCount(5) }}>
              {option === 'teammates' ? 'Teammates' : 'Opponents'}
            </button>
          ))}
        </div>
        <label className="intel-min">Minimum games
          <Select value={min} label="Minimum games together" size="compact"
            onChange={(event) => { setMin(Number(event.target.value)); setCount(5) }}>
            {[1, 3, 5, 10].map((n) => <option key={n}>{n}</option>)}
          </Select>
        </label>
      </div>
      {rows.length ? (
        <>
          <table>
            <caption className="sr-only">Selected player's wins with or against each tracked player and when playing separately</caption>
            <thead>
              <tr>
                <th scope="col">{mode === 'teammates' ? 'With' : 'Against'}</th>
                <th scope="col">Win rate</th>
                <th scope="col">95% range</th>
                <th scope="col">Apart</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, count).map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.name}<small>{row.games} {row.games === 1 ? 'game' : 'games'}</small>
                    <small className="intel-recent">
                      <span className="sr-only">Recent results, oldest first. {row.form.join(', ')}</span>
                      <span aria-hidden="true">{row.form.map(r => r === 'Unknown' ? '?' : r[0]).join(' ')}</span>
                    </small>
                  </th>
                  <td>{rate(row)}<small>{row.decided ? row.wins + '/' + row.decided : 'No data'}</small></td>
                  <td>{range(row)}</td>
                  <td>{rate(row.apart)}<small>{row.apart.decided ? row.apart.wins + '/' + row.apart.decided : 'No data'}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
          {count < rows.length && <button type="button" className="quiet"
            onClick={() => setCount(count + 10)}>Show more {mode}</button>}
          <p>Letters show the last five shared results, newest on the right. A question mark means unknown. Fractions show wins out of known results. “Apart” covers games without the other player on either side. Different lineups and opponents can change these rates.</p>
        </>
      ) : (
        <p>{min > 1 ? 'No one meets this minimum. Try fewer games.' : 'No tracked ' + mode + ' in this selection.'}</p>
      )}
    </section>
  )
}

function Summary({ report }: { report: PlayerReport }) {
  const { record, winsOverExpected, timeline } = report
  const recent = timeline.filter((point) => point.outcome !== 'Manual').slice(-10)
  const unknown = record.games - record.decided
  const missing = record.games - report.rated - report.unrated
  return (
    <>
      {record.games > 0 && (
        <>
          <dl className="intel-metrics">
            <div><dt>Win rate</dt><dd>{rate(record)}</dd><dd>{record.wins} W · {record.decided - record.wins} L{unknown > 0 && ' · ' + unknown + ' unknown'}</dd></div>
            <div><dt>Match Elo</dt><dd>{signed(report.matchElo)}</dd><dd>{report.rated} rated</dd></div>
            <div><dt>Wins vs. expected</dt><dd>{signed(winsOverExpected === null ? null : Math.round(winsOverExpected * 10) / 10)}</dd><dd>{report.oddsCount} with odds</dd></div>
            <div><dt>Team damage share</dt><dd>{percent(report.damageShare)}</dd><dd>{report.damageCount} eligible</dd></div>
          </dl>
          <div className="intel-form">
            <strong>Last {recent.length}</strong>
            {recent.map(({ outcome }, i) => (
              <span key={i} data-outcome={outcome}>
                <span className="sr-only">{outcome}</span>
                <span aria-hidden="true">{outcome === 'Unknown' ? '?' : outcome[0]}</span>
              </span>
            ))}
            <small>Newest on right</small>
          </div>
          <p>{record.decided > 0 && <>Approximate 95% win rate range <strong>{range(record)}</strong>. </>}
            {report.unrated > 0 && <>{report.unrated} unrated. </>}
            {missing > 0 && <>{missing} missing Elo data. </>}
            {unknown > 0 && 'Unknown results are excluded from win rates.'}</p>
        </>
      )}
      <section className="intel-history">
        <RatingChart rows={timeline} />
        <RatingDetails rows={timeline} />
      </section>
      {record.games > 0 && <PairTable report={report} />}
    </>
  )
}

export function MatchIntelligence({ events, players, total, onLoadMore, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const log = useMemo(() => indexLog(events, players), [events, players])
  const [selected, setSelected] = useState(log.choices[0]?.id ?? '')
  const subject = log.subjects.get(selected) ?? log.choices[0]
  const id = subject?.id ?? ''
  const [limit, setLimit] = useState(0)
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [exportError, setExportError] = useState(false)
  const report = useMemo(() => analyzePlayer(log, id, limit), [log, id, limit])
  const partial = log.loaded < total

  useLayoutEffect(() => {
    const node = dialog.current!
    const opener = document.activeElement
    node.showModal()
    return () => {
      node.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  const load = async () => {
    if (!onLoadMore || loading) return
    setLoading(true)
    setLoadError('')
    try {
      await onLoadMore()
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Could not load older entries. Try again.')
    } finally {
      setLoading(false)
    }
  }

  const download = () => {
    setExportError(false)
    try {
      const data = JSON.stringify(exportSummary(report, log.loaded, total, limit), null, 2)
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
      const link = document.createElement('a')
      link.download = 'teammaker-summary.json'
      link.href = url
      try {
        document.body.appendChild(link)
        link.click()
      } finally {
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
      }
    } catch {
      setExportError(true)
    }
  }

  return (
    <dialog ref={dialog} className="dialog intel-dialog" aria-labelledby="intel-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}>
      <header className="intel-row">
        <h2 id="intel-title">Match intelligence</h2>
        <button type="button" className="quiet" onClick={onClose}>Close</button>
      </header>
      <div className="intel-body" role="region" aria-label="Match intelligence report" tabIndex={0}>
        <div className="intel-row intel-coverage">
          <span role="status">{partial && 'Partial history · '}{log.loaded} of {total} log entries loaded · {log.matches} {log.matches === 1 ? 'match' : 'matches'}</span>
          {partial && onLoadMore && (
            <button type="button" className="quiet" disabled={loading} onClick={() => void load()}>
              {loading ? 'Loading…' : 'Load older entries'}
            </button>
          )}
        </div>
        {loadError && <p role="alert">{loadError}</p>}
        {log.loaded === 0 || !subject ? (
          <p>{partial ? 'No history loaded yet.' : 'Log a match with roster players to see trends here.'}</p>
        ) : (
          <>
            <div className="intel-filters">
              <label>Player
                <Select value={id} label="Player" onChange={(event) => setSelected(event.target.value)}>
                  {log.choices.map((choice) => (
                    <option value={choice.id} key={choice.id}>{choice.name} · {choice.matches}</option>
                  ))}
                </Select>
              </label>
              <label>Window
                <Select value={limit} label="Match window" onChange={(event) => setLimit(Number(event.target.value))}>
                  <option value={0}>All loaded</option>
                  {[5, 10, 25, 50].map((n) => <option key={n} value={n}>Last {n} games</option>)}
                </Select>
              </label>
            </div>
            <p role="status" className="intel-player">
              <strong>{subject.name}</strong> · {report.record.games} {report.record.games === 1 ? 'game' : 'games'} · {report.adjustments} manual {report.adjustments === 1 ? 'change' : 'changes'}
            </p>
            {report.timeline.length ? (
              <>
                <Summary key={id + ':' + limit} report={report} />
                <details>
                  <summary>How to read these numbers</summary>
                  <p>Windows follow the player’s appearances in log order. Totals cover the retained entries loaded here. Older entries folded into profile summaries are unavailable.</p>
                  <p>A win means the player’s team finished first. The 95% ranges use the Wilson method and assume independent games. Small samples and repeated lineups limit what you can infer.</p>
                  <p>Wins vs. expected subtracts the team’s pre-match win chances from actual wins for games with odds. Damage share averages the player’s share of team damage in games with a teammate and positive team damage.</p>
                  <p>Match Elo adds recorded changes from rated games only. The chart includes manual changes too. A dash means the measurement is unavailable.</p>
                </details>
                <footer className="intel-row">
                  <p id="intel-export">Download the selected player’s totals only. Names, IDs, dates and individual games stay out of the file.</p>
                  <button type="button" className="primary" aria-describedby="intel-export" onClick={download}>Download JSON</button>
                </footer>
                {exportError && <p role="alert">Download failed. Check your browser’s download settings.</p>}
              </>
            ) : <p>No entries for this player in the loaded history.</p>}
          </>
        )}
      </div>
    </dialog>
  )
}
