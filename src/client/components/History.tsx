import { useState } from 'react'
import { spreadFromSums, teamSizeHint, teamSizePercent } from '../../shared/balance'
import type { Round } from '../../shared/types'
import { teamColor } from '../colors'
import { formatSpread } from '../solvePresentation'
import { LineupActions, type LineupHandlers } from './LineupActions'

type Props = {
  rounds: Round[]
  handlers?: LineupHandlers
  onRemove: (id: string) => Promise<void>
}

const formatWhen = (timestamp: number) =>
  new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })

export function History({ rounds, onRemove, handlers }: Props) {
  const [open, setOpen] = useState(true)
  return (
    <section className="panel history" aria-labelledby="history-title">
      <div className="panel-head">
        <div>
          <h2 id="history-title">Saved rounds</h2>
          <p className="sub">
            {rounds.length
              ? `${rounds.length} kept · snapshots of saved teams`
              : 'Nothing saved yet'}
          </p>
        </div>
        <button
          type="button"
          className="quiet history-toggle"
          aria-expanded={open}
          aria-controls="history-body"
          aria-label={open ? 'Collapse saved rounds' : 'Expand saved rounds'}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? 'Collapse' : 'Expand'}
          <span className="history-caret" aria-hidden="true">
            {open ? '▴' : '▾'}
          </span>
        </button>
      </div>

      <div id="history-body" hidden={!open}>
      {rounds.length === 0 ? (
        <p className="empty-state">
          Save a round you like and it lands here as a snapshot of the teams and
          the bench.
        </p>
      ) : (
        <ul className="round-list">
          {rounds.map((round) => {
            // A custom round can save an empty slot; it is not part of the
            // even share, so it must not scale every filled team's size.
            const filled = round.config.teams.filter(
              (team) => team.players.length > 0,
            )
            const referenceCount =
              filled.length > 0
                ? filled.reduce(
                    (count, team) => count + team.players.length,
                    0,
                  ) / filled.length
                : 0
            // A snapshot saved before the size weighting recorded a raw-sum
            // spread. Derive it from the teams so the card still agrees with
            // the builder's size-weighted balance.
            const spread = spreadFromSums(
              round.config.teams.map((team) => ({
                sum: team.sum,
                playerCount: team.players.length,
              })),
            )
            return (
              <li key={round.id}>
                <details className="round-row">
                  <summary>
                    <span className="round-when">
                      {round.session && <strong>Round {round.session.number} of {round.session.count} · </strong>}
                      {formatWhen(round.createdAt)}
                    </span>
                    <span className="round-meta">
                      <span>
                        {round.config.teamCount} teams · spread{' '}
                        {formatSpread(spread)}{' '}
                      </span>
                      <span className="round-meta-sub">
                        {round.session ? 'plan limit' : 'tolerance'} {Math.round(round.config.tolerance)} Elo
                        {round.config.benchedIds.length > 0 &&
                          ` · ${round.config.benchedIds.length} sat out`}
                      </span>
                    </span>
                    <span className="round-caret" aria-hidden="true">
                      +
                    </span>
                  </summary>
                  <div className="round-teams">
                    {round.config.teams.map((team, index) => {
                      const sizePercent = teamSizePercent(
                        team.players.length,
                        referenceCount,
                      )
                      return (
                        <div className="round-team" key={index}>
                          <span
                            className="round-team-name"
                            style={{ color: teamColor(index) }}
                          >
                            Team {index + 1}
                          </span>
                          <span className="round-team-players">
                            {team.players.map((player) => player.name).join(', ') ||
                              '—'}
                          </span>
                          <span
                            className="round-team-sum"
                            title={teamSizeHint(sizePercent)}
                          >
                            {team.sum}
                            {sizePercent !== 0 && (
                              <span className="round-team-size">
                                {' · '}
                                {sizePercent > 0 ? '+' : ''}
                                {sizePercent}%
                              </span>
                            )}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                  <LineupActions config={round.config} handlers={handlers} />
                  <button
                    type="button"
                    className="buried-link"
                    onClick={() => void onRemove(round.id)}
                  >
                    Delete this round
                  </button>
                </details>
              </li>
            )
          })}
        </ul>
      )}
      </div>
    </section>
  )
}
