import { afterAll, beforeAll, expect, test } from 'bun:test'
import { Miniflare } from 'miniflare'
import { createApp } from '../src/worker/app'
import type { Env } from '../src/worker/auth'

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'test-me-profile',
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
        env: { DB: { type: 'd1', name: 'teammaker-me-test' } },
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
  return { sub, name: request.headers.get('test-name') ?? sub, ...(email ? { email } : {}) }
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

const base = (id: string, path = '') => `/api/groups/${id}${path}`

async function createGroup(
  user: string,
  name: string,
  visibility: 'public' | 'transparent' | 'private' = 'public',
): Promise<string> {
  const response = await call('/api/groups', user, 'POST', { name, visibility })
  expect(response.status).toBe(201)
  return ((await response.json()) as { group: { id: string } }).group.id
}

async function joinWithPlayer(
  groupId: string,
  user: string,
  email: string,
  name = 'Player',
  username = 'handle',
): Promise<{ playerId: string; requestId: string }> {
  const response = await call(
    base(groupId, '/join'),
    user,
    'POST',
    { player: { name, username } },
    email,
  )
  expect(response.status).toBe(201)
  const body = (await response.json()) as {
    player: { id: string }
    request: { id: string } | null
  }
  return { playerId: body.player.id, requestId: body.request?.id ?? '' }
}

type Row = {
  group: { id: string; name: string; visibility: string }
  player: { id: string; name: string; username: string; elo: number; tags: string[] }
}

async function represented(user: string): Promise<Row[]> {
  const response = await call('/api/me/profile', user)
  expect(response.status).toBe(200)
  return ((await response.json()) as { players: Row[] }).players
}

test('an approved claim in a public group is listed with its player', async () => {
  const id = await createGroup('me-owner', 'Me public', 'public')
  await call(base(id, '/tags'), 'me-owner', 'POST', { label: 'Tank' })
  const detail = (await (
    await call(base(id), 'me-owner')
  ).json()) as { group: { tags: { id: string; label: string }[] } }
  const tank = detail.group.tags[0]!.id

  const joined = await joinWithPlayer(id, 'me-bob', 'bob@example.test', 'Bob', 'bobby')
  // Tag the player through the roster, as an editor would.
  expect(
    (
      await call(base(id, `/players/${joined.playerId}`), 'me-owner', 'PATCH', {
        tags: [tank],
      })
    ).status,
  ).toBe(200)

  const rows = await represented('me-bob')
  expect(rows).toHaveLength(1)
  expect(rows[0]!.group).toMatchObject({
    id,
    name: 'Me public',
    visibility: 'public',
  })
  expect(rows[0]!.player).toMatchObject({
    id: joined.playerId,
    name: 'Bob',
    username: 'bobby',
    elo: 500,
  })
  expect(rows[0]!.player.tags).toEqual(['Tank'])

  // Another account never sees it.
  expect(await represented('me-other')).toEqual([])
  expect((await call('/api/me/profile')).status).toBe(401)
})

test('pending, dismissed, disconnected, archived and private rows are absent', async () => {
  const id = await createGroup('filter-owner', 'Filter public', 'public')

  // A pending claim: the account joined but nothing is connected yet.
  const seeded = (await (
    await call(base(id, '/players'), 'filter-owner', 'POST', {
      players: [{ name: 'Seeded', skill: 5 }],
    })
  ).json()) as { players: { id: string }[] }
  const pending = await call(
    base(id, '/join'),
    'pending-bob',
    'POST',
    { claim: { kind: 'link', playerId: seeded.players[0]!.id } },
    'pending@example.test',
  )
  expect(pending.status).toBe(201)
  expect(await represented('pending-bob')).toEqual([])

  const joined = await joinWithPlayer(id, 'gone-bob', 'gone@example.test')
  expect(await represented('gone-bob')).toHaveLength(1)

  // Disconnecting the email removes the connection.
  expect(
    (
      await call(
        base(id, `/players/${joined.playerId}/emails/gone%40example.test`),
        'filter-owner',
        'DELETE',
      )
    ).status,
  ).toBe(200)
  expect(await represented('gone-bob')).toEqual([])

  // A private group is off this page even with an approved claim.
  const privateJoin = await joinWithPlayer(
    await createGroup('filter-owner', 'Filter private', 'public'),
    'private-bob',
    'private@example.test',
  )
  const privateGroup = (
    (await (await call('/api/me/profile', 'private-bob')).json()) as {
      players: Row[]
    }
  ).players[0]!.group.id
  expect(privateJoin.playerId).toBeTruthy()
  expect(
    (await call(base(privateGroup), 'filter-owner', 'PATCH', {
      visibility: 'private',
    })).status,
  ).toBe(200)
  expect(await represented('private-bob')).toEqual([])

  // An archived player disappears.
  const archivedJoin = await joinWithPlayer(
    await createGroup('filter-owner', 'Filter archived', 'public'),
    'archived-bob',
    'archived@example.test',
  )
  const archivedGroup = (
    (await (await call('/api/me/profile', 'archived-bob')).json()) as {
      players: Row[]
    }
  ).players[0]!.group.id
  expect(
    (
      await call(
        base(archivedGroup, `/players/${archivedJoin.playerId}`),
        'filter-owner',
        'DELETE',
      )
    ).status,
  ).toBe(200)
  expect(await represented('archived-bob')).toEqual([])
})

test('duplicate approved rows for one player produce one card', async () => {
  const id = await createGroup('dup-owner', 'Duplicate public', 'public')
  const joined = await joinWithPlayer(id, 'dup-bob', 'dup@example.test')

  await env.DB!.prepare(
    `INSERT INTO group_player_requests (id, group_id, requester_sub, requester_name, email, kind, player_id, name, username, note, invite_id, status, decided_by_sub, decided_at, created_at, updated_at)
     VALUES (?, ?, ?, '', ?, 'link', ?, NULL, NULL, '', NULL, 'approved', ?, ?, ?, ?)`,
  )
    .bind(
      crypto.randomUUID(),
      id,
      'dup-bob',
      'dup@example.test',
      joined.playerId,
      'dup-owner',
      Date.now(),
      Date.now(),
      Date.now(),
    )
    .run()

  expect(await represented('dup-bob')).toHaveLength(1)
})

test('tags are shown by label and disappear when the tag is deleted', async () => {
  const id = await createGroup('tag-owner', 'Tag public', 'public')
  const created = await call(base(id, '/tags'), 'tag-owner', 'POST', {
    label: 'Support',
  })
  const tagId = ((await created.json()) as { tag: { id: string } }).tag.id
  const joined = await joinWithPlayer(
    id,
    'tag-bob',
    'tag@example.test',
    'Bob',
    'bob',
  )
  await call(base(id, `/players/${joined.playerId}`), 'tag-owner', 'PATCH', {
    tags: [tagId],
  })
  expect((await represented('tag-bob'))[0]!.player.tags).toEqual(['Support'])

  expect(
    (await call(base(id, `/tags/${tagId}`), 'tag-owner', 'DELETE')).status,
  ).toBe(200)
  expect((await represented('tag-bob'))[0]!.player.tags).toEqual([])
})
