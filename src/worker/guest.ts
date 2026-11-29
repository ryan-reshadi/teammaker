/**
 * Guest access: the holder of an invite link may read the group without an
 * account. The token travels in an HttpOnly cookie so every same-origin read
 * carries it and no page script ever needs to see it. A guest can never write,
 * and the cookie grants nothing beyond the one group the link belongs to.
 */
export const GUEST_COOKIE = 'tm_guest'

/** The invite token from the guest cookie, or null when there is none. */
export function readGuestToken(request: Request): string | null {
  const header = request.headers.get('Cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index < 0 || part.slice(0, index).trim() !== GUEST_COOKIE) continue
    try {
      return decodeURIComponent(part.slice(index + 1).trim()) || null
    } catch {
      return null
    }
  }
  return null
}

/**
 * A session cookie, not a stored one: a guest seat lasts for the visit.
 * HttpOnly keeps the token away from page scripts; Lax keeps another site from
 * riding it along, though a guest has nothing to write in any case.
 */
export function guestCookie(token: string, secure: boolean): string {
  return [
    `${GUEST_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    ...(secure ? ['Secure'] : []),
  ].join('; ')
}
