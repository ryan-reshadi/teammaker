import { useLayoutEffect, useRef, useState } from 'react'
import { planSession, type Attendance, type PlannedRound } from '../../shared/sessionPlan'
import type { Player, Round } from '../../shared/types'
import { formatSpread } from '../solvePresentation'
import { teamColor } from '../colors'
import '../sessionPlanner.css'

type Props = {
  players: Player[]
  teamCount: number
  prior: Record<string, number>
  benchNote: string
  onSave: (rounds: Round[]) => void
  onClose: () => void
}

const range = (count: number) => Array.from({ length: count }, (_, i) => i + 1)

export function SessionPlanner({ players, teamCount, prior, benchNote, onSave, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const [count, setCount] = useState(3)
  const [teams, setTeams] = useState(teamCount)
  const [capacity, setCapacity] = useState(Math.max(1, Math.min(10, Math.ceil(players.length / teamCount))))
  const [allowance, setAllowance] = useState(50)
  const [equal, setEqual] = useState(true)
  const [round, setRound] = useState(1)
  const [attendance, setAttendance] = useState(() =>
    range(12).map(() => new Map<string, Attendance>()))
  const [preview, setPreview] = useState<{ plan: PlannedRound[]; source: string } | null>(null)
  const [error, setError] = useState('')
  const source = JSON.stringify(players.map(({ id, name, elo, tags }) => [id, name, elo, tags, prior[id]]))
  const names = new Map(players.map(p => [p.id, p.name]))
  const stale = preview && preview.source !== source

  useLayoutEffect(() => {
    const node = dialog.current
    node?.showModal?.()
    return () => node?.close?.()
  }, [])
  useLayoutEffect(() => {
    if (dialog.current) dialog.current.scrollTop = 0
    title.current?.focus({ preventScroll: true })
  }, [preview])

  const generate = () => {
    setError('')
    try {
      const plan = planSession(players, {
        teams, capacity, equal, allowance, attendance: attendance.slice(0, count), priorBenches: prior,
      })
      setPreview({ plan, source })
    } catch (e) { setError((e as Error).message) }
  }
  const save = () => {
    if (!preview || stale) return
    const when = Date.now()
    try {
      onSave(preview.plan.map(({ config }, i) => ({
        id: crypto.randomUUID(), createdAt: when - i, config,
        session: { number: i + 1, count },
      })))
      onClose()
    } catch (e) { setError((e as Error).message) }
  }
  const changeAttendance = (id: string, value: Attendance) => {
    setError('')
    setAttendance(old => old.map((entries, i) =>
      i === round - 1 ? new Map(entries).set(id, value) : entries))
  }
  const current = attendance[round - 1]!
  const present = players.filter(p => current.get(p.id) !== 'absent').length
  const places = Math.min(capacity * teams, equal ? present - present % teams : present)

  return (
    <dialog ref={dialog} className="session-planner" aria-labelledby="session-heading"
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header>
        <div>
          <p className="session-step">{preview ? '02 · Review' : '01 · Set up'}</p>
          <h2 id="session-heading" tabIndex={-1} ref={title}>{preview ? 'Session preview' : 'Plan a session'}</h2>
        </div>
        <button type="button" className="quiet" onClick={onClose}>Close</button>
      </header>
      {!preview ? <>
        <p>Start with the available roster. Changes here apply only to this plan.</p>
        <div className="session-options">
          <label>Rounds<select className="input" value={count}
            onChange={e => { setCount(+e.target.value); setRound(Math.min(round, +e.target.value)) }}>
            {range(12).slice(1).map(n => <option key={n}>{n}</option>)}
          </select></label>
          <label>Teams<select className="input" value={teams} onChange={e => setTeams(+e.target.value)}>
            {range(8).slice(1).map(n => <option key={n}>{n}</option>)}
          </select></label>
          <label>Max per team<select className="input" value={capacity} onChange={e => setCapacity(+e.target.value)}>
            {range(10).map(n => <option key={n}>{n}</option>)}
          </select></label>
          <label>Extra Elo gap<select className="input" value={allowance} onChange={e => setAllowance(+e.target.value)}>
            {[0, 25, 50, 100, 200].map(n => <option key={n}>{n}</option>)}
          </select></label>
        </div>
        <p className="hint">To reduce repeated pairings, allow up to {allowance} Elo above the closest split found per round.
          Team strength includes size. Unrated players count as 500.</p>
        <label className="session-check"><input type="checkbox" checked={equal}
          onChange={e => setEqual(e.target.checked)} /> Equal sides only · rotate extra players</label>
        <h3>Attendance</h3>
        <p className="hint">Reserve a spot to guarantee play. Bench turns rotate among available players.
          Absences don’t count.{benchNote && ` Fewer bench turns ${benchNote} break ties.`}</p>
        <div className="session-rounds" role="group" aria-label="Edit attendance by round">
          {range(count).map(n => <button type="button" className="tool-button" key={n} aria-pressed={round === n}
            onClick={() => setRound(n)}>Round {n}</button>)}
        </div>
        <p className="session-status" role="status">{present} present · {places} spots · {present - places} on bench</p>
        <div className="session-roster">
          {players.map(p => <label key={p.id}>
            <span>{p.name}</span>
            <select className="input" aria-label={`Round ${round} attendance for ${p.name}`}
              value={current.get(p.id) ?? 'available'}
              onChange={e => changeAttendance(p.id, e.target.value as Attendance)}>
              <option value="available">Available</option>
              <option value="absent">Absent</option>
              <option value="play">Reserve spot</option>
            </select>
          </label>)}
        </div>
      </> : <>
        <p>Each repeat counts a pair that already played together or faced each other earlier in this session.
          Frequent repeats weigh more in the search. Over nine active players, the search samples splits.</p>
        {stale ? <p role="alert" className="warning">The roster or bench history changed. Edit and preview again.</p>
          : <>
            <div className="session-summary">
              <strong>{count} rounds</strong>
              <span>{preview.plan.reduce((sum, r) => sum + r.repeatedTeammates, 0)} teammate repeats</span>
              <span>{preview.plan.reduce((sum, r) => sum + r.repeatedOpponents, 0)} opponent repeats</span>
            </div>
            <details className="session-table">
              <summary>Playing time by player</summary>
              <table><thead><tr><th>Name</th><th>Played</th><th>Bench</th><th>Absent</th></tr></thead>
                <tbody>{players.map(p => {
                  const rests = preview.plan.filter(r => r.config.benchedIds.includes(p.id)).length
                  const away = preview.plan.filter(r => r.absent.includes(p.id)).length
                  return <tr key={p.id}><th scope="row">{p.name}</th><td>{count - rests - away}</td><td>{rests}</td><td>{away}</td></tr>
                })}</tbody>
              </table>
            </details>
            {preview.plan.map(({ config, absent, bestSpread, repeatedTeammates, repeatedOpponents }, i) =>
              <section key={i} className="session-game">
                <h3>Round {i + 1} <span>{formatSpread(config.spread)} Elo gap</span></h3>
                <p className="hint">Closest found {formatSpread(bestSpread)} · {repeatedTeammates} teammate repeats · {repeatedOpponents} opponent repeats</p>
                <div className="session-sides">{config.teams.map(({ sum, players: side }, j) =>
                  <div key={j} style={{ borderColor: teamColor(j) }}><strong>Team {j + 1} · {sum} Elo</strong>
                    <p>{side.map(p => p.name).join(', ')}</p></div>)}</div>
                {!!config.benchedIds.length && <p><strong>Bench</strong> · {config.benchedIds.map(id => names.get(id)).join(', ')}</p>}
                {!!absent.length && <p><strong>Absent</strong> · {absent.map(id => names.get(id)).join(', ')}</p>}
              </section>)}
          </>}
      </>}
      <footer>
        {error && <p role="alert" className="error">{error}</p>}
        <p className="hint">Saved rounds stay on this device. Ratings change only when you log results.</p>
        <div className="dialog-actions">
          {preview ? <>
            <button type="button" className="quiet" onClick={() => { setError(''); setPreview(null) }}>Edit plan</button>
            <button type="button" className="primary" disabled={!!stale} onClick={save}>Save {count} rounds</button>
          </> : <button type="button" className="primary" onClick={generate}>Preview session</button>}
        </div>
      </footer>
    </dialog>
  )
}
