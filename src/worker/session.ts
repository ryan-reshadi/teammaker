/**
 * Session and handshake cookies: a keyed hash over the claims, nothing stored.
 *
 * Sign-in has to keep working when the database is unreachable (the app then
 * falls back to its device-only workspace), and the same code runs on D1 and
 * libSQL, so a session may never need a per-request write. An HMAC the browser
 * cannot recompute is enough: the claims are readable, but a visitor can
 * neither mint nor edit one. Rotating the secret signs everybody out.
 */

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export const SESSION_COOKIE = 'teammaker_session'
export const OAUTH_COOKIE = 'teammaker_oauth'

const SESSION_MAX_AGE = 30 * 24 * 60 * 60
/** A session older than this is reissued, so an active visitor never expires. */
const SESSION_REFRESH_AFTER = 24 * 60 * 60 * 1000

export type SessionUser = { sub: string; name?: string; email?: string }
type SessionClaims = SessionUser & { iat: number; exp: number }

export const base64url = (bytes: Uint8Array): string => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

const fromBase64url = (value: string): Uint8Array => {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/')
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4))
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1)
    bytes[index] = binary.charCodeAt(index)
  return bytes
}

export function randomToken(bytes: number): string {
  const buffer = new Uint8Array(bytes)
  crypto.getRandomValues(buffer)
  return base64url(buffer)
}

export async function sha256Base64Url(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return base64url(new Uint8Array(digest))
}

/** Constant-time compare, so a token cannot be guessed one byte at a time. */
export const timingSafeEqual = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false
  let difference = 0
  for (let index = 0; index < a.length; index += 1)
    difference |= a.charCodeAt(index) ^ b.charCodeAt(index)
  return difference === 0
}

const hmacKey = (secret: string) =>
  crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )

const signature = async (secret: string, payload: string): Promise<string> =>
  base64url(
    new Uint8Array(
      await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(payload)),
    ),
  )

/** Seals a JSON value as `payload.signature`. */
export async function seal(secret: string, value: object): Promise<string> {
  const payload = base64url(encoder.encode(JSON.stringify(value)))
  return `${payload}.${await signature(secret, payload)}`
}

/** Opens a sealed value, or null when it is missing, edited or unsigned. */
export async function open<T>(secret: string, sealed: string): Promise<T | null> {
  const [payload, mac, ...rest] = sealed.split('.')
  if (!payload || !mac || rest.length > 0) return null
  if (!timingSafeEqual(await signature(secret, payload), mac)) return null
  try {
    return JSON.parse(decoder.decode(fromBase64url(payload))) as T
  } catch {
    return null
  }
}

export function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie')
  if (!header) return null
  for (const part of header.split(';')) {
    const index = part.indexOf('=')
    if (index === -1) continue
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim()
  }
  return null
}

type CookieOptions = { maxAge: number; secure: boolean; path?: string }

export function cookie(
  name: string,
  value: string,
  options: CookieOptions,
): string {
  const parts = [
    `${name}=${value}`,
    `Path=${options.path ?? '/'}`,
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(options.maxAge)}`,
  ]
  if (options.secure) parts.push('Secure')
  return parts.join('; ')
}

export function clearCookie(
  name: string,
  secure: boolean,
  path = '/',
): string {
  return cookie(name, '', { maxAge: 0, secure, path })
}

export async function issueSession(
  secret: string,
  user: SessionUser,
  secure: boolean,
  now = Date.now(),
): Promise<string> {
  const issued = Math.floor(now / 1000)
  const claims: SessionClaims = {
    sub: user.sub,
    name: user.name,
    email: user.email,
    iat: issued,
    exp: issued + SESSION_MAX_AGE,
  }
  return cookie(SESSION_COOKIE, await seal(secret, claims), {
    maxAge: SESSION_MAX_AGE,
    secure,
  })
}

export type SessionRead = { user: SessionUser; stale: boolean }

export async function readSession(
  request: Request,
  env: { SESSION_SECRET?: string },
  now = Date.now(),
): Promise<SessionRead | null> {
  const secret = env.SESSION_SECRET
  if (!secret) return null
  const sealed = readCookie(request, SESSION_COOKIE)
  if (!sealed) return null
  const claims = await open<SessionClaims>(secret, sealed)
  if (!claims || typeof claims.sub !== 'string' || !claims.sub) return null
  if (!Number.isFinite(claims.exp) || claims.exp * 1000 <= now) return null
  return {
    user: { sub: claims.sub, name: claims.name, email: claims.email },
    stale: now - claims.iat * 1000 > SESSION_REFRESH_AFTER,
  }
}

/** A fresh cookie once the session is a day old, so staying active keeps it. */
export async function refreshSession(
  request: Request,
  env: { SESSION_SECRET?: string },
  secure: boolean,
): Promise<string | null> {
  const session = await readSession(request, env)
  if (!session?.stale || !env.SESSION_SECRET) return null
  return issueSession(env.SESSION_SECRET, session.user, secure)
}
