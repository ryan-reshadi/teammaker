import type { Session } from './types'

/**
 * Where a signed-out visitor signs in, when this deployment offers it.
 *
 * Google is the account people are expected to use; the Freebuff route stays
 * reachable only while its old sessions are still being honoured.
 */
export function signInHref(
  mode: Session['mode'],
  returnTo: string,
): string | undefined {
  const path =
    mode === 'google'
      ? '/auth/google/start'
      : mode === 'freebuff'
        ? '/auth/freebuff/signin'
        : null
  if (!path) return undefined
  const query = new URLSearchParams({ returnTo })
  // Ask the provider which account to use. Otherwise a cached provider session
  // completes the sign-in silently, which looks like sign-out did nothing.
  if (mode === 'freebuff') query.set('prompt', 'select_account')
  return `${path}?${query}`
}

export function signOutHref(mode: Session['mode']): string {
  return mode === 'freebuff' ? '/auth/freebuff/signout' : '/auth/google/signout'
}
