import { createFreebuffAuth } from '@freebuff/auth'
import type { FreebuffAuth, FreebuffUser } from '@freebuff/auth'
import type { Database } from './db'
import { readSession } from './session'

export type Env = {
  /** Workers static assets; Vercel serves its own files, so this is absent there. */
  ASSETS?: Fetcher
  DB?: Database
  FREEBUFF_CLIENT_ID?: string
  FREEBUFF_ISSUER?: string
  APP_ORIGIN?: string
  /** Google OAuth2 client; the secret stays on the server. */
  GOOGLE_CLIENT_ID?: string
  GOOGLE_CLIENT_SECRET?: string
  /** Signs the session cookie. Rotating it signs every visitor out. */
  SESSION_SECRET?: string
  /**
   * The Freebuff Sites realtime hub. Only a Sites deployment binds it; Vercel
   * and a plain local dev server leave it undefined and fall back to polling.
   */
  REALTIME?: DurableObjectNamespace
}

const LOOPBACK = new Set(['localhost', '127.0.0.1', '[::1]'])

export function isLocalPreview(request: Request, env: Env): boolean {
  return (
    !env.FREEBUFF_CLIENT_ID &&
    !env.APP_ORIGIN &&
    LOOPBACK.has(new URL(request.url).hostname)
  )
}

/** A complete Google client, or null while any piece is missing. */
export type GoogleCredentials = {
  clientId: string
  clientSecret: string
  secret: string
  /** Canonical origin with no trailing slash; never taken from the request. */
  origin: string
}

export function googleCredentials(env: Env): GoogleCredentials | null {
  if (
    !env.GOOGLE_CLIENT_ID ||
    !env.GOOGLE_CLIENT_SECRET ||
    !env.SESSION_SECRET ||
    !env.APP_ORIGIN
  )
    return null
  try {
    return {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      secret: env.SESSION_SECRET,
      origin: new URL(env.APP_ORIGIN).origin,
    }
  } catch {
    return null
  }
}

export type AuthMode = 'local' | 'google' | 'freebuff' | 'setup'

/**
 * What `/api/session` reports and the client renders. Google wins whenever it
 * is configured, because it is the account people are expected to use; the
 * Freebuff client stays readable only so existing sessions keep working.
 */
export function authMode(request: Request, env: Env): AuthMode {
  if (isLocalPreview(request, env)) return 'local'
  if (googleCredentials(env)) return 'google'
  return env.FREEBUFF_CLIENT_ID && env.APP_ORIGIN ? 'freebuff' : 'setup'
}

let cached: { key: string; auth: FreebuffAuth } | undefined

export function getAuth(env: Env): FreebuffAuth | null {
  if (!env.FREEBUFF_CLIENT_ID || !env.APP_ORIGIN) return null
  // The canonical origin comes from Sites, never from a request Host header.
  const origin = new URL(env.APP_ORIGIN)
  const key = JSON.stringify([
    env.FREEBUFF_CLIENT_ID,
    env.FREEBUFF_ISSUER,
    env.APP_ORIGIN,
  ])
  if (cached?.key !== key) {
    cached = {
      key,
      auth: createFreebuffAuth({
        clientId: env.FREEBUFF_CLIENT_ID,
        issuer: env.FREEBUFF_ISSUER || undefined,
        baseUrl: env.APP_ORIGIN,
        allowInsecureLocalhost:
          origin.protocol === 'http:' && LOOPBACK.has(origin.hostname),
      }),
    }
  }
  return cached.auth
}

/**
 * Google session first, then a Freebuff one so visitors who signed in before
 * the switch stay signed in, then the credential-free preview identity.
 *
 * The Freebuff fallback only validates a cookie issued by the SDK, and it can
 * be dropped once those sessions have aged out.
 */
export async function currentUser(
  request: Request,
  env: Env,
): Promise<FreebuffUser | null> {
  const session = await readSession(request, env)
  if (session) return session.user
  const auth = getAuth(env)
  if (auth) return auth.getUser(request)
  // A single preview identity keeps first run usable without provisioning.
  // This fallback never applies on a hosted origin or to incomplete auth config.
  return isLocalPreview(request, env)
    ? { sub: 'local-preview', name: 'Local preview' }
    : null
}

export function appOrigin(request: Request, env: Env): string | null {
  return (
    env.APP_ORIGIN ||
    (isLocalPreview(request, env) ? new URL(request.url).origin : null)
  )
}
