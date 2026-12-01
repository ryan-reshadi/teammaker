import { afterAll, expect, test } from 'bun:test'
import { Miniflare } from 'miniflare'
import { createApp } from '../src/worker/app'
import { authMode, currentUser, type Env } from '../src/worker/auth'
import { backfillIdentities, ensureSchema, type Database } from '../src/worker/db'
import { resolveIdentity, type GoogleProfile } from '../src/worker/identity'
import { safeReturnTo } from '../src/worker/google'
import {
  ACCOUNTS_COOKIE,
  accountsCookie,
  issueSession,
  open,
  readAccounts,
  readSession,
  rememberAccount,
  seal,
  SESSION_COOKIE,
} from '../src/worker/session'
import { signInHref, signOutHref } from '../src/shared/auth'

const SECRET = 'a-test-session-secret-long-enough-to-be-plausible'
const ORIGIN = 'https://app.example.test'

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'auth-db',
        compatibilityDate: '2026-11-11',
        manifest: {
          mainModule: 'index.js',
          modules: {
            'index.js': {
              type: 'esm',
              contents:
                'export default { fetch() { return new Response("test") } }',
            },
          },
        },
        env: { DB: { type: 'd1', name: 'teammaker-auth-test' } },
      },
    },
  ],
  port: 0,
})
afterAll(() => runtime.dispose())

let cached: Database | undefined
async function database(): Promise<Database> {
  if (!cached) {
    const db = (await runtime.getD1Database('DB')) as unknown as Database
    await ensureSchema(db)
    cached = db
  }
  return cached
}

const envWith = async (overrides: Partial<Env> = {}): Promise<Env> => ({
  DB: await database(),
  APP_ORIGIN: ORIGIN,
  GOOGLE_CLIENT_ID: 'google-client',
  GOOGLE_CLIENT_SECRET: 'google-secret',
  SESSION_SECRET: SECRET,
  ...overrides,
})

/** Every `Set-Cookie` a response carries, as the browser would see them. */
const setCookies = (response: Response): string[] => {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[]
  }
  const list = headers.getSetCookie?.()
  if (list && list.length > 0) return list
  const single = response.headers.get('set-cookie')
  return single ? [single] : []
}

const cookiePair = (cookies: string[], name: string): string | undefined =>
  cookies.find((entry) => entry.startsWith(`${name}=`))?.split(';')[0]

test('sign-in starts at Google with PKCE and a sealed handshake', async () => {
  const env = await envWith()
  const app = createApp(async () => null)
  const response = await app.request(
    `${ORIGIN}/auth/google/start?returnTo=%2Fjoin%2Fabc`,
    {},
    env,
  )
  expect(response.status).toBe(302)
  const location = new URL(response.headers.get('location')!)
  expect(`${location.origin}${location.pathname}`).toBe(
    'https://accounts.google.com/o/oauth2/v2/auth',
  )
  expect(location.searchParams.get('client_id')).toBe('google-client')
  expect(location.searchParams.get('redirect_uri')).toBe(
    `${ORIGIN}/auth/google/callback`,
  )
  expect(location.searchParams.get('response_type')).toBe('code')
  expect(location.searchParams.get('scope')).toBe('openid email profile')
  expect(location.searchParams.get('code_challenge_method')).toBe('S256')
  expect(location.searchParams.get('code_challenge')).toBeTruthy()
  expect(location.searchParams.get('state')!.length).toBeGreaterThan(20)

  const handshake = cookiePair(setCookies(response), 'teammaker_oauth')!
  const sealed = handshake.slice(handshake.indexOf('=') + 1)
  const pending = await open<{ state: string; verifier: string; returnTo: string }>(
    SECRET,
    sealed,
  )
  expect(pending?.state).toBe(location.searchParams.get('state')!)
  expect(pending?.verifier).toBeTruthy()
  expect(pending?.returnTo).toBe('/join/abc')
})

test('only a path inside the app is a safe place to land', () => {
  expect(safeReturnTo(undefined)).toBe('/')
  expect(safeReturnTo('/join/abc')).toBe('/join/abc')
  expect(safeReturnTo('//evil.example')).toBe('/')
  expect(safeReturnTo('/\\evil.example')).toBe('/')
  expect(safeReturnTo('https://evil.example')).toBe('/')
  expect(safeReturnTo('/\r\nSet-Cookie: x=1')).toBe('/')
})

test('a callback without a handshake or with another state is refused', async () => {
  const env = await envWith()
  const app = createApp(async () => null)

  const none = await app.request(
    `${ORIGIN}/auth/google/callback?code=c&state=x`,
    {},
    env,
  )
  expect(none.status).toBe(303)
  expect(none.headers.get('location')!).toBe(`${ORIGIN}/?auth=error`)
  expect(cookiePair(setCookies(none), SESSION_COOKIE)).toBeUndefined()

  const start = await app.request(`${ORIGIN}/auth/google/start`, {}, env)
  const handshake = cookiePair(setCookies(start), 'teammaker_oauth')!
  const wrong = await app.request(
    `${ORIGIN}/auth/google/callback?code=c&state=forged`,
    { headers: { cookie: handshake } },
    env,
  )
  expect(wrong.headers.get('location')!).toBe(`${ORIGIN}/?auth=error`)
  expect(cookiePair(setCookies(wrong), SESSION_COOKIE)).toBeUndefined()
})

test('a Google sign-in keeps the account it belongs to and its groups', async () => {
  const env = await envWith()
  const db = env.DB!
  await db
    .prepare(
      `INSERT INTO groups (id, owner_sub, owner_name, owner_email, name, k_factor, rev, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 32, 0, ?, ?)`,
    )
    .bind('group-alice', 'freebuff:alice', 'Alice', 'alice@example.test', 'Alice group', 1, 1)
    .run()
  // What the first cold start after the switch does for every existing account.
  await backfillIdentities(db)

  const backfilled = await db
    .prepare(
      "SELECT provider, user_sub FROM user_identities WHERE provider = 'freebuff' AND user_sub = ?",
    )
    .bind('freebuff:alice')
    .all<{ provider: string; user_sub: string }>()
  expect(backfilled.results).toEqual([
    { provider: 'freebuff', user_sub: 'freebuff:alice' },
  ])

  const alice: GoogleProfile = {
    sub: 'google-oauth2|1001',
    name: 'Alice G',
    email: 'alice@example.test',
    emailVerified: true,
  }
  let exchanged = 0
  const app = createApp(currentUser, {
    exchange: async (input) => {
      exchanged += 1
      expect(input.redirectUri).toBe(`${ORIGIN}/auth/google/callback`)
      expect(input.nonce).toBeTruthy()
      return alice
    },
  })

  const start = await app.request(
    `${ORIGIN}/auth/google/start?returnTo=%2F`,
    {},
    env,
  )
  const handshake = cookiePair(setCookies(start), 'teammaker_oauth')!
  const state = new URL(start.headers.get('location')!).searchParams.get('state')!
  const callback = await app.request(
    `${ORIGIN}/auth/google/callback?code=code-1&state=${state}`,
    { headers: { cookie: handshake } },
    env,
  )
  expect(callback.status).toBe(303)
  expect(callback.headers.get('location')).toBe(`${ORIGIN}/`)
  expect(exchanged).toBe(1)

  const cookieOnly = cookiePair(setCookies(callback), SESSION_COOKIE)!
  expect(cookieOnly).toBeTruthy()

  const sessionBody = (await (
    await app.request(
      `${ORIGIN}/api/session`,
      { headers: { cookie: cookieOnly } },
      env,
    )
  ).json()) as {
    mode: string
    user: { sub: string; email: string }
  }
  expect(sessionBody).toMatchObject({
    mode: 'google',
    user: { sub: 'freebuff:alice', email: 'alice@example.test' },
  })

  const listed = (await (
    await app.request(
      `${ORIGIN}/api/groups`,
      { headers: { cookie: cookieOnly } },
      env,
    )
  ).json()) as { groups: { name: string }[] }
  expect(listed.groups.map((group) => group.name)).toEqual(['Alice group'])

  // The same token signs in again as the same account, without a new one.
  const again = await resolveIdentity(db, alice)
  expect(again.sub).toBe('freebuff:alice')

  // A different Google account is a different account, with nothing shared.
  const stranger = await resolveIdentity(db, {
    sub: 'google-oauth2|2002',
    name: 'Bob',
    email: 'bob@example.test',
    emailVerified: true,
  })
  expect(stranger.sub).toBe('google:google-oauth2|2002')
  const other = await app.request(
    `${ORIGIN}/api/groups`,
    { headers: { cookie: await sessionFor(stranger) } },
    env,
  )
  expect(((await other.json()) as { groups: unknown[] }).groups).toEqual([])
})

test('an unverified address never takes over an existing account', async () => {
  const db = await database()
  const claim = await resolveIdentity(db, {
    sub: 'google-oauth2|3003',
    name: 'Impostor',
    email: 'alice@example.test',
    emailVerified: false,
  })
  expect(claim.sub).toBe('google:google-oauth2|3003')
})

/** A cookie for an account, straight from the signer. */
const sessionFor = (user: { sub: string; name: string; email: string }) =>
  issueSession(SECRET, user, true)

test('a session cookie is signed, expires, and cannot be edited', async () => {
  const issued = await issueSession(SECRET, { sub: 'freebuff:alice' }, false)
  const pair = issued.split(';')[0]
  const request = (cookie: string) =>
    new Request(`${ORIGIN}/`, { headers: { cookie } })

  const fresh = await readSession(request(pair), { SESSION_SECRET: SECRET })
  expect(fresh?.user.sub).toBe('freebuff:alice')
  expect(fresh?.stale).toBe(false)

  const later = Date.now() + 2 * 24 * 60 * 60 * 1000
  const older = await readSession(request(pair), { SESSION_SECRET: SECRET }, later)
  expect(older?.stale).toBe(true)

  const expired = await readSession(
    request(pair),
    { SESSION_SECRET: SECRET },
    Date.now() + 31 * 24 * 60 * 60 * 1000,
  )
  expect(expired).toBeNull()

  const [name, value] = pair.split('=')
  const tampered = `${name}=${value.slice(0, -2)}aa`
  expect(
    await readSession(request(tampered), { SESSION_SECRET: SECRET }),
  ).toBeNull()
  expect(
    await readSession(request(pair), { SESSION_SECRET: 'another-secret' }),
  ).toBeNull()
  expect(await readSession(request(pair), {})).toBeNull()
})

test('signing out clears both providers and keeps other remembered accounts', async () => {
  const env = await envWith()
  const app = createApp(async () => null)
  const signedIn = await issueSession(SECRET, { sub: 'freebuff:alice' }, true)
  const remembered = await accountsCookie(
    rememberAccount([{ sub: 'freebuff:bob', name: 'Bob' }], {
      sub: 'freebuff:alice',
      name: 'Alice',
    }),
    SECRET,
    true,
  )

  const refused = await app.request(
    `${ORIGIN}/auth/google/signout`,
    { method: 'POST', headers: { origin: 'https://evil.example' } },
    env,
  )
  expect(refused.status).toBe(403)

  const response = await app.request(
    `${ORIGIN}/auth/google/signout`,
    {
      method: 'POST',
      headers: {
        origin: ORIGIN,
        cookie: `${signedIn.split(';')[0]}; ${remembered.split(';')[0]}`,
      },
    },
    env,
  )
  expect(response.status).toBe(303)
  expect(response.headers.get('location')).toBe(`${ORIGIN}/`)
  const cleared = setCookies(response).filter((entry) =>
    entry.includes('Max-Age=0'),
  )
  expect(cleared.some((entry) => entry.startsWith(`${SESSION_COOKIE}=`))).toBe(
    true,
  )
  expect(
    cleared.some((entry) => entry.startsWith('teammaker_oauth=')),
  ).toBe(true)
  // The legacy Freebuff cookie is cleared by name: its remote revocation is
  // best-effort, and a surviving cookie signs the visitor straight back in.
  expect(
    cleared.some((entry) => entry.startsWith('__Host-freebuff_session=')),
  ).toBe(true)
  // Only the account that signed out leaves the switcher.
  const kept = cookiePair(setCookies(response), ACCOUNTS_COOKIE)
  expect(kept).toBeTruthy()
  expect(
    await readAccounts(
      new Request(`${ORIGIN}/`, { headers: { cookie: kept! } }),
      env,
    ),
  ).toEqual([{ sub: 'freebuff:bob', name: 'Bob' }])
})

test('the reported mode follows the configured provider', () => {
  const request = new Request(`${ORIGIN}/api/session`)
  expect(
    authMode(request, {
      APP_ORIGIN: ORIGIN,
      GOOGLE_CLIENT_ID: 'id',
      GOOGLE_CLIENT_SECRET: 'secret',
      SESSION_SECRET: SECRET,
    }),
  ).toBe('google')
  expect(
    authMode(request, {
      APP_ORIGIN: ORIGIN,
      FREEBUFF_CLIENT_ID: 'id',
    }),
  ).toBe('freebuff')
  expect(authMode(request, { APP_ORIGIN: ORIGIN })).toBe('setup')
  expect(
    authMode(new Request('http://localhost:8787/api/session'), { DB: undefined }),
  ).toBe('local')
})

test('the client points at the provider it was told about', () => {
  expect(signInHref('google', '/join/abc')).toBe(
    '/auth/google/start?returnTo=%2Fjoin%2Fabc',
  )
  expect(signInHref('freebuff', '/')).toBe(
    '/auth/freebuff/signin?returnTo=%2F&prompt=select_account',
  )
  expect(signInHref('setup', '/')).toBeUndefined()
  expect(signInHref('local', '/')).toBeUndefined()
  expect(signOutHref('google')).toBe('/auth/google/signout')
  expect(signOutHref('freebuff')).toBe('/auth/freebuff/signout')
})

test('a sealed handshake cannot be opened without the secret', async () => {
  const sealed = await seal(SECRET, { state: 'abc' })
  expect(await open(SECRET, sealed)).toEqual({ state: 'abc' })
  expect(await open('another-secret', sealed)).toBeNull()
  expect(await open(SECRET, 'not-a-seal')).toBeNull()
})

const aliceAccount = {
  sub: 'freebuff:alice',
  name: 'Alice',
  email: 'alice@example.test',
}
const bobAccount = { sub: 'freebuff:bob', name: 'Bob' }

test('a remembered-accounts cookie is sealed and cannot be edited', async () => {
  const env = await envWith()
  const issued = await accountsCookie([aliceAccount, bobAccount], SECRET, true)
  const pair = issued.split(';')[0]!
  const request = (cookie: string) =>
    new Request(`${ORIGIN}/`, { headers: { cookie } })

  expect(await readAccounts(request(pair), env)).toEqual([
    aliceAccount,
    bobAccount,
  ])
  expect(await readAccounts(request(pair), {})).toEqual([])
  expect(
    await readAccounts(request(pair), { SESSION_SECRET: 'another-secret' }),
  ).toEqual([])

  const [name, value] = pair.split('=')
  const tampered = `${name}=${value!.slice(0, -2)}aa`
  expect(await readAccounts(request(tampered), env)).toEqual([])
})

test('the session remembers every account signed in on this device', async () => {
  const env = await envWith()
  const app = createApp(currentUser)
  const remembered = await accountsCookie([bobAccount], SECRET, true)
  const session = await issueSession(SECRET, aliceAccount, true)

  const response = await app.request(
    `${ORIGIN}/api/session`,
    {
      headers: {
        cookie: `${remembered.split(';')[0]}; ${session.split(';')[0]}`,
      },
    },
    env,
  )
  const body = (await response.json()) as {
    accounts: { sub: string }[]
  }
  expect(body.accounts).toEqual([aliceAccount, bobAccount])

  const updated = cookiePair(setCookies(response), ACCOUNTS_COOKIE)
  expect(updated).toBeTruthy()
  expect(
    await open(SECRET, updated!.slice(updated!.indexOf('=') + 1)),
  ).toMatchObject({ v: 1, accounts: [aliceAccount, bobAccount] })
})

test('a remembered account switches without the provider', async () => {
  const env = await envWith()
  const app = createApp(currentUser)
  const accounts = await accountsCookie(
    rememberAccount([bobAccount], aliceAccount),
    SECRET,
    true,
  )
  const session = await issueSession(SECRET, aliceAccount, true)
  const cookie = `${accounts.split(';')[0]}; ${session.split(';')[0]}`
  const switchTo = (sub: string, origin = ORIGIN) =>
    app.request(
      `${ORIGIN}/api/accounts/switch`,
      {
        method: 'POST',
        headers: {
          origin,
          'content-type': 'application/x-www-form-urlencoded',
          cookie,
        },
        body: new URLSearchParams({ sub }).toString(),
      },
      env,
    )

  // Only an identity already in the sealed cookie is ever accepted.
  expect((await switchTo('freebuff:mallory')).status).toBe(400)
  expect((await switchTo('freebuff:bob', 'https://evil.example')).status).toBe(
    403,
  )

  const switched = await switchTo('freebuff:bob')
  expect(switched.status).toBe(303)
  expect(switched.headers.get('location')).toBe(`${ORIGIN}/`)
  const nextSession = cookiePair(setCookies(switched), SESSION_COOKIE)
  expect(nextSession).toBeTruthy()
  const who = (await (
    await app.request(
      `${ORIGIN}/api/session`,
      { headers: { cookie: nextSession! } },
      env,
    )
  ).json()) as { user: { sub: string } }
  expect(who.user.sub).toBe('freebuff:bob')
})

test('forgetting an account removes only that entry', async () => {
  const env = await envWith()
  const app = createApp(currentUser)
  const accounts = await accountsCookie(
    rememberAccount([bobAccount], aliceAccount),
    SECRET,
    true,
  )
  const pair = accounts.split(';')[0]!

  const response = await app.request(
    `${ORIGIN}/api/accounts/forget`,
    {
      method: 'POST',
      headers: {
        origin: ORIGIN,
        'content-type': 'application/x-www-form-urlencoded',
        cookie: pair,
      },
      body: new URLSearchParams({ sub: bobAccount.sub }).toString(),
    },
    env,
  )
  expect(response.status).toBe(303)
  const kept = cookiePair(setCookies(response), ACCOUNTS_COOKIE)
  expect(kept).toBeTruthy()
  expect(
    await readAccounts(
      new Request(`${ORIGIN}/`, { headers: { cookie: kept! } }),
      env,
    ),
  ).toEqual([aliceAccount])
})
