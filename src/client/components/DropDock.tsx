import type { CSSProperties } from 'react'
import { teamColor } from '../colors'
import type { DropTarget } from '../playerDrag'

type Props = {
  teamCount: number
  target: DropTarget | null
}

/**
 * The team drop targets for the stacked phone layout. There the teams sit below
 * the roster, out of reach of a drag that starts in the player list, so while a
 * drag is in progress this fixed dock offers every team and the bench. On wide
 * screens the team columns themselves stay the drop zones and the dock is
 * hidden.
 */
export function DropDock({ teamCount, target }: Props) {
  const teams = Array.from(
    { length: Math.max(0, teamCount) },
    (_value, index) => index,
  )
  return (
    <div className="drop-dock" aria-hidden="true">
      <span className="drop-dock-label">Drop to assign</span>
      <div className="drop-dock-zones">
        {teams.map((index) => (
          <span
            key={index}
            className={`drop-dock-zone${
              target?.kind === 'team' && target.teamIndex === index
                ? ' active'
                : ''
            }`}
            data-drop-kind="team"
            data-team-index={index}
            style={{ '--team-color': teamColor(index) } as CSSProperties}
          >
            Team {index + 1}
          </span>
        ))}
        <span
          className={`drop-dock-zone bench${
            target?.kind === 'roster' ? ' active' : ''
          }`}
          data-drop-kind="roster"
        >
          Bench
        </span>
      </div>
    </div>
  )
}
