import { useEffect, useRef, useState } from 'react'
import { signInHref, signOutHref } from '../../shared/auth'
import type { Session, SessionAccount } from '../../shared/types'

const nameOf = (account: SessionAccount) =>
  account.name || account.email || 'Account'

/**
 * The account dropdown: who is signed in, the two profile shortcuts, the other
 * accounts this device remembers, and sign-out. Sign-out posts to the provider
 * route, which clears only the current account.
 */
export function AccountMenu({
  session,
  playerHint,
  onOpenGroups,
  onOpenProfile,
  onOpenPlayer,
}: {
  session: Session
  /** Why the player shortcut cannot be used, or null when it can. */
  playerHint: string | null
  onOpenGroups: () => void
  onOpenProfile: () => void
  onOpenPlayer: () => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  // Escape and a click elsewhere close the menu; focus returns to its trigger.
  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      trigger.current?.focus()
    }
    const onDown = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open])

  const user = session.user
  const accounts = session.accounts ?? []
  const others = accounts.filter((account) => account.sub !== user?.sub)
  const signIn = signInHref(session.mode, '/')
  const accountName = user?.name || user?.email || 'Signed in'

  return (
    <div className="account-menu" ref={root}>
      <button
        ref={trigger}
        type="button"
        className="account-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="account-trigger-name">
          {user ? accountName : 'Accounts'}
        </span>
        <span className="account-caret" aria-hidden="true">
          ▾
        </span>
      </button>

      {open && (
        <div className="account-popup" role="menu" aria-label="Account">
          <div className="account-popup-header">
            <span className="account-popup-name">
              {user ? accountName : 'Signed out'}
            </span>
            <span className="account-popup-meta">
              {user
                ? user.email || 'Signed in'
                : 'Choose a remembered account.'}
            </span>
          </div>

          {user && (
            <>
              <button
                type="button"
                role="menuitem"
                className="account-item"
                onClick={() => {
                  setOpen(false)
                  onOpenGroups()
                }}
              >
                Your groups
              </button>
              <button
                type="button"
                role="menuitem"
                className="account-item"
                onClick={() => {
                  setOpen(false)
                  onOpenProfile()
                }}
              >
                Your profile
              </button>
              {/* A disabled button fires no native tooltip, so the wrapper
                  carries the title and the hint stays visible underneath. */}
              <span
                className="account-item-wrap"
                title={playerHint ?? undefined}
              >
                <button
                  type="button"
                  role="menuitem"
                  className="account-item"
                  disabled={Boolean(playerHint)}
                  aria-disabled={Boolean(playerHint)}
                  onClick={() => {
                    if (playerHint) return
                    setOpen(false)
                    onOpenPlayer()
                  }}
                >
                  Player profile
                </button>
              </span>
              {playerHint && <span className="account-hint">{playerHint}</span>}
            </>
          )}

          {(user ? others.length > 0 : accounts.length > 0) && (
            <>
              <p className="account-section">
                {user ? 'Switch account' : 'Remembered accounts'}
              </p>
              <ul className="account-list">
                {(user ? others : accounts).map((account) => (
                  <li key={account.sub} className="account-row">
                    <form method="post" action="/api/accounts/switch">
                      <input type="hidden" name="sub" value={account.sub} />
                      <button
                        type="submit"
                        role="menuitem"
                        className="account-item"
                      >
                        <span className="account-item-name">
                          {nameOf(account)}
                        </span>
                        {account.email && account.name && (
                          <span className="account-item-meta">
                            {account.email}
                          </span>
                        )}
                      </button>
                    </form>
                    <form method="post" action="/api/accounts/forget">
                      <input type="hidden" name="sub" value={account.sub} />
                      <button
                        type="submit"
                        className="account-forget"
                        aria-label={`Forget ${nameOf(account)}`}
                        title="Forget this account"
                      >
                        Forget
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            </>
          )}

          {signIn && (
            <a className="account-item" role="menuitem" href={signIn}>
              {user ? 'Add another account' : 'Sign in'}
            </a>
          )}

          {user && (
            <form method="post" action={signOutHref(session.mode)}>
              <button type="submit" role="menuitem" className="account-item">
                Sign out
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  )
}
