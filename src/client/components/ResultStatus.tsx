import { formatSpread, widerTolerance, type SolvePresentation } from '../solvePresentation'

type Props = {
  view: SolvePresentation
  spread: number
  withinTolerance: boolean
  totalElo: number
  /** False for a custom draft with fewer than two filled teams. */
  comparable?: boolean
  /** Available players who have not been placed, for a custom draft. */
  unassigned?: number
  onWiden: () => void
}

/**
 * The only place the result header's best-effort marker and its explanation are
 * rendered. Both come straight from `view`, so a fallback cannot be shown with
 * the gating used for a normal arrangement.
 */
export function ResultStatus({
  view,
  spread,
  withinTolerance,
  totalElo,
  comparable = true,
  unassigned,
  onWiden,
}: Props) {
  return (
    <>
      <div className="result-meta">
        <span
          className={`chip${
            comparable ? (withinTolerance ? ' good' : ' warn') : ''
          }`}
        >
          {comparable ? `Spread ${formatSpread(spread)}` : 'Spread —'}
        </span>
        {view.bestEffort && <span className="chip warn">Best effort</span>}
        {typeof unassigned === 'number' && (
          <span className="chip">{unassigned} unassigned</span>
        )}
        <span className="muted">Total Elo {totalElo}</span>
      </div>
      {view.notice && (
        <div className="warning">
          <p>{view.notice}</p>
          {view.offerTolerance && (
            <button type="button" className="quiet" onClick={onWiden}>
              Allow a spread of {widerTolerance(spread)}
            </button>
          )}
        </div>
      )}
    </>
  )
}
