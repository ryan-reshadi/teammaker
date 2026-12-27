import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  projectedElo,
  skillFromElo,
  type RatingEventView,
} from '../../shared/elo'
import {
  playerHistory,
  sparklinePoints,
  type PlayerHistoryEntry,
} from '../../shared/history'
import { tagLabel } from '../../shared/roles'
import type { GroupTag, Player } from '../../shared/types'
import { readAddFormFolded, writeAddFormFolded } from '../localState'
import {
  EMPTY_FILTER,
  SORT_LABELS,
  filterActive,
  filterPlayers,
  orderPlayers,
  readRosterView,
  reconcileOrder,
  writeRosterSort,
  type RosterFilter,
  type RosterSort,
  type RosterView,
} from '../rosterView'
import type { PlayerDraft, PlayerPatch } from '../store'
import { ChevronsIcon, GridIcon, PersonIcon } from './Icons'
import { RolePicker } from './RolePicker'
import { Select } from './Select'
import { SkillPicker } from './SkillPicker'

type Props = {
  groupId: string
  /** Bumped when the full roster closes, so a reorder made there shows here. */
  viewRevision: number
  players: Player[]
  events: RatingEventView[]
  /** The player's whole kept history, fetched when their panel opens. */
  onHistory?: (playerId: string) => Promise<PlayerHistoryEntry[]>
  kFactor: number
  tags: GroupTag[]
  /** The device's local sit-out set for this group. */
  sitOutIds: string[]
  /** Placards folded down on this device. */
  collapsedIds: string[]
  onToggleCollapse: (id: string) => void
  onCollapseAll: () => void
  onExpandAll: () => void
  onOpenFullRoster: () => void
  onOpenArchive?: () => void
  /** True while the builder is in custom mode and players can be placed. */
  assignable?: boolean
  assignedTeam?: (id: string) => number | null
  teamCount?: number
  onAssignPlayer?: (id: string, teamIndex: number | null) => void
  onStartDrag?: (event: React.PointerEvent<Element>, player: Player) => void
  /**
   * Press handling for the placement card's body: one press taps the player up
   * or lifts into a drag.
   */
  onArmDrag?: (event: React.PointerEvent<Element>, player: Player) => void
  /** A keyboard activation of the card, which no pointer press reaches. */
  onArmPlayer?: (id: string) => void
  /** The picked player whose team is about to be chosen. */
  armedId?: string | null
  /** The roster itself is the unassign drop zone for a drag in progress. */
  dropActive?: boolean
  suggestions: string[]
  canEdit: boolean
  onAdd: (drafts: PlayerDraft[]) => Promise<boolean>
  onUpdate: (id: string, patch: PlayerPatch) => Promise<boolean | void>
  onRemove: (id: string) => Promise<void>
  onToggleSit: (id: string) => void
  /** Connects an email to this player; false means the server refused it. */
  onConnectEmail: (id: string, email: string) => Promise<boolean>
  onDisconnectEmail: (id: string, email: string) => Promise<void>
  /** Opens a player's profile from their name; absent in device-only groups. */
  onOpenProfile?: (id: string) => void
  /** Players this account is connected to, for the "You" chip. */
  connectedIds?: string[]
}

const parseNames = (text: string) =>
  text
    .split(/[\n,]+/)
    .map((name) => name.trim())
    .filter(Boolean)

export function Roster({
  groupId,
  viewRevision,
  players,
  events,
  onHistory,
  kFactor,
  tags,
  sitOutIds,
  collapsedIds,
  onToggleCollapse,
  onCollapseAll,
  onExpandAll,
  onOpenFullRoster,
  onOpenArchive,
  assignable = false,
  assignedTeam,
  teamCount = 0,
  onAssignPlayer,
  onStartDrag,
  onArmDrag,
  onArmPlayer,
  armedId = null,
  dropActive = false,
  suggestions,
  canEdit,
  onAdd,
  onUpdate,
  onRemove,
  onToggleSit,
  onConnectEmail,
  onDisconnectEmail,
  onOpenProfile,
  connectedIds = [],
}: Props) {
  const [draftName, setDraftName] = useState('')
  const [draftUsername, setDraftUsername] = useState('')
  const [draftSkill, setDraftSkill] = useState(5)
  const [draftTags, setDraftTags] = useState<string[]>([])
  const [roleEditor, setRoleEditor] = useState<string | null>(null)
  const [eloEditor, setEloEditor] = useState<string | null>(null)
  const [eloDraft, setEloDraft] = useState('')
  const [originalElo, setOriginalElo] = useState(0)
  const [pendingElo, setPendingElo] = useState<{ id: string; elo: number } | null>(null)
  const [invalidElo, setInvalidElo] = useState<string | null>(null)
  const [bulk, setBulk] = useState(false)
  const [bulkText, setBulkText] = useState('')
  const [adding, setAdding] = useState(false)
  const names = parseNames(bulkText)
  const remaining = Math.max(0, 200 - players.length)
  const tooLong = names.findIndex((name) => name.length > 40)
  const bulkError = names.length > 50
    ? `You pasted ${names.length} names. Add up to 50 at a time.`
    : names.length > remaining
      ? `Only ${remaining} of 200 roster spots left.`
      : tooLong >= 0 ? `Name ${tooLong + 1} exceeds 40 characters.` : ''
  const [editing, setEditing] = useState<{
    id: string
    name: string
    username: string
    originalName: string
    originalUsername: string
  } | null>(null)
  const [savingDetails, setSavingDetails] = useState(false)
  const [historyFor, setHistoryFor] = useState<string | null>(null)
  const [historyLoaded, setHistoryLoaded] = useState<{
    id: string
    entries: PlayerHistoryEntry[]
  } | null>(null)

  const toggleHistory = (id: string) =>
    setHistoryFor(historyFor === id ? null : id)

  /**
   * The open panel asks the server for the player's whole history: the match
   * list is paged now, so the loaded window is not the whole story. It asks
   * again when the log grows, so a new match reaches the sparkline.
   */
  useEffect(() => {
    if (!onHistory || historyFor === null) return
    let live = true
    void onHistory(historyFor)
      .then((entries) => live && setHistoryLoaded({ id: historyFor, entries }))
      .catch(() => live && setHistoryLoaded({ id: historyFor, entries: [] }))
    return () => {
      live = false
    }
  }, [onHistory, historyFor, events.length])
  const [emailDraft, setEmailDraft] = useState('')
  const [view, setView] = useState<RosterView>(() => readRosterView(groupId))
  const [filter, setFilter] = useState<RosterFilter>(EMPTY_FILTER)
  const [addFolded, setAddFolded] = useState(() => readAddFormFolded(groupId))
  const filterId = useId()
  const addFormId = useId()

  const sitting = new Set(sitOutIds)
  const folded = new Set(collapsedIds)
  const allFolded =
    players.length > 0 && players.every((player) => folded.has(player.id))
  // #1 is the highest elo. Equal elos keep their roster order, so every player
  // still gets their own number, and a filter never renumbers anyone.
  const rankById = useMemo(
    () =>
      new Map(
        [...players]
          .sort((a, b) => b.elo - a.elo)
          .map((player, index) => [player.id, index + 1] as const),
      ),
    [players],
  )
  const total = players.reduce((sum, player) => sum + player.elo, 0)
  const benched = players.filter((player) => sitting.has(player.id)).length
  const average = players.length ? Math.round(total / players.length) : 0

  // Sort and custom order are shared with the full roster, so both views
  // always describe the roster the same way.
  useEffect(() => {
    setView(readRosterView(groupId))
  }, [groupId, viewRevision])

  // The add-player fold is a per-group preference, like the folded placards.
  useEffect(() => {
    setAddFolded(readAddFormFolded(groupId))
  }, [groupId])

  const toggleAddForm = () => {
    const next = !addFolded
    setAddFolded(next)
    writeAddFormFolded(groupId, next)
  }

  const ordered = useMemo(
    () => orderPlayers(players, view, rankById),
    [players, view, rankById],
  )
  const visible = useMemo(
    () => filterPlayers(ordered, filter, { tags, sitOutIds }),
    [ordered, filter, tags, sitOutIds],
  )
  const narrowed = filterActive(filter)

  /** Sorting also saves the reconciled order, so Custom starts from what is on screen. */
  const chooseSort = (sort: RosterSort) => {
    const order = reconcileOrder(
      view.order,
      players.map((player) => player.id),
    )
    setView({ ...view, sort, order })
    writeRosterSort(groupId, sort, order)
  }

  const toggleTag = (id: string) =>
    setFilter((current) => ({
      ...current,
      tagIds: current.tagIds.includes(id)
        ? current.tagIds.filter((entry) => entry !== id)
        : [...current.tagIds, id],
    }))

  const rows = useRef(new Map<string, HTMLLIElement>())
  const heightsBefore = useRef(new Map<string, number>())
  const lastCollapsed = useRef<string[]>(collapsedIds)

  /** Records a row's height so its fold can ease from there instead of jumping. */
  const rememberHeight = (id: string) => {
    const row = rows.current.get(id)
    if (row) heightsBefore.current.set(id, row.getBoundingClientRect().height)
  }

  /** The panel head folds or unfolds every placard; remember them all first. */
  const toggleAll = () => {
    for (const [id, row] of rows.current) {
      heightsBefore.current.set(id, row.getBoundingClientRect().height)
    }
    if (allFolded) onExpandAll()
    else onCollapseAll()
  }

  // Folding swaps one placard layout for another, so there is no height to
  // transition in CSS. Ease the row from the height it had a moment ago to the
  // height it has now and let the new contents fade and settle in; rows out of
  // view are left alone because nobody can see them move.
  useLayoutEffect(() => {
    const changed = lastCollapsed.current !== collapsedIds
    lastCollapsed.current = collapsedIds
    const before = heightsBefore.current
    heightsBefore.current = new Map()
    if (!changed) return
    // Older engines have no Web Animations; the placard still folds, it just
    // swaps instantly instead of easing.
    if (
      typeof Element === 'undefined' ||
      typeof Element.prototype.animate !== 'function'
    )
      return
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    const ease = 'cubic-bezier(0.22, 0.61, 0.36, 1)'
    for (const [id, row] of rows.current) {
      const from = before.get(id)
      if (from === undefined) continue
      const rect = row.getBoundingClientRect()
      if (Math.abs(rect.height - from) < 2) continue
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue
      row.animate(
        [
          { height: `${from}px`, overflow: 'hidden' },
          { height: `${rect.height}px`, overflow: 'hidden' },
        ],
        { duration: 220, easing: ease },
      )
      row
        .querySelector('.collapse-toggle')
        ?.animate(
          [
            { opacity: 0, transform: 'rotate(-45deg) scale(0.85)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 200, easing: ease, fill: 'backwards' },
        )
      // The name line leads, then the rating and the footer follow it in.
      row
        .querySelectorAll(
          '.player-compact, .player-main, .player-rating, .player-foot',
        )
        .forEach((block, index) => {
          block.animate(
            [
              { opacity: 0, transform: 'translateY(-4px)' },
              { opacity: 1, transform: 'none' },
            ],
            {
              duration: 190,
              delay: index * 16,
              easing: ease,
              fill: 'backwards',
            },
          )
        })
    }
  }, [collapsedIds])

  // Sorting or narrowing the list moves cards; the browser would jump them to
  // their new slot, so each row is eased from where it was. A row the filter
  // just revealed settles in with a short stagger instead. Both are skipped
  // when a fold is what changed, since the fold already animates that move,
  // and when the reader asked for less motion.
  const layouts = useRef(new Map<string, number>())
  const flipKey = visible.map((player) => player.id).join('|')
  const lastFlipKey = useRef(flipKey)
  const lastFoldedIds = useRef(collapsedIds)
  const measured = useRef(false)

  useLayoutEffect(() => {
    const before = layouts.current
    const next = new Map<string, number>()
    for (const [id, row] of rows.current)
      next.set(id, row.getBoundingClientRect().top)
    const changed = lastFlipKey.current !== flipKey
    const foldedChanged = lastFoldedIds.current !== collapsedIds
    lastFlipKey.current = flipKey
    lastFoldedIds.current = collapsedIds
    layouts.current = next
    // The first pass only records where every row lives.
    const first = !measured.current
    measured.current = true
    if (!changed || foldedChanged || first) return
    // Older engines have no Web Animations; the list still reorders, it just
    // lands instantly instead of easing.
    if (
      typeof Element === 'undefined' ||
      typeof Element.prototype.animate !== 'function'
    )
      return
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) return
    const ease = 'cubic-bezier(0.22, 0.61, 0.36, 1)'
    let entering = 0
    for (const player of visible) {
      const row = rows.current.get(player.id)
      if (!row) continue
      const top = next.get(player.id)
      const from = before.get(player.id)
      if (from === undefined || top === undefined) {
        row.animate(
          [
            { opacity: 0, transform: 'translateY(-6px)' },
            { opacity: 1, transform: 'none' },
          ],
          {
            duration: 200,
            delay: Math.min(entering++, 6) * 18,
            easing: ease,
            fill: 'backwards',
          },
        )
        continue
      }
      const delta = from - top
      if (Math.abs(delta) < 2) continue
      row.animate(
        [{ transform: `translateY(${delta}px)` }, { transform: 'none' }],
        { duration: 240, easing: ease },
      )
    }
  }, [flipKey, collapsedIds, visible])

  const add = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canEdit || adding || !remaining) return
    const name = draftName.trim()
    if (!name) return
    const username = draftUsername.trim()
    setAdding(true)
    try {
      if (await onAdd([{ name, username, skill: draftSkill, tags: draftTags }])) {
        setDraftName('')
        setDraftUsername('')
        setDraftTags([])
      }
    } finally {
      setAdding(false)
    }
  }

  const addBulk = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!canEdit || adding || !names.length || bulkError) return
    setAdding(true)
    try {
      if (await onAdd(names.map((name) => ({ name, skill: 5 })))) {
        setBulkText('')
        setBulk(false)
      }
    } finally {
      setAdding(false)
    }
  }

  /** Details only: the patch carries no rating, so elo and the log stay put. */
  const commitDetails = async (player: Player) => {
    if (editing?.id !== player.id || !canEdit || savingDetails) return
    const name = editing.name.trim()
    const username = editing.username.trim()
    if (!name) return
    const patch: PlayerPatch = {}
    if (name !== editing.originalName && name !== player.name) patch.name = name
    if (username !== editing.originalUsername && username !== (player.username ?? '')) patch.username = username
    if ((patch.name && player.name !== editing.originalName) ||
        (patch.username !== undefined && (player.username ?? '') !== editing.originalUsername)) {
      if (!window.confirm(`Saved details changed to “${player.name}” (${player.username || 'no username'}). Apply your edits to the changed fields?`)) return
    }
    setSavingDetails(true)
    try {
      if (!Object.keys(patch).length || (await onUpdate(player.id, patch)) !== false)
        setEditing((draft) => draft?.id === player.id ? null : draft)
    } finally {
      setSavingDetails(false)
    }
  }

  const editorKeyDown = (player: Player) => (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitDetails(player)
    }
    if (event.key === 'Escape') setEditing(null)
  }

  /** The row's Edit action; a player's name opens their profile instead. */
  const openDetails = (player: Player) => {
    setEmailDraft('')
    setEditing({
      id: player.id,
      originalName: player.name,
      originalUsername: player.username ?? '',
      name: player.name,
      username: player.username ?? '',
    })
  }

  const openElo = (player: Player) => {
    if (!canEdit) return
    setInvalidElo(null)
    setOriginalElo(player.elo)
    setEloDraft(player.elo ? String(player.elo) : '')
    setEloEditor(player.id)
  }

  const applyElo = async (id: string, elo: number) => {
    if ((await onUpdate(id, { elo })) === false) setPendingElo({ id, elo })
    else setPendingElo((draft) => draft?.id === id ? null : draft)
  }

  const commitElo = (player: Player) => {
    if (!canEdit) return
    setEloEditor(null)
    if (!eloDraft.trim()) return
    const elo = Number(eloDraft)
    if (!Number.isInteger(elo) || elo < 100 || elo > 1000) {
      setInvalidElo(player.id)
      return
    }
    if (elo === originalElo || elo === player.elo) return
    if (player.elo !== originalElo) setPendingElo({ id: player.id, elo })
    else void applyElo(player.id, elo)
  }

  return (
    <section
      className={`panel roster${dropActive ? ' drop-target' : ''}`}
      aria-labelledby="roster-title"
      data-drop-kind={assignable ? 'roster' : undefined}
    >
      <div className="panel-head">
        <div>
          <h2 id="roster-title">Roster</h2>
          <p className="sub">
            <strong>{players.length}</strong> {players.length === 1 ? 'player' : 'players'} ·{' '}
            <strong>{total}</strong> total elo · avg <strong>{average}</strong>
            {benched > 0 && <> · {benched} unavailable</>}
          </p>
        </div>
        <div className="panel-head-actions">
          <button
            type="button"
            className="tool-button tool-button--solid tool-button--sm view-roster"
            onClick={onOpenFullRoster}
            disabled={players.length === 0}
          >
            <GridIcon />
            <span>View full roster</span>
          </button>
          {players.length > 0 && (
            <button
              type="button"
              className="tool-button tool-button--solid tool-button--sm collapse-all"
              onClick={toggleAll}
              data-folded={allFolded}
            >
              <ChevronsIcon />
              <span>{allFolded ? 'Uncollapse all' : 'Collapse all'}</span>
            </button>
          )}
          {canEdit && onOpenArchive && (
            <button type="button" className="quiet" aria-haspopup="dialog" onClick={onOpenArchive}>
              Player archive
            </button>
          )}
          {!canEdit && <span className="chip">View only</span>}
        </div>
      </div>

      {players.length > 0 && (
        <>
          <div className="roster-tools">
            <div className="roster-filter-field">
              <label className="sr-only" htmlFor={filterId}>
                Filter players by name, username or tag
              </label>
              <input
                id={filterId}
                type="search"
                className="input roster-filter-input"
                placeholder="Filter players…"
                value={filter.query}
                autoComplete="off"
                spellCheck={false}
                onChange={(event) =>
                  setFilter((current) => ({
                    ...current,
                    query: event.target.value,
                  }))
                }
                onKeyDown={(event) => {
                  if (event.key === 'Escape' && filter.query) {
                    event.preventDefault()
                    setFilter((current) => ({ ...current, query: '' }))
                  }
                }}
              />
            </div>
            <label className="roster-sort">
              <span className="roster-sort-label">Sort</span>
              <Select
                className="input roster-sort-select"
                value={view.sort}
                onChange={(event) =>
                  chooseSort(event.target.value as RosterSort)
                }
              >
                {(Object.keys(SORT_LABELS) as RosterSort[]).map((sort) => (
                  <option key={sort} value={sort}>
                    {SORT_LABELS[sort]}
                  </option>
                ))}
              </Select>
            </label>
          </div>

          {(tags.length > 0 || sitOutIds.length > 0) && (
            <div
              className="roster-filter-chips"
              role="group"
              aria-label="Filter the roster"
            >
              {tags.map((tag) => (
                <button
                  key={tag.id}
                  type="button"
                  className="chip roster-filter-chip"
                  aria-pressed={filter.tagIds.includes(tag.id)}
                  onClick={() => toggleTag(tag.id)}
                >
                  {tag.label}
                </button>
              ))}
              {sitOutIds.length > 0 && (
                <button
                  type="button"
                  className="chip roster-filter-chip"
                  aria-pressed={filter.sittingOnly}
                  onClick={() =>
                    setFilter((current) => ({
                      ...current,
                      sittingOnly: !current.sittingOnly,
                    }))
                  }
                >
                  Unavailable
                </button>
              )}
            </div>
          )}

          {view.sort === 'custom' && (
            <p className="roster-sort-hint">
              Custom order · reorder players in the full roster
            </p>
          )}

          {narrowed && (
            <div className="roster-filter-status">
              <span role="status">
                Showing <strong>{visible.length}</strong> of {players.length}
              </span>
              <button
                type="button"
                className="quiet"
                onClick={() => setFilter(EMPTY_FILTER)}
              >
                Clear filters
              </button>
            </div>
          )}
        </>
      )}

      {canEdit && (
        <>
          {/* The add-player controls fold away as one row, so a long roster can
              start at the list. */}
          <div className="add-player-head">
            <button
              type="button"
              className="add-player-toggle"
              aria-expanded={!addFolded}
              aria-controls={addFormId}
              aria-label={
                addFolded ? 'Show the add player form' : 'Hide the add player form'
              }
              title={
                addFolded ? 'Show the add player form' : 'Hide the add player form'
              }
              onClick={toggleAddForm}
            >
              <span className="add-player-chevron" aria-hidden="true">
                {addFolded ? '▸' : '▾'}
              </span>
              <span>Add a player</span>
            </button>
          </div>
          <fieldset className="add-player-body" id={addFormId} hidden={addFolded}
            disabled={adding} aria-busy={adding} aria-label="Add players">
            {!remaining && <p role="status">Roster full (200 players).</p>}
            <form className="add-form" onSubmit={add}>
              <input
                className="input"
                value={draftName}
                maxLength={40}
                placeholder="Add a player…"
                aria-label="New player name"
                onChange={(event) => setDraftName(event.target.value)}
              />
              <input
                className="input"
                value={draftUsername}
                maxLength={32}
                placeholder="Username (optional)…"
                aria-label="New player username"
                onChange={(event) => setDraftUsername(event.target.value)}
              />
              <div className="add-row">
                <SkillPicker
                  value={draftSkill}
                  onChange={setDraftSkill}
                  label="Starting rating for the new player"
                />
                <button
                  className="primary"
                  disabled={!draftName.trim() || players.length >= 200}
                >
                  Add
                </button>
              </div>
              {tags.length > 0 && (
                <div className="draft-roles">
                  <span className="draft-roles-label">
                    Tags for the new player
                  </span>
                  <RolePicker
                    tags={tags}
                    value={draftTags}
                    onChange={setDraftTags}
                    label="Tags for the new player"
                  />
                </div>
              )}
            </form>

            {bulk ? (
              <form className="bulk-form" onSubmit={addBulk}>
                <label htmlFor="bulk-names">
                  Add up to 50 names, one per line or separated by commas.
                  Everyone starts at 5.
                </label>
                <textarea
                  id="bulk-names"
                  aria-invalid={Boolean(bulkError)}
                  aria-describedby={bulkError ? 'bulk-error' : undefined}
                  rows={4}
                  value={bulkText}
                  onChange={(event) => setBulkText(event.target.value)}
                />
                {bulkError && <span id="bulk-error" role="alert">{bulkError}</span>}
                <div className="bulk-actions">
                  <button
                    className="primary"
                    disabled={!names.length || Boolean(bulkError)}
                  >
                    Add {names.length || ''} {names.length === 1 ? 'player' : 'players'}
                  </button>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => {
                      setBulk(false)
                      setBulkText('')
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                className="buried-link"
                onClick={() => setBulk(true)}
              >
                Add several at once
              </button>
            )}
          </fieldset>
        </>
      )}

      {players.length === 0 ? (
        <p className="empty-state">
          {canEdit
            ? 'Add your players and rate each one from 1 to 10. That rating seeds their elo (100 points a point); matches tune it from there.'
            : 'This group has no players yet. Someone with edit access can add them.'}
        </p>
      ) : visible.length === 0 ? (
        // The count and its Clear filters sit right above this line.
        <p className="roster-no-matches">No players match these filters.</p>
      ) : (
        <ul className="player-list">
          {visible.map((player) => {
            const band = player.elo === 0 ? 0 : skillFromElo(player.elo)
            // Only the open panel shows history; computing it for every row on
            // every render made typing in the add form janky on a large roster.
            const history =
              historyFor === player.id
                ? historyLoaded?.id === player.id
                  ? historyLoaded.entries
                  : playerHistory(events, player.id)
                : []
            const trend =
              history.length > 0
                ? [history[0]!.eloBefore, ...history.map((entry) => entry.eloAfter)]
                : [player.elo]
            const isSitting = sitting.has(player.id)
            const isFolded = folded.has(player.id)
            const team = assignedTeam?.(player.id) ?? null
            const rank = rankById.get(player.id)!
            // In custom mode the placard is a placement surface: the body taps
            // the player up and the same press can lift into a drag. The editing
            // controls stand down, so the body earns the whole card.
            const placing = assignable && Boolean(onArmDrag)
            const armed = armedId === player.id
            return (
              <li
                key={player.id}
                ref={(node) => {
                  if (node) rows.current.set(player.id, node)
                  else rows.current.delete(player.id)
                }}
                className={`player-row${isSitting ? ' benched' : ''}${
                  placing ? ' placing' : isFolded ? ' folded' : ''
                }`}
              >
                {placing ? (
                  <div className={`player-placement${armed ? ' armed' : ''}`}>
                    {onStartDrag && (
                      <span
                        className="drag-handle"
                        aria-hidden="true"
                        title={`Drag ${player.name} to a team`}
                        onPointerDown={(event) => onStartDrag(event, player)}
                      >
                        ⠿
                      </span>
                    )}
                    <button
                      type="button"
                      id={`placard-arm-${player.id}`}
                      className="player-placement-body"
                      aria-pressed={armed}
                      aria-label={
                        armed
                          ? `Cancel moving ${player.name}`
                          : `Move ${player.name} to a team`
                      }
                      title={
                        armed
                          ? 'Tap a team to place, or tap again to cancel'
                          : 'Tap to pick up, or drag onto a team'
                      }
                      onPointerDown={(event) => onArmDrag?.(event, player)}
                      // A press reaches the tap through the drag helper, so a
                      // pointer click is ignored; a keyboard activation reports
                      // no detail and is the one that arms from here.
                      onClick={(event) => {
                        if (event.detail !== 0) return
                        onArmPlayer?.(player.id)
                      }}
                    >
                      <span className="placement-line">
                        <span
                          className="player-rank"
                          title={`Rank ${rank} by elo`}
                        >
                          #{rank}
                        </span>
                        <span className="player-name-text">{player.name}</span>
                        {connectedIds.includes(player.id) && (
                          <span className="chip good player-you">You</span>
                        )}
                      </span>
                      <span className="placement-line placement-meta">
                        {player.username && (
                          <span className="player-username">
                            @{player.username}
                          </span>
                        )}
                        <span className="placement-elo">{player.elo} elo</span>
                        <span className="placement-hint">
                          {armed ? 'Tap a team' : 'Tap or drag'}
                        </span>
                      </span>
                      {/* The assigned team gets its own third line, so it
                          never crowds the name on the first one. */}
                      {team !== null && (
                        <span className="placement-line">
                          <span className="chip good player-team">
                            Team {team + 1}
                          </span>
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      className="placement-avail"
                      aria-pressed={isSitting}
                      aria-label={
                        isSitting
                          ? `Bring ${player.name} back in`
                          : `Mark ${player.name} unavailable`
                      }
                      title={
                        isSitting
                          ? `${player.name} is unavailable on this device — bring them back in`
                          : `Mark ${player.name} unavailable for this round on this device`
                      }
                      onClick={() => onToggleSit(player.id)}
                    >
                      <span className="sit-dot" aria-hidden="true" />
                    </button>
                    {onOpenProfile && (
                      <button
                        type="button"
                        className="placement-profile"
                        aria-label={`Open ${player.name}'s profile`}
                        title={`Open ${player.name}'s profile`}
                        onClick={() => onOpenProfile(player.id)}
                      >
                        <PersonIcon />
                      </button>
                    )}
                  </div>
                ) : isFolded ? (
                  <div className="player-compact">
                    <div className="compact-top">
                      {assignable && onStartDrag && (
                        <span
                          className="drag-handle"
                          aria-hidden="true"
                          title="Drag to assign"
                          onPointerDown={(event) => onStartDrag(event, player)}
                        >
                          ⠿
                        </span>
                      )}
                      <button
                        type="button"
                        className="collapse-toggle"
                        aria-expanded={false}
                        aria-label={`Expand ${player.name}`}
                        title="Expand details"
                        onClick={() => {
                          rememberHeight(player.id)
                          onToggleCollapse(player.id)
                        }}
                      >
                        ▸
                      </button>
                      <button
                        type="button"
                        className="player-name compact-name"
                        title={
                          onOpenProfile
                            ? `Open ${player.name}'s profile`
                            : canEdit
                              ? 'Edit name and username'
                              : player.name
                        }
                        disabled={!onOpenProfile && !canEdit}
                        onClick={() =>
                          onOpenProfile
                            ? onOpenProfile(player.id)
                            : openDetails(player)
                        }
                      >
                        <span className="player-name-text">{player.name}</span>
                        {connectedIds.includes(player.id) && (
                          <span className="chip good player-you">You</span>
                        )}
                        {team !== null && (
                          <span className="chip good player-team">
                            Team {team + 1}
                          </span>
                        )}
                      </button>
                      <span className="compact-elo" title={`${player.elo} elo`}>
                        {player.elo}
                      </span>
                    </div>
                    <div className="compact-meta">
                      {player.username && (
                        <span className="player-username compact-handle">
                          @{player.username}
                        </span>
                      )}
                      {(player.emails ?? []).length > 0 && (
                        <span
                          className="player-emails-line compact-email"
                          title={(player.emails ?? []).join(', ')}
                        >
                          {(player.emails ?? []).join(' · ')}
                        </span>
                      )}
                      {assignable && onAssignPlayer && (
                        <Select
                          className="input assign-select"
                          size="compact"
                          label={`Assign ${player.name} to a team`}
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
                          <option value="">No team</option>
                          {Array.from({ length: teamCount }, (_, index) => (
                            <option key={index} value={index}>
                              Team {index + 1}
                            </option>
                          ))}
                        </Select>
                      )}
                      <button
                        type="button"
                        className="sit-toggle compact-sit"
                        aria-label={`Mark unavailable for this round: ${player.name}`}
                        aria-pressed={isSitting}
                        title={
                          isSitting
                            ? `${player.name} is unavailable on this device — bring them back in`
                            : `Mark ${player.name} unavailable for this round on this device`
                        }
                        onClick={() => onToggleSit(player.id)}
                      >
                        <span className="sit-dot" aria-hidden="true" />
                        {isSitting ? 'Unavailable' : 'Mark Unavailable'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                <div className="player-main">
                  {assignable && onStartDrag && (
                    <span
                      className="drag-handle"
                      aria-hidden="true"
                      title="Drag to assign"
                      onPointerDown={(event) => onStartDrag(event, player)}
                    >
                      ⠿
                    </span>
                  )}
                  <button
                    type="button"
                    className="collapse-toggle"
                    aria-expanded={true}
                    aria-label={`Collapse ${player.name}`}
                    title="Collapse details"
                    onClick={() => {
                      rememberHeight(player.id)
                      onToggleCollapse(player.id)
                    }}
                  >
                    ▾
                  </button>
                  {editing?.id === player.id && canEdit ? (
                    <div className="player-details-editor">
                      <input
                        className="player-name-input"
                        autoFocus
                        maxLength={40}
                        value={editing.name}
                        readOnly={savingDetails}
                        placeholder="Name"
                        aria-label={`Name for ${player.name}`}
                        onChange={(event) =>
                          setEditing({ ...editing, name: event.target.value })
                        }
                        onKeyDown={editorKeyDown(player)}
                      />
                      <input
                        className="player-name-input"
                        maxLength={32}
                        value={editing.username}
                        readOnly={savingDetails}
                        placeholder="Username (optional)"
                        aria-label={`Username for ${player.name}`}
                        onChange={(event) =>
                          setEditing({ ...editing, username: event.target.value })
                        }
                        onKeyDown={editorKeyDown(player)}
                      />
                      <div className="player-details-actions">
                        <button
                          type="button"
                          className="primary"
                          disabled={!editing.name.trim() || savingDetails}
                          onClick={() => commitDetails(player)}
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          className="quiet"
                          onClick={() => setEditing(null)}
                        >
                          Cancel
                        </button>
                      </div>
                      <div className="player-emails">
                        <span className="draft-roles-label">
                          Connected emails
                        </span>
                        <ul className="email-list">
                          {(player.emails ?? []).map((email) => (
                            <li key={email}>
                              <span className="email-chip">{email}</span>
                              <button
                                type="button"
                                className="icon-button"
                                aria-label={`Disconnect ${email} from ${player.name}`}
                                title={`Disconnect ${email}`}
                                onClick={() =>
                                  void onDisconnectEmail(player.id, email)
                                }
                              >
                                ×
                              </button>
                            </li>
                          ))}
                          {(player.emails ?? []).length === 0 && (
                            <li className="muted">No emails connected.</li>
                          )}
                        </ul>
                        <form
                          className="email-add"
                          onSubmit={(event) => {
                            event.preventDefault()
                            const email = emailDraft.trim()
                            if (!email) return
                            void onConnectEmail(player.id, email).then((ok) => {
                              if (ok) setEmailDraft('')
                            })
                          }}
                        >
                          <input
                            className="input"
                            type="email"
                            maxLength={254}
                            placeholder="Add an email…"
                            aria-label={`Email to connect to ${player.name}`}
                            value={emailDraft}
                            onChange={(event) =>
                              setEmailDraft(event.target.value)
                            }
                          />
                          <button className="quiet" disabled={!emailDraft.trim()}>
                            Connect
                          </button>
                        </form>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="player-name"
                      title={
                        onOpenProfile
                          ? `Open ${player.name}'s profile`
                          : canEdit
                            ? 'Edit name and username'
                            : player.name
                      }
                      disabled={!onOpenProfile && !canEdit}
                      onClick={() =>
                        onOpenProfile
                          ? onOpenProfile(player.id)
                          : openDetails(player)
                      }
                    >
                      <span className="player-name-line">
                        <span
                          className="player-rank"
                          title={`Rank ${rank} by elo`}
                        >
                          #{rank}
                        </span>
                        <span className="player-name-text">{player.name}</span>
                        {connectedIds.includes(player.id) && (
                          <span className="chip good player-you">You</span>
                        )}
                        {suggestions.includes(player.id) && (
                          <span className="suggest-badge">bench?</span>
                        )}
                        {team !== null && (
                          <span className="chip good player-team">
                            Team {team + 1}
                          </span>
                        )}
                      </span>
                      {player.username && (
                        <span className="player-username">{player.username}</span>
                      )}
                      {(player.emails ?? []).length > 0 && (
                        <span className="player-emails-line">
                          {(player.emails ?? []).join(' · ')}
                        </span>
                      )}
                    </button>
                  )}
                </div>
                <div className="player-rating">
                  <SkillPicker
                    value={band}
                    readOnly={!canEdit}
                    onChange={(skill) => {
                      if (!canEdit) return
                      if (skill !== band) void onUpdate(player.id, { skill })
                    }}
                    label={`Rating for ${player.name}`}
                  />
                  <div className="elo-actions">
                    {eloEditor === player.id && canEdit ? (
                      <input
                        className="elo-input"
                        type="number"
                        min={100}
                        max={1000}
                        step={1}
                        autoFocus
                        value={eloDraft}
                        placeholder="Elo"
                        aria-label={`Elo for ${player.name}`}
                        onChange={(event) => setEloDraft(event.target.value)}
                        onBlur={() => commitElo(player)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault()
                            event.currentTarget.blur()
                          }
                          if (event.key === 'Escape') setEloEditor(null)
                        }}
                      />
                    ) : (
                      <button
                        type="button"
                        className="elo-badge"
                        disabled={!canEdit}
                        aria-label={`Advanced elo for ${player.name}: ${player.elo}`}
                        title={
                          canEdit
                            ? `Advanced · edit ${player.elo} elo directly`
                            : `${player.name} has ${player.elo} elo`
                        }
                        onClick={() => openElo(player)}
                      >
                        {player.elo}
                      </button>
                    )}
                    <button
                      type="button"
                      className="history-button"
                      aria-label={`Rating history for ${player.name}`}
                      aria-expanded={historyFor === player.id}
                      title="Rating history"
                      onClick={() => toggleHistory(player.id)}
                    >
                      ↗
                    </button>
                  </div>
                </div>
                {pendingElo?.id === player.id && (
                  <div className="warning match-review" role="alert">
                    Current rating {player.elo}. Your entry was {pendingElo.elo}.
                    {player.elo !== pendingElo.elo && (
                      <button type="button" className="quiet"
                        onClick={() => void applyElo(player.id, pendingElo.elo)}>
                        Apply {pendingElo.elo} Elo
                      </button>
                    )}
                    <button type="button" className="quiet" onClick={() => setPendingElo(null)}>
                      Dismiss
                    </button>
                  </div>
                )}
                {invalidElo === player.id && (
                  <small role="alert">Rating unchanged. Enter a whole number from 100 to 1000.</small>
                )}
                {player.elo === 0 && (
                  <small>Unrated · counts as {projectedElo(player.elo)} for balancing</small>
                )}
                <div className="player-foot">
                  <div className="player-roles">
                    {roleEditor === player.id && canEdit ? (
                      <div className="role-editor">
                        <RolePicker
                          tags={tags}
                          value={player.tags}
                          onChange={(next) => void onUpdate(player.id, { tags: next })}
                          label={`Tags for ${player.name}`}
                        />
                        <button
                          type="button"
                          className="quiet"
                          onClick={() => setRoleEditor(null)}
                        >
                          Done
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="role-summary"
                        disabled={!canEdit}
                        aria-label={`Tags for ${player.name}: ${
                          player.tags.length
                            ? player.tags.map((tag) => tagLabel(tags, tag)).join(', ')
                            : 'none yet'
                        }`}
                        onClick={() => setRoleEditor(player.id)}
                      >
                        {player.tags.length ? (
                          player.tags.map((tag) => (
                            <span key={tag} className="role-chip">
                              {tagLabel(tags, tag)}
                            </span>
                          ))
                        ) : (
                          <span className="role-empty">
                            {tags.length ? '+ tags' : 'no tags in this group'}
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                  <div className="player-actions">
                    {assignable && onAssignPlayer && (
                      <Select
                        className="input assign-select"
                        size="compact"
                        label={`Assign ${player.name} to a team`}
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
                        <option value="">No team</option>
                        {Array.from({ length: teamCount }, (_, index) => (
                          <option key={index} value={index}>
                            Team {index + 1}
                          </option>
                        ))}
                      </Select>
                    )}
                    {canEdit && (
                      <button
                        type="button"
                        className="player-edit"
                        aria-label={`Edit ${player.name}`}
                        title="Edit name, username and connected emails"
                        onClick={() => openDetails(player)}
                      >
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      className="sit-toggle"
                      aria-label={`Mark unavailable for this round: ${player.name}`}
                      aria-pressed={isSitting}
                      title={
                        isSitting
                          ? `${player.name} is unavailable on this device — bring them back in`
                          : `Mark ${player.name} unavailable for this round on this device`
                      }
                      onClick={() => onToggleSit(player.id)}
                    >
                      <span className="sit-dot" aria-hidden="true" />
                      {isSitting ? 'Unavailable' : 'Mark Unavailable'}
                    </button>
                    {canEdit && (
                      <button
                        type="button"
                        className="icon-button"
                        aria-label={`Remove ${player.name}`}
                        title={`Remove ${player.name}`}
                        onClick={() => void onRemove(player.id)}
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>
                {historyFor === player.id && (
                  <div className="player-history">
                    <div className="player-history-head">
                      <strong>Rating history</strong>
                      <span className="muted">K {kFactor}</span>
                      <button
                        type="button"
                        className="quiet"
                        onClick={() => setHistoryFor(null)}
                      >
                        Close
                      </button>
                    </div>
                    {history.length > 0 && (
                      <svg
                        className="elo-spark"
                        viewBox="0 0 180 40"
                        role="img"
                        aria-label={`Elo trend for ${player.name}`}
                      >
                        <polyline points={sparklinePoints(trend, 180, 40)} />
                      </svg>
                    )}
                    {history.length === 0 ? (
                      <p className="history-empty">
                        No rated matches yet. Log a match and this player's
                        before/after elo lands here.
                      </p>
                    ) : (
                      <ul className="history-list">
                        {[...history].reverse().map((entry) => (
                          <li key={`${entry.id}:${entry.position}`}>
                            <span className="history-when">
                              {new Date(entry.createdAt).toLocaleDateString(
                                undefined,
                                { month: 'short', day: 'numeric' },
                              )}
                            </span>
                            <span className="history-label">
                              {entry.label}
                              {entry.kind === 'match'
                                ? entry.won
                                  ? ' · won'
                                  : ' · lost'
                                : ''}
                            </span>
                            <span className="history-elo">
                              {entry.eloBefore} → {entry.eloAfter}
                            </span>
                            <span className={entry.delta >= 0 ? 'good' : 'bad'}>
                              {entry.delta > 0 ? '+' : ''}
                              {entry.delta}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
