import type { OptimizeTeamGoal } from '../../shared/optimize'
import { tagShort } from '../../shared/roles'
import type { GroupTag } from '../../shared/types'
import { teamColor } from '../colors'

type Props = {
  goals: OptimizeTeamGoal[]
  tags: GroupTag[]
  /** How many players are available, the most one team can hold. */
  available: number
  onChange: (goals: OptimizeTeamGoal[]) => void
}

/**
 * One row per team: how many players it holds and the tags it should cover.
 * Tag goals are best effort; pair rules are the only hard constraints.
 */
export function OptimizeGoals({ goals, tags, available, onChange }: Props) {
  const setGoal = (index: number, next: Partial<OptimizeTeamGoal>) =>
    onChange(
      goals.map((goal, position) =>
        position === index ? { ...goal, ...next } : goal,
      ),
    )

  return (
    <details className="pair-rules optimize-goals">
      <summary>
        Team goals
        <span className="hint"> · {goals.reduce((sum, goal) => sum + goal.size, 0)} slots</span>
      </summary>
      <p className="hint">
        Set how many players each team holds and the tags it should cover. The
        search always takes the strongest lineup it can, then the one that meets
        the most tag goals within your allowance.
      </p>
      <ul className="goal-list">
        {goals.map((goal, index) => (
          <li className="goal-row" key={index}>
            <span className="goal-team" style={{ color: teamColor(index) }}>
              Team {index + 1}
            </span>
            <div
              className="stepper"
              role="group"
              aria-label={`Team ${index + 1} size`}
            >
              <button
                type="button"
                aria-label={`One fewer player on Team ${index + 1}`}
                disabled={goal.size <= 0}
                onClick={() => setGoal(index, { size: goal.size - 1 })}
              >
                −
              </button>
              <output aria-live="polite">{goal.size}</output>
              <button
                type="button"
                aria-label={`One more player on Team ${index + 1}`}
                disabled={goal.size >= available}
                onClick={() => setGoal(index, { size: goal.size + 1 })}
              >
                +
              </button>
            </div>
            {tags.length === 0 ? (
              <span className="hint">No group tags yet</span>
            ) : (
              <div
                className="goal-tags"
                role="group"
                aria-label={`Team ${index + 1} ideal tags`}
              >
                {tags.map((tag) => {
                  const on = goal.tags.includes(tag.id)
                  return (
                    <button
                      type="button"
                      key={tag.id}
                      className={on ? 'goal-tag on' : 'goal-tag'}
                      aria-pressed={on}
                      title={`${on ? 'Remove' : 'Add'} ${tag.label} on Team ${index + 1}`}
                      onClick={() =>
                        setGoal(index, {
                          tags: on
                            ? goal.tags.filter((id) => id !== tag.id)
                            : [...goal.tags, tag.id],
                        })
                      }
                    >
                      {tagShort(tags, tag.id)}
                    </button>
                  )
                })}
              </div>
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}
