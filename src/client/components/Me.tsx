import { useEffect, useRef } from 'react'
import { signInHref } from '../../shared/auth'
import type { GroupSummary, Session } from '../../shared/types'

const roleName = (role: GroupSummary['role']) =>
  role === 'owner' ? 'Owner' : role === 'editor' ? 'Can edit' : 'View only'

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

const day = (value: number) =>
  new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })

/**
 * The account's own page at `/me`: who is signed in and every group the
 * account belongs to. It is account-level, so it names no group in its address
 * and carries no other account's data; the roster profile stays `/player/…`.
 */
export function MePage({
  session,
  groups,
  onClose,
  onOpenGroup,
}: {
  session: Session
  groups: GroupSummary[]
  onClose: () => void
  onOpenGroup: (groupId: string) => void
}) {
  const backButton = useRef<HTMLButtonElement>(null)

  // Escape leaves the page, like the full-screen player profile.
  useEffect(() => {
    backButton.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const user = session.user
  const name = user?.name || user?.email || 'Your account'
  const signIn = signInHref(session.mode, '/me')

  return (
    <div
      className="me-fullscreen"
      role="dialog"
      aria-modal="true"
      aria-label="Your profile"
    >
      <div className="me-page">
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

        {!user ? (
          <section className="panel me-signin">
            <h1>Your profile</h1>
            <p className="hint">
              Sign in to see the groups your account belongs to.
            </p>
            {signIn && (
              <a className="primary" href={signIn}>
                Sign in
              </a>
            )}
          </section>
        ) : (
          <>
            <p className="me-intro">
              This page is private to your account. It lists every group you
              belong to, whatever your role there.
            </p>
            {groups.length === 0 ? (
              <p className="empty-state">
                You are not in a group yet. Open an invite link, or create a
                group from the header.
              </p>
            ) : (
              <ul className="me-groups">
                {groups.map((group) => (
                  <li key={group.id}>
                    <button
                      type="button"
                      className="me-group"
                      onClick={() => onOpenGroup(group.id)}
                    >
                      <span className="me-group-name">{group.name}</span>
                      <span className="chip">{roleName(group.role)}</span>
                      <span className="me-group-meta">
                        {plural(group.playerCount, 'player', 'players')} ·{' '}
                        {plural(group.memberCount, 'member', 'members')} ·
                        updated {day(group.updatedAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}
