/**
 * Sign in with Google: authorization code + PKCE, exchanged server-side.
 *
 * The browser only ever carries a short-lived sealed handshake cookie, so a
 * stolen `state` is useless without it and the client secret never leaves the
 * worker. The ID token is checked against Google's published keys rather than
 * trusted as JSON.
 */
import { isSameOriginRequest } from '@freebuff/auth'
import type { Hono } from 'hono'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import {
  appOrigin,
  currentUser,
  getAuth,
  googleCredentials,
  type Env,
  type GoogleCredentials,
} from './auth'
import { ensureSchema } from './db'
import type { AppContext } from './guard'
import { resolveIdentity, type GoogleProfile } from './identity'
import { allowRequest, clientKey, hostPlatform } from './limit'
import {
  OAUTH_COOKIE,
  SESSION_COOKIE,
  accountsCookie,
  clearCookie,
  cookie,
  forgetAccount,
  issueSession,
  open,
  randomToken,
  readAccounts,
  readCookie,
  sameAccounts,
  seal,
  sha256Base64Url,
  timingSafeEqual,
} from './session'

const AUTH_ENDPOINT = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token'
const JWKS = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
)
/** Long enough for a consent screen, short enough to be worthless later. */
const HANDSHAKE_SECONDS = 10 * 60
const MAX_RETURN_TO = 512

type Handshake = {
  state: string
  verifier: string
  nonce: string
  returnTo: string
  exp: number
}

export type ExchangeInput = {
  code: string
  verifier: string
  nonce: string
  redirectUri: string
  clientId: string
  clientSecret: string
}

/** The token endpoint is the only part a test ever needs to replace. */
export type GoogleDeps = {
  exchange(input: ExchangeInput): Promise<GoogleProfile>
}

const redirectUri = (config: GoogleCredentials): string =>
  `${config.origin}/auth/google/callback`

export async function exchangeCode(
  input: ExchangeInput,
): Promise<GoogleProfile> {
  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code: input.code,
      client_id: input.clientId,
      client_secret: input.clientSecret,
      redirect_uri: input.redirectUri,
      grant_type: 'authorization_code',
      code_verifier: input.verifier,
    }),
  })
  if (!response.ok)
    throw new Error(`Google token exchange failed with ${response.status}`)
  const tokens = (await response.json()) as { id_token?: unknown }
  if (typeof tokens.id_token !== 'string')
    throw new Error('Google returned no ID token')
  const { payload } = await jwtVerify(tokens.id_token, JWKS, {
    // Google has used both the scheme-full and bare issuer forms.
    issuer: ['https://accounts.google.com', 'accounts.google.com'],
    audience: input.clientId,
  })
  if (payload.nonce !== input.nonce)
    throw new Error('Google ID token did not match this sign-in')
  if (typeof payload.sub !== 'string' || !payload.sub)
    throw new Error('Google ID token had no subject')
  return {
    sub: payload.sub,
    name: typeof payload.name === 'string' ? payload.name : '',
    email: typeof payload.email === 'string' ? payload.email : '',
    emailVerified:
      payload.email_verified === true || payload.email_verified === 'true',
  }
}

export const defaultGoogleDeps: GoogleDeps = { exchange: exchangeCode }

/**
 * Only a path inside this app is a safe place to land. Anything absolute,
 * protocol-relative or escaped would turn the callback into an open redirect.
 */
export function safeReturnTo(value: string | undefined): string {
  if (!value || value.length > MAX_RETURN_TO) return '/'
  if (!value.startsWith('/')) return '/'
  if (value.startsWith('//') || value.startsWith('/\\')) return '/'
  if (/[\u0000-\u001f\\]/.test(value)) return '/'
  return value
}

const handshakeCookie = (value: string, secure: boolean): string =>
  cookie(OAUTH_COOKIE, value, { maxAge: HANDSHAKE_SECONDS, secure })

/**
 * Clears the Freebuff cookie through the SDK, so its own `Path` attributes are
 * the ones that remove it. During the transition a stale Freebuff cookie would
 * otherwise sign the visitor straight back in.
 */
async function freebuffSignOut(
  request: Request,
  env: Env,
  origin: string,
): Promise<string[]> {
  const auth = getAuth(env)
  if (!auth) return []
  try {
    const headers = new Headers(request.headers)
    if (!headers.get('origin')) headers.set('origin', origin)
    const inner = new Request(new URL('/auth/freebuff/signout', origin), {
      method: 'POST',
      headers,
    })
    const response = await auth.wrap(
      () => new Response(null, { status: 404 }),
    )(inner)
    return response.headers.getSetCookie?.() ?? []
  } catch {
    return []
  }
}

export function registerGoogleRoutes(
  app: Hono<AppContext>,
  deps: GoogleDeps = defaultGoogleDeps,
): void {
  app.get('/auth/google/start', async (c) => {
    const config = googleCredentials(c.env)
    if (!config)
      return c.json({ error: 'Google sign-in is not configured.' }, 503)
    if (
      !allowRequest(
        `google-start:${clientKey(c.req.raw, hostPlatform(c.env))}`,
        30,
        60_000,
      )
    ) {
      c.header('Retry-After', '60')
      return c.json(
        { error: 'Too many sign-in attempts. Please try again shortly.' },
        429,
      )
    }

    const secure = config.origin.startsWith('https:')
    const state = randomToken(32)
    const verifier = randomToken(32)
    const nonce = randomToken(16)
    const handshake: Handshake = {
      state,
      verifier,
      nonce,
      returnTo: safeReturnTo(c.req.query('returnTo')),
      exp: Date.now() + HANDSHAKE_SECONDS * 1000,
    }

    const url = new URL(AUTH_ENDPOINT)
    url.searchParams.set('client_id', config.clientId)
    url.searchParams.set('redirect_uri', redirectUri(config))
    url.searchParams.set('response_type', 'code')
    url.searchParams.set('scope', 'openid email profile')
    url.searchParams.set('state', state)
    url.searchParams.set('nonce', nonce)
    url.searchParams.set('code_challenge', await sha256Base64Url(verifier))
    url.searchParams.set('code_challenge_method', 'S256')
    url.searchParams.set('prompt', 'select_account')

    c.header('Cache-Control', 'private, no-store')
    c.header('Set-Cookie', handshakeCookie(await seal(config.secret, handshake), secure))
    return c.redirect(url.toString(), 302)
  })

  app.get('/auth/google/callback', async (c) => {
    const config = googleCredentials(c.env)
    if (!config)
      return c.json({ error: 'Google sign-in is not configured.' }, 503)
    const secure = config.origin.startsWith('https:')

    /** Sends the visitor back where they started, flagged as a failed attempt. */
    const fail = (returnTo: string): Response => {
      const target = new URL(safeReturnTo(returnTo), config.origin)
      target.searchParams.set('auth', 'error')
      c.header('Cache-Control', 'private, no-store')
      c.header('Set-Cookie', clearCookie(OAUTH_COOKIE, secure))
      return c.redirect(target.toString(), 303)
    }

    const pending = await open<Handshake>(
      config.secret,
      readCookie(c.req.raw, OAUTH_COOKIE) ?? '',
    )
    if (!pending || !Number.isFinite(pending.exp) || pending.exp <= Date.now())
      return fail('/')
    if (!timingSafeEqual(c.req.query('state') ?? '', pending.state))
      return fail(pending.returnTo)

    const code = c.req.query('code') ?? ''
    if (!code || c.req.query('error')) return fail(pending.returnTo)
    if (!c.env.DB) return fail(pending.returnTo)

    let profile: GoogleProfile
    try {
      profile = await deps.exchange({
        code,
        verifier: pending.verifier,
        nonce: pending.nonce,
        redirectUri: redirectUri(config),
        clientId: config.clientId,
        clientSecret: config.clientSecret,
      })
    } catch (problem) {
      console.error(
        'Teammaker: Google sign-in failed',
        problem instanceof Error ? problem.message : problem,
      )
      return fail(pending.returnTo)
    }

    await ensureSchema(c.env.DB)
    const user = await resolveIdentity(c.env.DB, profile)
    const target = new URL(safeReturnTo(pending.returnTo), config.origin)
    c.header('Cache-Control', 'private, no-store')
    c.header('Set-Cookie', clearCookie(OAUTH_COOKIE, secure))
    c.header(
      'Set-Cookie',
      await issueSession(config.secret, user, secure),
      { append: true },
    )
    return c.redirect(target.toString(), 303)
  })

  app.post('/auth/google/signout', async (c) => {
    const origin = appOrigin(c.req.raw, c.env)
    if (!origin || !isSameOriginRequest(c.req.raw, origin))
      return c.json({ error: 'Cross-origin request refused.' }, 403)
    const secure = origin.startsWith('https:')
    // Read who is leaving before their session cookie is cleared, so only this
    // account leaves the remembered list; the others stay switchable.
    const user = await currentUser(c.req.raw, c.env)
    const remembered = await readAccounts(c.req.raw, c.env)
    const secret = c.env.SESSION_SECRET
    if (secret && user) {
      const kept = forgetAccount(remembered, user.sub)
      if (!sameAccounts(kept, remembered))
        c.header('Set-Cookie', await accountsCookie(kept, secret, secure), {
          append: true,
        })
    }
    for (const stale of await freebuffSignOut(c.req.raw, c.env, origin))
      c.header('Set-Cookie', stale, { append: true })
    // The SDK call above is best-effort and swallows its failures. Clearing the
    // cookie by its exact name makes sign-out stick anyway: `currentUser` would
    // otherwise accept that leftover cookie and sign the visitor back in.
    c.header(
      'Set-Cookie',
      clearCookie(
        secure ? '__Host-freebuff_session' : 'freebuff_session',
        secure,
      ),
      { append: true },
    )
    for (const cleared of [
      clearCookie(SESSION_COOKIE, secure),
      clearCookie(OAUTH_COOKIE, secure),
    ])
      c.header('Set-Cookie', cleared, { append: true })
    c.header('Cache-Control', 'private, no-store')
    return c.redirect(new URL('/', origin).toString(), 303)
  })
}
