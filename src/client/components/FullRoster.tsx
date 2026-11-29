import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { tagLabel } from '../../shared/roles'
import type { GroupTag, Player } from '../../shared/types'
import {
  FIELD_LABELS,
  ROSTER_FIELDS,
  orderPlayers,
  readRosterView,
  reconcileOrder,
  writeRosterView,
  type RosterDensity,
  type RosterField,
  type RosterSort,
  type RosterView,
} from '../rosterView'

type Props = {
  groupId: string
  groupName: string
  players: Player[]
  tags: GroupTag[]
  /** The device's local sit-out set for this group. */
  sitOutIds: string[]
  onToggleSit: (id: string) => void
  /** The custom team a player sits on, or null when unassigned. */
  assignedTeam?: (id: string) => number | null
  teamCount?: number
  onAssignPlayer?: (id: string, teamIndex: number | null) => void
  /** Opens a player's profile from their name; absent in device-only groups. */
  onOpenProfile?: (id: string) => void
  /** A profile dialog is layered over this view, so Escape belongs to it. */
  profileOpen?: boolean
  onClose: () => void
}

const sortLabel: Record<RosterSort, string> = {
  rank: 'Rank',
  elo: 'Elo',
  name: 'Name',
  custom: 'Custom order',
}

/**
 * A full-page grid over the roster. It is an information view: the sidebar
 * still owns editing, while this view remembers which details and order each
 * group prefers on this device.
 */
export function FullRoster({
  groupId,
  groupName,
  players,
  tags,
  sitOutIds,
  onToggleSit,
  assignedTeam,
  teamCount = 0,
  onAssignPlayer,
  onOpenProfile,
  profileOpen = false,
  onClose,
}: Props) {
  const [view, setView] = useState<RosterView>(() => readRosterView(groupId))
  const [dragId, setDragId] = useState<string | null>(null)
  const [notice, setNotice] = useState('')
  const closeRef = useRef<HTMLButtonElement>(null)
  const close = useRef(onClose)
  close.current = onClose
  const overlaid = useRef(profileOpen)
  overlaid.current = profileOpen

  const sitting = useMemo(() => new Set(sitOutIds), [sitOutIds])
  const rankById = useMemo(
    () =>
      new Map(
        [...players]
          .sort((a, b) => b.elo - a.elo)
          .map((player, index) => [player.id, index + 1] as const),
      ),
    [players],
  )

  useEffect(() => {
    setView(readRosterView(groupId))
  }, [groupId])

  useEffect(() => {
    writeRosterView(groupId, view)
  }, [groupId, view])

  // The view owns the whole screen while it is open.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    const onKey = (event: KeyboardEvent) => {
      // Escape closes the profile dialog while it is open over this view.
      if (event.key === 'Escape' && !overlaid.current) {
        event.preventDefault()
        close.current()
      }
    }
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    closeRef.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      previous?.focus?.()
    }
  }, [])

  const ordered = useMemo(
    () => orderPlayers(players, view, rankById),
    [players, view, rankById],
  )
  const shownFields = useMemo(
    () => ROSTER_FIELDS.filter((field) => view.fields.includes(field)),
    [view.fields],
  )
  const customOrder = view.sort === 'custom'

  const toggleField = (field: RosterField) => {
    setView((current) => ({
      ...current,
      fields: current.fields.includes(field)
        ? current.fields.filter((entry) => entry !== field)
        : ROSTER_FIELDS.filter(
            (entry) => entry === field || current.fields.includes(entry),
          ),
    }))
  }

  /**
   * Custom order only: dropping above the source places the card before the
   * target, and dropping below places it after, so a drag lands where it looks
   * like it will.
   */
  const moveOnto = (id: string, targetId: string) => {
    if (!id || id === targetId) return
    setView((current) => {
      const order = reconcileOrder(
        current.order,
        players.map((player) => player.id),
      )
      const from = order.indexOf(id)
      const to = order.indexOf(targetId)
      if (from < 0 || to < 0) return current
      const [moved] = order.splice(from, 1)
      if (!moved) return current
      const targetIndex = order.indexOf(targetId)
      order.splice(from < to ? targetIndex + 1 : targetIndex, 0, moved)
      return { ...current, sort: 'custom', order }
    })
    const moved = players.find((player) => player.id === id)
    const target = players.find((player) => player.id === targetId)
    if (moved && target)
      setNotice(`${moved.name} moved next to ${target.name}.`)
  }

  const moveBy = (id: string, delta: number) => {
    setView((current) => {
      const order = reconcileOrder(
        current.order,
        players.map((player) => player.id),
      )
      const from = order.indexOf(id)
      const to = from + delta
      if (from < 0 || to < 0 || to >= order.length) return current
      const [moved] = order.splice(from, 1)
      if (!moved) return current
      order.splice(to, 0, moved)
      return { ...current, sort: 'custom', order }
    })
    const moved = players.find((player) => player.id === id)
    if (moved)
      setNotice(
        `${moved.name} moved ${delta < 0 ? 'earlier' : 'later'} in the order.`,
      )
  }

  const dragStart = (event: DragEvent<HTMLElement>, id: string) => {
    if (!customOrder) return
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', id)
    setDragId(id)
  }

  const dropOn = (event: DragEvent<HTMLElement>, targetId: string) => {
    if (!customOrder) return
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain') || dragId
    if (id) moveOnto(id, targetId)
    setDragId(null)
  }

  return (
    <div
      className="full-roster"
      role="dialog"
      aria-modal="true"
      aria-label={`${groupName} roster`}
    >
      <div className="full-roster-page">
        <div className="full-roster-topbar">
          <button
            ref={closeRef}
            type="button"
            className="primary back-to-roster"
            onClick={onClose}
          >
            <span aria-hidden="true">←</span> Back to roster
          </button>
          <div className="full-roster-title">
            <strong>{groupName}</strong>
            <span>
              {players.length} {players.length === 1 ? 'player' : 'players'}
            </span>
          </div>
        </div>

        <div className="full-roster-toolbar">
          <div className="roster-field-toggles" role="group" aria-label="Visible details">
            {ROSTER_FIELDS.map((field) => (
              <button
                key={field}
                type="button"
                className={`chip roster-field-toggle${
                  view.fields.includes(field) ? ' on' : ''
                }`}
                aria-pressed={view.fields.includes(field)}
                onClick={() => toggleField(field)}
              >
                {FIELD_LABELS[field]}
              </button>
            ))}
          </div>
          <div className="full-roster-selects">
            <label className="full-roster-select">
              <span>Density</span>
              <select
                className="input"
                value={view.density}
                onChange={(event) =>
                  setView((current) => ({
                    ...current,
                    density: event.target.value as RosterDensity,
                  }))
                }
              >
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact</option>
              </select>
            </label>
            <label className="full-roster-select">
              <span>Sort</span>
              <select
                className="input"
                value={view.sort}
                onChange={(event) =>
                  setView((current) => ({
                    ...current,
                    sort: event.target.value as RosterSort,
                    order: reconcileOrder(
                      current.order,
                      players.map((player) => player.id),
                    ),
                  }))
                }
              >
                {(Object.keys(sortLabel) as RosterSort[]).map((sort) => (
                  <option key={sort} value={sort}>
                    {sortLabel[sort]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <p className="full-roster-hint">
          {customOrder
            ? 'Drag a card to reorder it, or use the arrows. This order is kept for this group on this device.'
            : 'Name is always shown. Choose the details each card should include.'}
        </p>
        <p className="sr-only" role="status">
          {notice}
        </p>

        {players.length === 0 ? (
          <p className="empty-state">This group has no players yet.</p>
        ) : (
          <div
            className={`roster-grid roster-grid--${view.density}${
              customOrder ? ' reorderable' : ''
            }`}
          >
            {ordered.map((player, index) => {
              const isSitting = sitting.has(player.id)
              const team = assignedTeam?.(player.id) ?? null
              return (
                <article
                  key={player.id}
                  className={`roster-card${isSitting ? ' benched' : ''}${
                    dragId === player.id ? ' dragging' : ''
                  }`}
                  draggable={customOrder}
                  onDragStart={(event) => dragStart(event, player.id)}
                  onDragEnd={() => setDragId(null)}
                  onDragOver={(event) => {
                    if (!customOrder) return
                    event.preventDefault()
                    event.dataTransfer.dropEffect = 'move'
                  }}
                  onDrop={(event) => dropOn(event, player.id)}
                >
                  <header className="roster-card-head">
                    <h3>
                      {onOpenProfile ? (
                        <button
                          type="button"
                          className="roster-card-name"
                          title={`Open ${player.name}'s profile`}
                          onClick={() => onOpenProfile(player.id)}
                        >
                          {player.name}
                        </button>
                      ) : (
                        player.name
                      )}
                    </h3>
                    {customOrder && (
                      <span
                        className="roster-card-grip"
                        aria-hidden="true"
                        title="Drag to reorder"
                      >
                        ⠿
                      </span>
                    )}
                    {team !== null && (
                      <span className="chip good">Team {team + 1}</span>
                    )}
                    {isSitting && <span className="chip warn">Sitting out</span>}
                    {customOrder && (
                      <span className="roster-card-order">
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Move ${player.name} earlier`}
                          disabled={index === 0}
                          onClick={() => moveBy(player.id, -1)}
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="icon-button"
                          aria-label={`Move ${player.name} later`}
                          disabled={index === ordered.length - 1}
                          onClick={() => moveBy(player.id, 1)}
                        >
                          ↓
                        </button>
                      </span>
                    )}
                  </header>

                  <dl className="roster-card-fields">
                    {shownFields.includes('username') && (
                      <div>
                        <dt>Username</dt>
                        <dd>
                          {player.username ? `@${player.username}` : '—'}
                        </dd>
                      </div>
                    )}
                    {shownFields.includes('emails') && (
                      <div>
                        <dt>Email</dt>
                        <dd>
                          {(player.emails ?? []).length > 0
                            ? (player.emails ?? []).join(' · ')
                            : '—'}
                        </dd>
                      </div>
                    )}
                    {shownFields.includes('elo') && (
                      <div>
                        <dt>Elo</dt>
                        <dd>{player.elo}</dd>
                      </div>
                    )}
                    {shownFields.includes('rank') && (
                      <div>
                        <dt>Rank</dt>
                        <dd>#{rankById.get(player.id)}</dd>
                      </div>
                    )}
                    {shownFields.includes('team') && (
                      <div>
                        <dt>Team</dt>
                        <dd>
                          {onAssignPlayer ? (
                            <select
                              className="input assign-select"
                              aria-label={`Assign ${player.name} to a team`}
                              value={team === null ? '' : String(team)}
                              onChange={(event) =>
                                onAssignPlayer(
                                  player.id,
                                  event.target.value === ''
                                    ? null
                                    : Number(event.target.value),
                                )
                              }
                            >
                              <option value="">Unassigned</option>
                              {Array.from(
                                { length: teamCount },
                                (_, index) => (
                                  <option key={index} value={index}>
                                    Team {index + 1}
                                  </option>
                                ),
                              )}
                            </select>
                          ) : team === null ? (
                            'Unassigned'
                          ) : (
                            `Team ${team + 1}`
                          )}
                        </dd>
                      </div>
                    )}
                    {shownFields.includes('tags') && (
                      <div>
                        <dt>Tags</dt>
                        <dd className="roster-card-tags">
                          {player.tags.length > 0
                            ? player.tags.map((tag) => (
                                <span key={tag} className="role-chip">
                                  {tagLabel(tags, tag)}
                                </span>
                              ))
                            : '—'}
                        </dd>
                      </div>
                    )}
                  </dl>

                  {shownFields.includes('sitOut') && (
                    <button
                      type="button"
                      className="sit-toggle"
                      aria-pressed={isSitting}
                      title={
                        isSitting
                          ? `${player.name} is sitting out on this device — bring them back in`
                          : `Sit ${player.name} out of this round on this device`
                      }
                      onClick={() => onToggleSit(player.id)}
                    >
                      <span className="sit-dot" aria-hidden="true" />
                      {isSitting ? 'Out' : 'Sit out'}
                    </button>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
