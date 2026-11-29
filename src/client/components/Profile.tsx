import { useEffect, useRef, useState } from 'react'
import type {
  PlayerProfileResponse,
  ProfileMark,
  ProfileRival,
  ProfileTeammate,
} from '../../shared/profile'
import { tagLabel } from '../../shared/roles'

const when = (timestamp: number) =>
  timestamp > 0
    ? new Date(timestamp).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
      })
    : '—'

const record = (wins: number, matches: number) =>
  `${wins}–${Math.max(0, matches - wins)}`

const percent = (value: number) => `${Math.round(value * 100)}%`

const signed = (value: number) => (value > 0 ? `+${value}` : String(value))

const streakLabel = (streak: number) =>
  streak > 0 ? `${streak}W` : streak < 0 ? `${-streak}L` : '—'

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

const CHART = {
  width: 360,
  height: 150,
  pad: { top: 8, right: 8, bottom: 20, left: 40 },
}

/**
 * Grid, ticks and points for the elo chart in its own viewBox units. The elo
 * ladder is rounded out to whole ticks so every label is a round number.
 */
function eloChart(values: number[]) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = Math.max(1, max - min)
  const step =
    [25, 50, 100, 200, 250, 500, 1000].find((size) => span / size <= 4) ?? 2000
  let low = Math.floor(min / step) * step
  let high = Math.ceil(max / step) * step
  if (low === high) {
    low -= step
    high += step
  }
  const plotWidth = CHART.width - CHART.pad.left - CHART.pad.right
  const plotHeight = CHART.height - CHART.pad.top - CHART.pad.bottom
  const x = (index: number) =>
    CHART.pad.left + (index / Math.max(1, values.length - 1)) * plotWidth
  const y = (value: number) =>
    CHART.pad.top + plotHeight - ((value - low) / (high - low)) * plotHeight
  const ticks: { value: number; y: number }[] = []
  for (let value = low; value <= high; value += step)
    ticks.push({ value, y: y(value) })
  return {
    ticks,
    x,
    y,
    points: values
      .map((value, index) => `${x(index).toFixed(1)},${y(value).toFixed(1)}`)
      .join(' '),
  }
}

type Link = { playerId: string; name: string; active: boolean }

/** A tallied player opens their own profile, but only while they still exist. */
function PlayerLink({
  entry,
  onOpen,
}: {
  entry: Link
  onOpen: (id: string) => void
}) {
  if (!entry.active) return <strong>{entry.name}</strong>
  return (
    <button
      type="button"
      className="profile-link"
      onClick={() => onOpen(entry.playerId)}
    >
      {entry.name}
    </button>
  )
}

const teammateLine = (entry: ProfileTeammate) =>
  `${entry.matches} together · ${record(entry.wins, entry.matches)} · ${percent(
    entry.winRate,
  )}`

const rivalLine = (entry: ProfileRival) =>
  `${entry.matches} as opponents · ${record(entry.winsFor, entry.matches)}`

type Props = {
  groupId: string
  playerId: string
  /** This is the player the signed-in account is connected to. */
  isYou: boolean
  onClose: () => void
  onOpenPlayer: (id: string) => void
  /** Fill the viewport instead of opening as a dialog. */
  fullscreen?: boolean
  /** Open this profile in the full-screen view, at its own address. */
  onFullscreen?: () => void
  /** The group's name, shown beside the player in the full-screen bar. */
  groupName?: string
  /** A shared link opened signed out asks for sign-in instead of failing. */
  signedIn?: boolean
  signInHref?: string
}

/**
 * One player's profile: everything is derived from the group's match log (plus
 * whatever a squash folded away), so any member sees the same numbers on any
 * device. Teammates and rivals are links to their own profiles.
 *
 * The same content renders as a dialog or, at `/player/:group/:player`, as a
 * full-screen page with its own address. Both layouts share one body so they
 * cannot drift apart.
 */
export function PlayerProfile({
  groupId,
  playerId,
  isYou,
  onClose,
  onOpenPlayer,
  fullscreen = false,
  onFullscreen,
  groupName,
  signedIn = true,
  signInHref,
}: Props) {
  const [profile, setProfile] = useState<PlayerProfileResponse | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const backButton = useRef<HTMLButtonElement>(null)
  const [copyNote, setCopyNote] = useState('')

  useEffect(() => {
    if (signedIn === false) {
      setProfile(null)
      setError('')
      setLoading(false)
      return
    }
    let live = true
    setProfile(null)
    setError('')
    setLoading(true)
    void (async () => {
      try {
        const response = await fetch(
          `/api/groups/${encodeURIComponent(groupId)}/players/${encodeURIComponent(playerId)}/profile`,
          { cache: 'no-store' },
        )
        const body = (await response.json().catch(() => ({}))) as {
          profile?: PlayerProfileResponse
          error?: string
        }
        if (!live) return
        if (!response.ok || !body.profile) {
          setError(body.error || 'Could not load this profile.')
          return
        }
        setProfile(body.profile)
      } catch {
        if (live) setError('Could not reach your workspace. Please try again.')
      } finally {
        if (live) setLoading(false)
      }
    })()
    return () => {
      live = false
    }
  }, [groupId, playerId, signedIn])

  // Escape leaves the full-screen view, like the inline editors do.
  useEffect(() => {
    if (!fullscreen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [fullscreen, onClose])

  // The way out is the first thing a keyboard reaches when the view opens.
  useEffect(() => {
    if (fullscreen) backButton.current?.focus()
  }, [fullscreen])

  // The address is the shareable thing, so the view copies what it shows.
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopyNote('Link copied')
    } catch {
      setCopyNote('Could not copy')
    }
    window.setTimeout(() => setCopyNote(''), 2500)
  }

  const player = profile?.player ?? null
  const stats = profile?.stats ?? null
  const coverage = profile?.coverage ?? null
  const values = profile?.eloSeries.map((point) => point.elo) ?? []
  const chart = values.length > 1 ? eloChart(values) : null
  /** First, middle and last change carry the x axis labels. */
  const chartMarks = chart
    ? [...new Set([0, Math.floor((values.length - 1) / 2), values.length - 1])]
    : []
  const lastMark = chartMarks.length - 1
  const hidden = coverage
    ? Math.max(0, coverage.squashedRemoved - coverage.foldedEvents)
    : 0
  const [biggest, ...otherRivals] = profile?.rivals.top ?? []
  const tiles = stats
    ? [
        {
          label: 'Record',
          value: `${stats.wins}–${stats.losses}`,
          note: `${percent(stats.winRate)} won`,
        },
        {
          label: 'Matches',
          value: stats.matches,
          note: `${stats.longestWin}W best run · ${stats.longestLoss}L worst`,
        },
        {
          label: 'Streak',
          value: streakLabel(stats.streak),
          note: stats.form.join(' '),
        },
        {
          label: 'Peak elo',
          value: stats.peakElo,
          note: `low ${stats.lowElo}`,
        },
        {
          label: 'Damage share',
          value:
            stats.teamShareMatches > 0 ? percent(stats.avgTeamShare) : '—',
          note:
            stats.teamShareMatches > 0
              ? 'of team damage'
              : 'no teammate matches yet',
        },
      ]
    : []
  const milestones: { label: string; mark: ProfileMark }[] = []
  if (stats?.bestWin) milestones.push({ label: 'Best win', mark: stats.bestWin })
  if (stats?.worstLoss)
    milestones.push({ label: 'Worst loss', mark: stats.worstLoss })

  const body = (
    <>
      {loading && <p className="empty-state">Loading profile…</p>}

      {!loading && error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      {!loading && signedIn === false && (
        <div className="profile-signin">
          <h2>Sign in to view this profile</h2>
          <p className="hint">
            This profile belongs to a shared group. Sign in with the account you
            use for Teammaker, and this link brings you back to it.
          </p>
          {signInHref && (
            <button
              type="button"
              className="primary"
              onClick={() => {
                window.location.assign(signInHref)
              }}
            >
              Sign in
            </button>
          )}
        </div>
      )}

      {profile && player && stats && coverage && (
        <>
          {(player.tags.length > 0 || !fullscreen) && (
            <div className="profile-head">
              {!fullscreen && (
                <div className="profile-head-line">
                  <h2>{player.name}</h2>
                  {player.username && (
                    <span className="profile-handle">@{player.username}</span>
                  )}
                  {isYou && <span className="chip good profile-you">You</span>}
                  {player.archived && <span className="chip warn">Archived</span>}
                  <span className="chip">
                    {player.elo} elo · {player.skill}/10
                  </span>
                </div>
              )}
              {player.tags.length > 0 && (
                <div className="profile-tags">
                  {player.tags.map((tag) => (
                    <span key={tag} className="role-chip">
                      {tagLabel(profile.tags, tag)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {stats.matches === 0 ? (
            <p className="empty-state">
              No rated matches yet. Log a match with {player.name} and their
              record, teammates and rivals appear here.
            </p>
          ) : (
            <>
              <div className="profile-stats">
                {tiles.map((tile) => (
                  <div key={tile.label} className="profile-stat">
                    <span>{tile.label}</span>
                    <strong>{tile.value}</strong>
                    <span>{tile.note}</span>
                  </div>
                ))}
              </div>

              <div className="profile-milestones">
                {milestones.map(({ label, mark }) => (
                  <span key={label}>
                    {label} {signed(mark.delta)} · {mark.label} · {when(mark.at)}
                  </span>
                ))}
              </div>

              <div className="profile-body">
                <section className="profile-section">
                  <h3>Elo history</h3>
                  {chart ? (
                    <>
                      <svg
                        className="profile-chart"
                        viewBox={`0 0 ${CHART.width} ${CHART.height}`}
                        role="img"
                        aria-label={`Elo history for ${player.name}: ${values[0]} to ${
                          values[values.length - 1]
                        } across ${plural(values.length, 'rating', 'ratings')}`}
                      >
                        {chart.ticks.map((tick) => (
                          <g key={tick.value}>
                            <line
                              className="profile-chart-grid"
                              x1={CHART.pad.left}
                              x2={CHART.width - CHART.pad.right}
                              y1={tick.y}
                              y2={tick.y}
                            />
                            <text
                              className="profile-chart-label"
                              x={CHART.pad.left - 8}
                              y={tick.y + 3}
                              textAnchor="end"
                            >
                              {tick.value}
                            </text>
                          </g>
                        ))}
                        {chartMarks.map((index) => (
                          <line
                            key={`mark-${index}`}
                            className="profile-chart-grid"
                            x1={chart.x(index)}
                            x2={chart.x(index)}
                            y1={CHART.pad.top}
                            y2={CHART.height - CHART.pad.bottom}
                          />
                        ))}
                        <polyline points={chart.points} />
                        {chartMarks.map((index, position) => (
                          <text
                            key={`label-${index}`}
                            className="profile-chart-label"
                            x={chart.x(index)}
                            y={CHART.height - 5}
                            textAnchor={
                              position === 0
                                ? 'start'
                                : position === lastMark
                                  ? 'end'
                                  : 'middle'
                            }
                          >
                            {index + 1}
                          </text>
                        ))}
                      </svg>
                      <div className="profile-chart-foot">
                        <span>
                          {when(profile.eloSeries[0]?.at ?? 0)} · {values[0]} elo
                        </span>
                        <span>
                          {values[values.length - 1]} elo now · peak{' '}
                          {stats.peakElo}
                        </span>
                      </div>
                    </>
                  ) : (
                    <p className="hint">
                      One rating so far — the chart appears after a second
                      change.
                    </p>
                  )}
                </section>

                <section className="profile-section">
                  <h3>Recent matches</h3>
                  <ul className="profile-matches">
                    {profile.recent.map((entry) => (
                      <li key={`${entry.id}:${entry.kind}`}>
                        <span className="history-when">{when(entry.at)}</span>
                        <span className="history-label">
                          {entry.label}
                          {entry.kind === 'match'
                            ? entry.won
                              ? ' · won'
                              : ' · lost'
                            : ''}
                          {entry.damage !== undefined
                            ? ` · ${entry.damage} dmg`
                            : ''}
                        </span>
                        <span className="history-elo">
                          {entry.eloBefore} → {entry.eloAfter}
                        </span>
                        <span className={entry.delta >= 0 ? 'good' : 'bad'}>
                          {signed(entry.delta)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="profile-section">
                  <h3>Teammates</h3>
                  {profile.teammates.mostCommon.length === 0 ? (
                    <p className="hint">No logged matches with a teammate yet.</p>
                  ) : (
                    <>
                      <ul className="profile-links">
                        {profile.teammates.mostCommon.map((entry) => (
                          <li key={entry.playerId}>
                            <PlayerLink entry={entry} onOpen={onOpenPlayer} />
                            <span className="profile-meta">
                              {teammateLine(entry)}
                            </span>
                          </li>
                        ))}
                      </ul>
                      {(profile.teammates.leastCommon ||
                        profile.teammates.bestDuo) && (
                        <div className="profile-callouts">
                          {profile.teammates.leastCommon && (
                            <p className="hint">
                              Least common teammate:{' '}
                              <PlayerLink
                                entry={profile.teammates.leastCommon}
                                onOpen={onOpenPlayer}
                              />{' '}
                              — {profile.teammates.leastCommon.matches} together
                            </p>
                          )}
                          {profile.teammates.bestDuo && (
                            <p className="hint">
                              Best duo:{' '}
                              <PlayerLink
                                entry={profile.teammates.bestDuo}
                                onOpen={onOpenPlayer}
                              />{' '}
                              — {percent(profile.teammates.bestDuo.winRate)} over{' '}
                              {profile.teammates.bestDuo.matches}
                            </p>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </section>

                <section className="profile-section">
                  <h3>Rivals</h3>
                  {!biggest ? (
                    <p className="hint">No opponents logged yet.</p>
                  ) : (
                    <>
                      <div className="profile-rival">
                        <span className="profile-meta">Biggest 1v1 rival</span>
                        <strong>
                          <PlayerLink entry={biggest} onOpen={onOpenPlayer} />
                        </strong>
                        <span className="profile-meta">
                          {rivalLine(biggest)}
                          {biggest.duels > 0
                            ? ` · ${biggest.duelWins}–${
                                biggest.duels - biggest.duelWins
                              } in two-team duels`
                            : ''}
                        </span>
                        <span className="profile-meta">
                          Damage {biggest.damageFor} for ·{' '}
                          {biggest.damageAgainst} against
                        </span>
                      </div>
                      {otherRivals.length > 0 && (
                        <ul className="profile-links">
                          {otherRivals.map((entry) => (
                            <li key={entry.playerId}>
                              <PlayerLink entry={entry} onOpen={onOpenPlayer} />
                              <span className="profile-meta">
                                {rivalLine(entry)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="profile-callouts">
                        {profile.rivals.toughest &&
                          profile.rivals.toughest.playerId !==
                            biggest.playerId && (
                            <p className="hint">
                              Toughest matchup:{' '}
                              <PlayerLink
                                entry={profile.rivals.toughest}
                                onOpen={onOpenPlayer}
                              />{' '}
                              — {profile.rivals.toughest.winsAgainst} losses to
                              them
                            </p>
                          )}
                        {profile.rivals.favourite &&
                          profile.rivals.favourite.playerId !==
                            biggest.playerId && (
                            <p className="hint">
                              Favourite opponent:{' '}
                              <PlayerLink
                                entry={profile.rivals.favourite}
                                onOpen={onOpenPlayer}
                              />{' '}
                              — {profile.rivals.favourite.winsFor} wins over them
                            </p>
                          )}
                      </div>
                    </>
                  )}
                </section>
              </div>
            </>
          )}

          <p className="profile-footnote">
            Calculated from this group&apos;s match log (
            {plural(coverage.logMatches, 'match', 'matches')} kept).
            {coverage.foldedEvents > 0
              ? ` Includes ${plural(
                  coverage.foldedEvents,
                  'entry',
                  'entries',
                )} from before the log was trimmed.`
              : ''}
            {hidden > 0
              ? ` ${plural(hidden, 'entry', 'entries')} trimmed before profiles existed and cannot be counted.`
              : ''}
          </p>
        </>
      )}
    </>
  )

  if (fullscreen) {
    return (
      <div
        className="profile-fullscreen"
        role="dialog"
        aria-modal="true"
        aria-label={player ? `${player.name} profile` : 'Player profile'}
      >
        <div className="profile-page">
          <div className="profile-topbar">
            <button
              ref={backButton}
              type="button"
              className="primary back-to-roster"
              onClick={onClose}
            >
              <span aria-hidden="true">←</span> Back to roster
            </button>
            <div className="profile-topbar-id">
              <strong>{player?.name ?? 'Player profile'}</strong>
              {player?.username && (
                <span className="profile-handle">@{player.username}</span>
              )}
              {groupName && (
                <span className="profile-topbar-group">{groupName}</span>
              )}
              {isYou && <span className="chip good profile-you">You</span>}
              {player?.archived && <span className="chip warn">Archived</span>}
              {player && <span className="chip">{player.elo} elo</span>}
            </div>
            <div className="profile-copy">
              <button
                type="button"
                className="quiet"
                onClick={() => void copyLink()}
              >
                Copy link
              </button>
              {copyNote && (
                <span className="profile-copy-note" role="status">
                  {copyNote}
                </span>
              )}
            </div>
          </div>

          {body}
        </div>
      </div>
    )
  }

  return (
    <div
      className="dialog-backdrop profile-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={player ? `${player.name} profile` : 'Player profile'}
    >
      <div className="dialog profile-dialog">
        {body}

        <div className="dialog-actions">
          <button type="button" className="quiet" onClick={onClose}>
            Close
          </button>
          {onFullscreen && (
            <button
              type="button"
              className="quiet push-right"
              onClick={onFullscreen}
            >
              Fullscreen
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
