import { useEffect, useRef, useState } from 'react'
import { signInHref } from '../../shared/auth'
import type { RepresentedPlayer, Session } from '../../shared/types'

const visibilityLabel = (visibility: RepresentedPlayer['group']['visibility']) =>
  visibility === 'public' ? 'Open to join' : 'Open to view'

/**
 * The account's own page at `/me`: every public or transparent group where an
 * approved claim still connects this account to a live player. It is
 * account-level, so it names no group in its address and carries no other
 * account's data; the roster profile stays `/player/…`.
 */
export function MePage({
  session,
  onClose,
  onOpenGroup,
}: {
  session: Session
  onClose: () => void
  onOpenGroup: (groupId: string) => void
}) {
  const backButton = useRef<HTMLButtonElement>(null)
  const [players, setPlayers] = useState<RepresentedPlayer[] | null>(null)
  const [error, setError] = useState('')

  // Escape leaves the page, like the full-screen player profile.
  useEffect(() => {
    backButton.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Fetched on open, not polled: a change needs an approval or a disconnect in
  // another tab, and reopening refetches.
  useEffect(() => {
    if (!session.user) return
    let live = true
    void (async () => {
      try {
        const response = await fetch('/api/me/profile', { cache: 'no-store' })
        const body = (await response.json().catch(() => ({}))) as {
          players?: RepresentedPlayer[]
          error?: string
        }
        if (!response.ok)
          throw new Error(body.error || 'Your players could not load.')
        if (live) {
          setPlayers(body.players ?? [])
          setError('')
        }
      } catch (problemValue) {
        if (!live) return
        setPlayers([])
        setError(
          problemValue instanceof Error
            ? problemValue.message
            : 'Your players could not load.',
        )
      }
    })()
    return () => {
      live = false
    }
  }, [session.user])

  const user = session.user
  const name = user?.name || user?.email || 'Your account'
  const signIn = signInHref(session.mode, '/me')

  return (
    <div
      className="me-fullscreen"
      role="dialog"
      aria-modal="true"
      aria-label="Your players"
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
            <h1>Your players</h1>
            <p className="hint">
              Sign in to see the players your account represents.
            </p>
            {signIn && (
              <a className="primary" href={signIn}>
                Sign in
              </a>
            )}
          </section>
        ) : (
          <>
            <h1>Your players</h1>
            <p className="me-intro">
              Every public or open group where an approved claim still connects
              your account to a player. Private groups stay off this page.
            </p>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            {players === null ? (
              <p className="empty-state">Loading your players…</p>
            ) : players.length === 0 ? (
              <p className="empty-state">
                You do not represent a player in a public or open group yet.
                Open one from Explore and ask to be connected, or create your
                own player when you join.
              </p>
            ) : (
              <ul className="me-groups">
                {players.map((row) => (
                  <li key={`${row.group.id}:${row.player.id}`}>
                    <button
                      type="button"
                      className="me-group"
                      onClick={() => onOpenGroup(row.group.id)}
                    >
                      <span className="me-group-name">{row.group.name}</span>
                      <span
                        className={`chip${row.group.visibility === 'public' ? ' good' : ''}`}
                      >
                        {visibilityLabel(row.group.visibility)}
                      </span>
                      <span className="me-player">
                        {row.player.name}
                        {row.player.username
                          ? ` · @${row.player.username}`
                          : ' · no username'}
                      </span>
                      <span className="me-group-meta">
                        {row.player.elo} elo
                        {row.player.tags.length > 0
                          ? ` · ${row.player.tags.join(', ')}`
                          : ''}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="hint">
              A connection is editorial data: an editor can disconnect your
              email, which removes the row here. Owned and edited groups where
              you hold no player are not listed.
            </p>
          </>
        )}
      </div>
    </div>
  )
}
