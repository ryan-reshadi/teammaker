import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from 'react'
import { signInHref } from '../../shared/auth'
import type {
  BookmarkedGroup,
  GroupRole,
  GroupSummary,
  Session,
} from '../../shared/types'
import { BookmarkIcon } from './Icons'

export type MyGroupsTab = 'owned' | 'shared' | 'bookmarked'

const TABS: { id: MyGroupsTab; label: string }[] = [
  { id: 'owned', label: 'Owned' },
  { id: 'shared', label: 'Shared' },
  { id: 'bookmarked', label: 'Bookmarked' },
]

const roleName = (role: GroupRole) =>
  role === 'owner' ? 'Owner' : role === 'editor' ? 'Can edit' : 'View only'

/** How a bookmarked group you do not belong to is described. */
const visibilityName = (visibility: BookmarkedGroup['visibility']) =>
  visibility === 'public'
    ? 'Open to join'
    : visibility === 'transparent'
      ? 'Open to view'
      : 'Private'

const day = (value: number) =>
  new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

/**
 * Staggered reveal, capped so the tenth card does not wait half a second. The
 * delay is a CSS custom property: no layout is measured, and the global
 * reduced-motion rule drops it with the animation.
 */
const stagger = (index: number) =>
  ({ '--i': Math.min(index, 6) }) as CSSProperties

/**
 * A bookmark control. The accessible name stays "Bookmark “X”" and
 * `aria-pressed` carries the state, so it reads as a toggle rather than a
 * control that keeps renaming itself. The glyph pops once per activation.
 */
export function BookmarkButton({
  name,
  saved,
  onToggle,
  className,
}: {
  name: string
  saved: boolean
  onToggle: () => void
  className?: string
}) {
  const [pop, setPop] = useState(0)

  return (
    <button
      type="button"
      className={`bookmark-toggle${className ? ` ${className}` : ''}`}
      aria-pressed={saved}
      aria-label={`Bookmark “${name}”`}
      title={`Bookmark “${name}”`}
      onClick={() => {
        setPop((value) => value + 1)
        onToggle()
      }}
    >
      <span
        key={pop}
        className={pop > 0 ? 'bookmark-glyph pop' : 'bookmark-glyph'}
      >
        <BookmarkIcon filled={saved} />
      </span>
    </button>
  )
}

/**
 * My groups at `/groups`: the groups this account owns, the groups it was let
 * into, and its bookmarks.
 *
 * Owning and belonging are the server's answer from `/api/groups`; bookmarks
 * come from `/api/bookmarks`, which also reports the ones whose access ended.
 * A lost bookmark stays in the list, labelled and explained, until it is
 * removed — a group must never just vanish from someone's saved list.
 */
export function MyGroups({
  session,
  owned,
  shared,
  bookmarks,
  initialTab = 'owned',
  onClose,
  onOpenGroup,
  onToggleBookmark,
  onRefresh,
  onCreateGroup,
}: {
  session: Session
  owned: GroupSummary[]
  shared: GroupSummary[]
  bookmarks: BookmarkedGroup[]
  initialTab?: MyGroupsTab
  onClose: () => void
  onOpenGroup: (groupId: string) => void
  onToggleBookmark: (groupId: string, next: boolean) => void
  /** Re-reads the bookmarks, so a seat removed elsewhere is reported here. */
  onRefresh: () => Promise<void>
  onCreateGroup: () => void
}) {
  const backButton = useRef<HTMLButtonElement>(null)
  const tabNodes = useRef(new Map<MyGroupsTab, HTMLButtonElement | null>())
  const [tab, setTab] = useState<MyGroupsTab>(initialTab)
  const signedIn = Boolean(session.user)

  // Every bookmark counts for the toggle, a lost one included: it is still
  // saved, and pressing the control again is how it is cleared.
  const bookmarkIds = new Set(bookmarks.map((entry) => entry.id))
  const saved = bookmarks.filter((entry) => entry.accessible)
  const lost = bookmarks.filter((entry) => !entry.accessible)
  const counts: Record<MyGroupsTab, number> = {
    owned: owned.length,
    shared: shared.length,
    bookmarked: bookmarks.length,
  }

  // Escape leaves the page, like the full-screen profile and `/me`.
  useEffect(() => {
    backButton.current?.focus()
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Opening the page re-reads the bookmarks: losing a seat while the page was
  // closed has to be reported the next time it is opened, not only on reload.
  useEffect(() => {
    void onRefresh()
  }, [onRefresh])

  /** Arrow keys, Home and End move between tabs and take focus with them. */
  const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = TABS.length - 1
    let next = index
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    else return
    event.preventDefault()
    const entry = TABS[next]!
    setTab(entry.id)
    tabNodes.current.get(entry.id)?.focus()
  }

  const memberCard = (
    group: GroupSummary,
    index: number,
    kind: 'owned' | 'shared',
  ) => (
    <li key={group.id} className="mygroups-card" style={stagger(index)}>
      <button
        type="button"
        className="mygroups-open"
        onClick={() => onOpenGroup(group.id)}
      >
        <span className="mygroups-name">{group.name}</span>
        <span className="mygroups-meta">
          {plural(group.playerCount, 'player', 'players')} ·{' '}
          {plural(group.memberCount, 'member', 'members')} · updated{' '}
          {day(group.updatedAt)}
        </span>
      </button>
      <span className="mygroups-side">
        <span className={kind === 'owned' ? 'chip good' : 'chip'}>
          {roleName(group.role)}
        </span>
        <BookmarkButton
          name={group.name}
          saved={bookmarkIds.has(group.id)}
          onToggle={() =>
            onToggleBookmark(group.id, !bookmarkIds.has(group.id))
          }
        />
      </span>
    </li>
  )

  const memberPanel = (rows: GroupSummary[], kind: 'owned' | 'shared') =>
    rows.length === 0 ? (
      <div className="mygroups-empty">
        <p className="empty-state">
          {kind === 'owned'
            ? 'You have not created a group yet. A group is one roster with its own elo history and skill tags.'
            : 'No one has shared a group with you yet. Accepting an invite link, joining a public group or having a player request approved all put the group here.'}
        </p>
        {kind === 'owned' && (
          <button type="button" className="primary" onClick={onCreateGroup}>
            New group
          </button>
        )}
      </div>
    ) : (
      <ul className="mygroups-list">
        {rows.map((group, index) => memberCard(group, index, kind))}
      </ul>
    )

  const bookmarkedPanel = (
    <>
      {lost.length > 0 && (
        <section className="mygroups-lost" aria-labelledby="mygroups-lost-title">
          <h2 id="mygroups-lost-title" className="mygroups-subhead">
            No longer available
          </h2>
          <p className="hint">
            You were removed, or the group is no longer open to you. Ask an
            owner for a new invite link — the bookmark stays here, and reopens
            on its own if access comes back, until you remove it.
          </p>
          <ul className="mygroups-list">
            {lost.map((group, index) => (
              <li
                key={group.id}
                className="mygroups-card mygroups-card--lost"
                style={stagger(index)}
              >
                <div className="mygroups-open mygroups-open--static">
                  <span className="mygroups-name">{group.name}</span>
                  <span className="mygroups-meta">
                    {group.lostAt
                      ? `Access ended ${day(group.lostAt)}`
                      : 'Access ended'}
                  </span>
                </div>
                <span className="mygroups-side">
                  <span className="chip warn">No longer available</span>
                  <button
                    type="button"
                    className="quiet danger"
                    onClick={() => onToggleBookmark(group.id, false)}
                  >
                    Remove
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {lost.length > 0 && saved.length > 0 && (
        <h2 className="mygroups-subhead">Still available</h2>
      )}

      {saved.length === 0 && lost.length === 0 ? (
        <p className="empty-state">
          No bookmarks yet. Use the bookmark control on any group — in Explore,
          in the header, or on a card here — and it appears in this section.
        </p>
      ) : (
        saved.length > 0 && (
          <ul className="mygroups-list">
            {saved.map((group, index) => (
              <li key={group.id} className="mygroups-card" style={stagger(index)}>
                <button
                  type="button"
                  className="mygroups-open"
                  onClick={() => onOpenGroup(group.id)}
                >
                  <span className="mygroups-name">{group.name}</span>
                  <span className="mygroups-meta">
                    {plural(group.playerCount, 'player', 'players')} ·{' '}
                    {plural(group.memberCount, 'member', 'members')} · saved{' '}
                    {day(group.addedAt)}
                  </span>
                </button>
                <span className="mygroups-side">
                  <span className="chip">
                    {group.role
                      ? roleName(group.role)
                      : visibilityName(group.visibility)}
                  </span>
                  <BookmarkButton
                    name={group.name}
                    saved
                    onToggle={() => onToggleBookmark(group.id, false)}
                  />
                </span>
              </li>
            ))}
          </ul>
        )
      )}

    </>
  )

  const user = session.user
  const name = user?.name || user?.email || 'Your account'
  const signIn = signInHref(session.mode, '/groups')

  return (
    <div
      className="me-fullscreen"
      role="dialog"
      aria-modal="true"
      aria-label="My groups"
    >
      <div className="me-page mygroups-page">
        <div className="me-topbar">
          <button
            ref={backButton}
            type="button"
            className="primary"
            onClick={onClose}
          >
            <span aria-hidden="true">←</span> Back to roster
          </button>
          <div className="me-topbar-id">
            <strong>{name}</strong>
            <span className="me-identity">
              {user ? user.email || 'Signed in' : 'Signed out'}
            </span>
          </div>
        </div>

        <h1>My groups</h1>
        <p className="me-intro">
          Groups you own, groups you were let into, and the ones you bookmarked.
          A bookmark is a shortcut: it never grants access, and every group still
          decides for itself who can open it.
        </p>

        {!signedIn ? (
          <section className="panel me-signin">
            <h2>Your groups</h2>
            <p className="hint">
              Sign in to see the groups you own or were invited to, and to keep
              your bookmarks with your account.
            </p>
            {signIn && (
              <a className="primary" href={signIn}>
                Sign in
              </a>
            )}
          </section>
        ) : (
          <>
            <div
              className="mygroups-tabs"
              role="tablist"
              aria-label="My groups sections"
              style={
                { '--tab': TABS.findIndex((entry) => entry.id === tab) } as CSSProperties
              }
            >
              <span className="mygroups-tab-pill" aria-hidden="true" />
              {TABS.map((entry, index) => (
                <button
                  key={entry.id}
                  ref={(node) => {
                    tabNodes.current.set(entry.id, node)
                  }}
                  type="button"
                  role="tab"
                  id={`mygroups-tab-${entry.id}`}
                  aria-selected={tab === entry.id}
                  aria-controls={`mygroups-panel-${entry.id}`}
                  tabIndex={tab === entry.id ? 0 : -1}
                  className={
                    tab === entry.id ? 'mygroups-tab active' : 'mygroups-tab'
                  }
                  onClick={() => setTab(entry.id)}
                  onKeyDown={(event) => onTabKey(event, index)}
                >
                  {entry.label}
                  <span className="mygroups-count">{counts[entry.id]}</span>
                </button>
              ))}
            </div>

            {TABS.map((entry) => (
              <div
                key={entry.id}
                className="mygroups-panel"
                role="tabpanel"
                id={`mygroups-panel-${entry.id}`}
                aria-labelledby={`mygroups-tab-${entry.id}`}
                hidden={tab !== entry.id}
              >
                {entry.id === 'bookmarked' ? (
                  bookmarkedPanel
                ) : (
                  <>
                    <h2 className="mygroups-subhead">
                      {entry.id === 'owned'
                        ? 'Groups you own'
                        : 'Shared with you'}
                    </h2>
                    <p className="hint">
                      {entry.id === 'owned'
                        ? 'You are the owner: sharing, member roles and deleting are yours.'
                        : 'Groups where an invite link or an approved request made you a member. Editors can change the roster; viewers build teams.'}
                    </p>
                    {memberPanel(
                      entry.id === 'owned' ? owned : shared,
                      entry.id === 'owned' ? 'owned' : 'shared',
                    )}
                  </>
                )}
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  )
}
