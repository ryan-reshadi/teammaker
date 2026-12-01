import type { CSSProperties } from 'react'
import { teamColor } from '../colors'
import type { DropTarget } from '../playerDrag'

type Props = {
  teamCount: number
  target: DropTarget | null
  /**
   * The picked player's name turns the dock into the placement bar: its chips
   * become buttons, and Bench and Cancel are always in reach.
   */
  armedName?: string | null
  onPlace?: (teamIndex: number | null) => void
  onCancel?: () => void
}

/**
 * The team targets for the stacked phone layout, and the placement bar on every
 * screen once a player is armed. Stacked, the teams sit below the roster, out of
 * reach of a drag that starts in the player list, so while a drag is in progress
 * this fixed dock offers every team and the bench. On wide screens the team
 * columns themselves stay the drop zones and the drag dock is hidden.
 */
export function DropDock({
  teamCount,
  target,
  armedName = null,
  onPlace,
  onCancel,
}: Props) {
  const teams = Array.from(
    { length: Math.max(0, teamCount) },
    (_value, index) => index,
  )
  const armed = Boolean(armedName)
  const className = `drop-dock${armed ? ' drop-dock--armed' : ' drop-dock--drag'}`

  return (
    <div className={className} aria-hidden={armed ? undefined : true}>
      <span className="drop-dock-label">
        {armed ? `Place ${armedName}` : 'Drop to assign'}
      </span>
      <div className="drop-dock-zones">
        {teams.map((index) => {
          const active = target?.kind === 'team' && target.teamIndex === index
          const shared = {
            'data-drop-kind': 'team',
            'data-team-index': index,
            style: { '--team-color': teamColor(index) } as CSSProperties,
          }
          return armed ? (
            <button
              key={index}
              type="button"
              className={`drop-dock-zone${active ? ' active' : ''}`}
              aria-label={`Place ${armedName} on Team ${index + 1}`}
              onClick={() => onPlace?.(index)}
              {...shared}
            >
              Team {index + 1}
            </button>
          ) : (
            <span
              key={index}
              className={`drop-dock-zone${active ? ' active' : ''}`}
              {...shared}
            >
              Team {index + 1}
            </span>
          )
        })}
        {armed ? (
          <>
            <button
              type="button"
              className={`drop-dock-zone bench${
                target?.kind === 'roster' ? ' active' : ''
              }`}
              data-drop-kind="roster"
              aria-label={`Take ${armedName} off their team`}
              onClick={() => onPlace?.(null)}
            >
              Bench
            </button>
            <button
              type="button"
              className="drop-dock-zone cancel"
              onClick={() => onCancel?.()}
            >
              Cancel
            </button>
          </>
        ) : (
          <span
            className={`drop-dock-zone bench${
              target?.kind === 'roster' ? ' active' : ''
            }`}
            data-drop-kind="roster"
          >
            Bench
          </span>
        )}
      </div>
    </div>
  )
}
