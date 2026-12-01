import { afterAll, beforeAll, expect, test } from 'bun:test'
import { Miniflare } from 'miniflare'
import { createApp } from '../src/worker/app'
import type { Env } from '../src/worker/auth'

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'test-visibility',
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
        env: { DB: { type: 'd1', name: 'teammaker-visibility-test' } },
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

const app = createApp(async (request) => {
  const sub = request.headers.get('test-user')
  if (!sub) return null
  const email = request.headers.get('test-email')
  return {
    sub,
    name: request.headers.get('test-name') ?? sub,
    ...(email ? { email } : {}),
  }
})

async function call(
  path: string,
  user?: string,
  method = 'GET',
  body?: unknown,
  email?: string,
): Promise<Response> {
  return app.request(
    `https://app.example.test${path}`,
    {
      method,
      headers: {
        ...(user ? { 'test-user': user, 'test-name': `Name ${user}` } : {}),
        ...(email ? { 'test-email': email } : {}),
        Origin: env.APP_ORIGIN!,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  )
}

type Detail = {
  id: string
  visibility: string
  visitor: boolean
  role: string
  members: { id: string; email?: string }[]
  memberCount: number
  tags: { id: string }[]
  allowCreateRequests: boolean
  allowRepresentRequests: boolean
  averageElo: number | null
}

async function createGroup(
  user: string,
  body: Record<string, unknown> = {},
): Promise<string> {
  const response = await call('/api/groups', user, 'POST', {
    name: 'Visibility group',
    ...body,
  })
  expect(response.status).toBe(201)
  return ((await response.json()) as { group: { id: string } }).group.id
}

const base = (id: string, path = '') => `/api/groups/${id}${path}`

async function setVisibility(
  id: string,
  owner: string,
  patch: Record<string, unknown>,
) {
  const response = await call(base(id), owner, 'PATCH', patch)
  expect(response.status).toBe(200)
  return response
}

const detailOf = async (response: Response) =>
  ((await response.json()) as { group: Detail }).group

test('a new group is private, so nobody else can see it', async () => {
  const id = await createGroup('private-owner')
  const owner = await detailOf(await call(base(id), 'private-owner'))
  expect(owner.visibility).toBe('private')
  expect(owner.visitor).toBe(false)

  expect((await call(base(id), 'private-stranger')).status).toBe(404)
  expect((await call(base(id))).status).toBe(401)
  expect((await call(base(id, '/players'), 'private-stranger')).status).toBe(404)
})

test('a transparent group is readable by any account, even without an account', async () => {
  const id = await createGroup('transparent-owner', {
    visibility: 'transparent',
  })
  const created = (await (
    await call(base(id, '/players'), 'transparent-owner', 'POST', {
      players: [{ name: 'Alice', skill: 6 }],
    })
  ).json()) as { players: { id: string }[] }
  const playerId = created.players[0]!.id
  expect(
    (
      await call(base(id, `/players/${playerId}/emails`), 'transparent-owner', 'POST', {
        email: 'alice@example.test',
      })
    ).status,
  ).toBe(201)

  const member = await detailOf(
    await call(base(id), 'transparent-friend'),
  )
  expect(member.visitor).toBe(true)
  expect(member.role).toBe('viewer')
  expect(member.visibility).toBe('transparent')
  expect(member.members).toEqual([])
  expect(member.memberCount).toBe(1)
  expect(member.averageElo).toBe(600)

  // No account at all: the roster reads, and the owner's member list does not.
  const listed = await call(base(id))
  expect(listed.status).toBe(200)
  const anonymous = await detailOf(listed)
  expect(anonymous.visitor).toBe(true)
  expect(anonymous.members).toEqual([])
  expect(anonymous.tags).toEqual([])

  const roster = await call(base(id, '/players'))
  expect(roster.status).toBe(200)
  const body = (await roster.json()) as {
    players: { name: string; emails: string[] }[]
  }
  expect(body.players.map((player) => player.name)).toEqual(['Alice'])
  expect(body.players[0]!.emails).toEqual([])
})

test('a public group reads the same way and records its flags', async () => {
  const id = await createGroup('public-owner', { visibility: 'public' })
  const detail = await detailOf(await call(base(id)))
  expect(detail.visibility).toBe('public')
  expect(detail.visitor).toBe(true)
  expect(detail.allowCreateRequests).toBe(true)
  expect(detail.allowRepresentRequests).toBe(true)
  expect(detail.averageElo).toBeNull()

  const settings = await call(base(id, '/settings'), 'public-owner', 'PUT', {
    kFactor: 24,
  })
  expect(settings.status).toBe(200)
  expect((await call(base(id, '/matches'))).status).toBe(200)
  expect((await call(base(id, '/rev'))).status).toBe(200)
})

test('a visitor may read and build but never write', async () => {
  const id = await createGroup('visitor-owner', { visibility: 'public' })
  const tag = (
    (await (
      await call(base(id, '/tags'), 'visitor-owner', 'POST', {
        label: 'Tank',
      })
    ).json()) as { tag: { id: string } }
  ).tag

  const writes: [string, string, unknown?][] = [
    ['POST', '/players', { players: [{ name: 'Mallory', skill: 5 }] }],
    ['PATCH', '/players/any-player', { name: 'Renamed' }],
    ['DELETE', '/players/any-player'],
    ['POST', `/tags`],
    ['PATCH', `/tags/${tag.id}`, { label: 'Other' }],
    ['DELETE', `/tags/${tag.id}`],
    ['PUT', '/settings', { kFactor: 40 }],
    ['POST', '/matches', {}],
    ['POST', '/invites', { role: 'viewer' }],
  ]
  for (const [method, path, body] of writes) {
    const response = await call(base(id, path), 'visitor-stranger', method, body)
    expect(response.status).toBe(403)
  }

  // Membership data is not part of a visitor's read.
  expect((await call(base(id, '/members'), 'visitor-stranger')).status).toBe(403)

  // An anonymous reader cannot write at all, and gets a sign-in answer.
  const anonymous = await call(base(id, '/players'), undefined, 'POST', {
    players: [{ name: 'Nobody', skill: 5 }],
  })
  expect(anonymous.status).toBe(401)
})

test('only the owner may change visibility or the request switches', async () => {
  const id = await createGroup('settings-owner', {
    visibility: 'transparent',
  })
  const invite = await call(base(id, '/invites'), 'settings-owner', 'POST', {
    role: 'editor',
  })
  expect(invite.status).toBe(201)
  const url = ((await invite.json()) as { invite: { url: string } }).invite.url
  const token = url.split('/').pop()!
  expect(
    (await call(`/api/invites/${token}/accept`, 'settings-editor', 'POST'))
      .status,
  ).toBe(200)

  expect(
    (
      await call(base(id), 'settings-editor', 'PATCH', {
        visibility: 'public',
      })
    ).status,
  ).toBe(403)
  expect(
    (
      await call(base(id), 'settings-editor', 'PATCH', {
        allowCreateRequests: false,
      })
    ).status,
  ).toBe(403)

  await setVisibility(id, 'settings-owner', {
    visibility: 'public',
    allowCreateRequests: false,
    allowRepresentRequests: false,
  })
  const detail = await detailOf(await call(base(id), 'settings-owner'))
  expect(detail.visibility).toBe('public')
  expect(detail.allowCreateRequests).toBe(false)
  expect(detail.allowRepresentRequests).toBe(false)

  expect(
    (await call(base(id), 'settings-owner', 'PATCH', { visibility: 'listed' }))
      .status,
  ).toBe(400)
})

test('a private group stays invisible to non-members and to signed-out visitors', async () => {
  const id = await createGroup('hidden-owner', { visibility: 'public' })
  await setVisibility(id, 'hidden-owner', { visibility: 'private' })

  expect((await call(base(id), 'hidden-stranger')).status).toBe(404)
  expect((await call(base(id))).status).toBe(401)
  expect((await call(base(id, '/players'), 'hidden-stranger')).status).toBe(404)
})

test('a deleted group is gone whatever its visibility', async () => {
  const id = await createGroup('gone-owner', { visibility: 'public' })
  expect((await call(base(id), 'gone-owner', 'DELETE')).status).toBe(200)
  expect((await call(base(id), 'gone-stranger')).status).toBe(404)
  expect((await call(base(id))).status).toBe(401)
})
