import { useLayoutEffect, useRef } from 'react'
import type { MatchCorrection, RatingPreview } from '../../shared/elo'
import '../ratingImpact.css'

export type Proposal = {
  id: string
  label: string
  base: number
  action: 'Save changes' | 'Move earlier' | 'Move later' | 'Delete match'
  change: MatchCorrection
  placement?: boolean
  result?: RatingPreview
  error?: string
  conflict?: boolean
}

type Props = {
  proposal: Proposal
  stale: boolean
  onClose: () => void
  onApply: () => void
  onRefresh: () => void
  onRetry: () => void
}

export function RatingImpact({ proposal, stale, onClose, onApply, onRefresh, onRetry }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const { action, label, change, placement, result, error } = proposal
  const deleting = 'remove' in change
  useLayoutEffect(() => {
    const node = dialog.current!
    const opener = document.activeElement
    node.showModal()
    // The first focus target is always safe, including when Delete was requested.
    node.querySelector('button')?.focus()
    return () => {
      node.close()
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [])

  return (
    <dialog className="rating-impact" ref={dialog} aria-labelledby="impact-title" aria-describedby="impact-summary"
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header>
        <div>
          <h2 id="impact-title">Rating preview</h2>
          <p id="impact-summary">{action} · {label || 'Untitled match'}</p>
        </div>
        <button className="quiet" type="button" onClick={onClose}>Cancel</button>
      </header>
      {stale ? (
        <p role="alert">This group has changed. Refresh and preview again before applying. Your draft stays here.</p>
      ) : error ? (
        <p role="alert">{error} Nothing was saved.</p>
      ) : !result ? (
        <p role="status">Replaying the retained log…</p>
      ) : (
        <>
          <div className="impact-summary" role="status">
            <strong>{result.changes.length === 0 ? 'No current ratings change' :
              result.changes.length === 1 ? '1 player’s rating changes' : result.changes.length + ' ratings change'}</strong>
            <p>Full retained log checked · {result.replayed} {result.replayed === 1 ? 'entry' : 'entries'} from the change onward</p>
          </div>
          {'input' in change && <p>{placement
            ? 'The original finishing order still determines placement.'
            : 'Proposed winner · Team ' + (change.input.winner + 1)}</p>}
          {!!result.changes.length && (
            <div className="impact-scroll" role="region" aria-label="Elo changes" tabIndex={0}>
              <table>
                <caption className="sr-only">Current and proposed Elo, largest change first</caption>
                <thead><tr><th>Player</th><th>Now</th><th>After</th><th>Change</th></tr></thead>
                <tbody>
                  {result.changes.map(({ id, name, before, after, archived }) => (
                    <tr key={id}>
                      <th scope="row">{name}{archived && <small>Archived</small>}</th>
                      <td>{before || 'Unrated'}</td>
                      <td>{after || 'Unrated'}</td>
                      <td className={before && after ? (after > before ? 'gain' : 'loss') : ''}>
                        {before && after ? (after > before ? '+' : '') + (after - before) : after ? 'Rated' : 'Unrated'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p>{deleting ? 'Deleting this match removes it from the log permanently.' :
            'Nothing is saved until you confirm. Ratings use each match’s original rules.'}</p>
        </>
      )}
      <footer>
        {stale ? <button type="button" className="primary" onClick={onRefresh}>Refresh group</button>
          : error ? <button type="button" className="primary" onClick={onRetry}>Retry preview</button>
          : <button type="button" className={deleting ? 'primary remove-result' : 'primary'}
              disabled={!result} onClick={onApply}>{action}</button>}
      </footer>
    </dialog>
  )
}
