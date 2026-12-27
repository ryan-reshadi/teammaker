import { afterAll, beforeAll, expect, test } from 'bun:test'
import { Miniflare } from 'miniflare'
import { createApp } from '../src/worker/app'
import type { Env } from '../src/worker/auth'

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'test-realtime',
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
        env: { DB: { type: 'd1', name: 'teammaker-realtime-test' } },
      },
    },
  ],
  port: 0,
})

let env: Env
beforeAll(async () => {
  const db = await runtime.getD1Database('DB')
  env = {
    DB: db as unknown as D1Database,
    APP_ORIGIN: 'https://app.example.test',
    ASSETS: {
      fetch: async () => new Response('public page'),
    } as unknown as Fetcher,
  }
}, 20_000)
afterAll(() => runtime.dispose())

/** A stand-in hub that records what the Worker asks it to do. */
const tickets: Record<string, unknown>[] = []
const published: { room: string; event: string; rev: number }[] = []
const realtime = {
  idFromName: (name: string) => name,
  get: () => ({
    fetch: async (request: Request) => {
      const url = new URL(request.url)
      const body = (await request.json()) as {
        room: string
        event?: string
        data?: { rev: number }
      }
      if (url.pathname === '/ticket') {
        tickets.push(body)
        return Response.json({
          ticket: 'ticket-1',
          expiresAt: Date.now() + 30_000,
          websocketUrl: 'wss://hub.example.test/socket',
        })
      }
      published.push({ room: body.room, event: body.event!, rev: body.data!.rev })
      return Response.json({ ok: true })
    },
  }),
}

const app = createApp(async (request) => {
  const sub = request.headers.get('test-user')
  if (!sub) return null
  return { sub, name: request.headers.get('test-name') ?? sub }
})

async function call(
  path: string,
  user?: string,
  method = 'GET',
  body?: unknown,
  target = env,
  origin = env.APP_ORIGIN!,
): Promise<Response> {
  return app.request(
    `https://app.example.test${path}`,
    {
      method,
      headers: {
        ...(user ? { 'test-user': user, 'test-name': `Name ${user}` } : {}),
        Origin: origin,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    target,
  )
}

/** Waits for the best-effort publish, which runs beside the response. */
async function settle() {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (published.length > 0) return
    await new Promise((resolve) => setTimeout(resolve, 10))
  }
}

async function groupFor(user: string): Promise<string> {
  const created = await call('/api/groups', user, 'POST', { name: 'Live group' })
  expect(created.status).toBe(201)
  return ((await created.json()) as { group: { id: string } }).group.id
}

const liveEnv = () => ({ ...env, REALTIME: realtime as never })

test('the session advertises presence only when there is a room binding', async () => {
  expect(await (await call('/api/session', 'member')).json()).toMatchObject({ realtime: false })
  const live = await call('/api/session', 'member', 'GET', undefined, liveEnv())
  expect(await live.json()).toMatchObject({ realtime: true })
})

test('a member receives a ticket whose capabilities the server chose', async () => {
  const owner = 'live-owner'
  const groupId = await groupFor(owner)
  const response = await call(
    `/api/groups/${groupId}/realtime-ticket`,
    owner,
    'POST',
    undefined,
    liveEnv(),
  )
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  const body = (await response.json()) as {
    ticket: string
    expiresAt: number
    websocketUrl: string
    name: string
  }
  expect(body.ticket).toBe('ticket-1')
  expect(body.name).toBe('Name live-owner')
  // The browser may only listen and show presence; never publish.
  expect(tickets.at(-1)).toMatchObject({
    userId: owner,
    origin: env.APP_ORIGIN,
    publish: false,
    presence: true,
  })
  expect(String(tickets.at(-1)!.room)).toStartWith('group:')
})

test('a viewer is a member and gets a ticket; a visitor and a guest are refused', async () => {
  const owner = 'live-viewer-owner'
  const groupId = await groupFor(owner)
  const invited = await call(`/api/groups/${groupId}/invites`, owner, 'POST', {
    role: 'viewer',
  })
  const { invite } = (await invited.json()) as { invite: { url: string } }
  const token = invite.url.split('/').pop()!
  expect((await call(`/api/invites/${token}/accept`, 'live-viewer', 'POST')).status).toBe(
    200,
  )
  expect(
    (
      await call(
        `/api/groups/${groupId}/realtime-ticket`,
        'live-viewer',
        'POST',
        undefined,
        liveEnv(),
      )
    ).status,
  ).toBe(200)

  const publicGroup = await groupFor('live-public-owner')
  await call(`/api/groups/${publicGroup}`, 'live-public-owner', 'PATCH', {
    visibility: 'public',
  })
  const visitor = await call(
    `/api/groups/${publicGroup}/realtime-ticket`,
    'live-stranger',
    'POST',
    undefined,
    liveEnv(),
  )
  expect(visitor.status).toBe(403)

  const anonymous = await call(
    `/api/groups/${publicGroup}/realtime-ticket`,
    undefined,
    'POST',
    undefined,
    liveEnv(),
  )
  expect(anonymous.status).toBe(401)
})

test('the ticket route answers 503 where realtime is not bound', async () => {
  const groupId = await groupFor('live-unbound')
  expect(
    (await call(`/api/groups/${groupId}/realtime-ticket`, 'live-unbound', 'POST'))
      .status,
  ).toBe(503)
})

test('a foreign Origin is refused before a ticket is minted', async () => {
  const groupId = await groupFor('live-origin')
  const response = await call(
    `/api/groups/${groupId}/realtime-ticket`,
    'live-origin',
    'POST',
    undefined,
    liveEnv(),
    'https://evil.example.test',
  )
  expect(response.status).toBe(403)
})

test('a successful write is announced with its new revision', async () => {
  const owner = 'live-writer'
  const groupId = await groupFor(owner)
  published.length = 0
  const added = await call(
    `/api/groups/${groupId}/players`,
    owner,
    'POST',
    { players: [{ name: 'Ada', skill: 5 }] },
    liveEnv(),
  )
  expect(added.status).toBe(201)
  await settle()
  expect(published).toHaveLength(1)
  expect(published[0]!.event).toBe('group-rev')
  expect(published[0]!.rev).toBeGreaterThan(0)

  // A read never announces anything.
  published.length = 0
  expect(
    (await call(`/api/groups/${groupId}/players`, owner, 'GET', undefined, liveEnv()))
      .status,
  ).toBe(200)
  await new Promise((resolve) => setTimeout(resolve, 30))
  expect(published).toHaveLength(0)
})
