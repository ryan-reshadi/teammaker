/**
 * An invite token is 32 random bytes in base64url: 43 characters, no slashes.
 * The join screen used to decode any path segment and send it straight to
 * `/api/invites/<token>`, so a crafted link could normalize the request onto a
 * different same-origin route. Only the real token shape is accepted now.
 */
const INVITE_TOKEN = /^[A-Za-z0-9_-]{43}$/

/** The invite token in `/join/<token>`, or null for anything else. */
export function parseJoinToken(raw: string | undefined): string | null {
  if (!raw) return null
  let token: string
  try {
    token = decodeURIComponent(raw)
  } catch {
    return null
  }
  return INVITE_TOKEN.test(token) ? token : null
}
