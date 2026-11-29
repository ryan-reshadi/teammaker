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
  return path ? `${path}?returnTo=${encodeURIComponent(returnTo)}` : undefined
}

export function signOutHref(mode: Session['mode']): string {
  return mode === 'freebuff' ? '/auth/freebuff/signout' : '/auth/google/signout'
}
