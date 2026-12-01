import { afterAll, beforeAll, expect, test } from 'bun:test'
import { Miniflare } from 'miniflare'
import { createApp } from '../src/worker/app'
import type { Env } from '../src/worker/auth'

/**
 * Bookmarks are account-level shortcuts, not permissions. These cover the
 * whole promise: you can save a group you can read, the list stays with you
 * when a seat is removed, and the lost seat is reported once rather than the
 * group quietly disappearing.
 */

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'test-bookmarks',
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
        env: { DB: { type: 'd1', name: 'teammaker-bookmarks-test' } },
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
  return { sub, name: request.headers.get('test-name') ?? sub }
})

async function call(
  path: string,
  user?: string,
  method = 'GET',
  body?: unknown,
  origin: string | null = env.APP_ORIGIN!,
): Promise<Response> {
  return app.request(
    `https://app.example.test${path}`,
    {
      method,
      headers: {
        ...(user ? { 'test-user': user, 'test-name': `Name ${user}` } : {}),
        ...(origin ? { Origin: origin } : {}),
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  )
}

type Bookmark = {
  id: string
  name: string
  role: string | null
  visibility: string | null
  accessible: boolean
  lostAt?: number
  noticedAt?: number
  addedAt: number
  playerCount: number
  memberCount: number
}

type Group = { id: string; name: string; visibility?: string }

async function createGroup(
  user: string,
  name: string,
  visibility?: 'public' | 'transparent' | 'private',
): Promise<Group> {
  const response = await call('/api/groups', user, 'POST', {
    name,
    ...(visibility ? { visibility } : {}),
  })
  expect(response.status).toBe(201)
  const { group } = (await response.json()) as { group: Group }
  return group
}

const bookmarkPath = (groupId: string) =>
  `/api/bookmarks/${encodeURIComponent(groupId)}`

const list = async (user: string): Promise<Bookmark[]> => {
  const response = await call('/api/bookmarks', user)
  expect(response.status).toBe(200)
  const body = (await response.json()) as { bookmarks: Bookmark[] }
  return body.bookmarks
}

/** The owner makes a link and the member accepts it, which writes the seat. */
async function invite(
  group: Group,
  owner: string,
  member: string,
): Promise<void> {
  const created = await call(
    `/api/groups/${group.id}/invites`,
    owner,
    'POST',
    { role: 'viewer' },
  )
  expect(created.status).toBe(201)
  const { invite: link } = (await created.json()) as {
    invite: { url: string }
  }
  const token = link.url.split('/').pop()!
  const accepted = await call(`/api/invites/${token}/accept`, member, 'POST')
  expect(accepted.status).toBe(200)
}

test('a bookmark is idempotent and lists a group the account can read', async () => {
  const group = await createGroup('bm-owner', 'Bookmarked group', 'public')

  const first = await call(bookmarkPath(group.id), 'bm-reader', 'PUT')
  expect(first.status).toBe(201)
  // Bookmarking twice must not spend the quota or move the row.
  const again = await call(bookmarkPath(group.id), 'bm-reader', 'PUT')
  expect(again.status).toBe(200)

  const saved = await list('bm-reader')
  expect(saved).toHaveLength(1)
  expect(saved[0]).toMatchObject({
    id: group.id,
    name: 'Bookmarked group',
    role: null,
    visibility: 'public',
    accessible: true,
  })
  expect(saved[0]!.lostAt).toBeUndefined()
  // Only the shortcut's own fields travel: no emails, members or invites.
  expect(Object.keys(saved[0]!).sort()).toEqual([
    'accessible',
    'addedAt',
    'id',
    'memberCount',
    'name',
    'playerCount',
    'role',
    'visibility',
  ])

  const removed = await call(bookmarkPath(group.id), 'bm-reader', 'DELETE')
  expect(removed.status).toBe(200)
  expect(await list('bm-reader')).toHaveLength(0)
})

test('a private group cannot be bookmarked by someone it was not shared with', async () => {
  const group = await createGroup('priv-owner', 'Not yours', 'private')

  const refused = await call(bookmarkPath(group.id), 'priv-stranger', 'PUT')
  // 404, not 403: the answer must not confirm the group exists.
  expect(refused.status).toBe(404)
  expect(await list('priv-stranger')).toHaveLength(0)

  const missing = await call(bookmarkPath('no-such-group'), 'priv-stranger', 'PUT')
  expect(missing.status).toBe(404)
})

test('a member keeps the bookmark when the seat is removed, and can still clear it', async () => {
  const group = await createGroup('seat-owner', 'Seat group', 'private')
  await invite(group, 'seat-owner', 'seat-member')

  expect((await call(bookmarkPath(group.id), 'seat-member', 'PUT')).status).toBe(
    201,
  )
  expect((await list('seat-member'))[0]).toMatchObject({
    accessible: true,
    role: 'viewer',
  })

  expect(
    (await call(`/api/groups/${group.id}/members/seat-member`, 'seat-owner', 'DELETE'))
      .status,
  ).toBe(200)

  const lost = (await list('seat-member'))[0]!
  expect(lost.accessible).toBe(false)
  expect(lost.lostAt).toBeGreaterThan(0)
  expect(lost.role).toBeNull()
  expect(lost.name).toBe('Seat group')

  // Removing a bookmark is allowed without access; otherwise a lost row would
  // be impossible to clean up.
  expect((await call(bookmarkPath(group.id), 'seat-member', 'DELETE')).status).toBe(
    200,
  )
  expect(await list('seat-member')).toHaveLength(0)
})

test('a listed group that turns private is reported rather than vanishing', async () => {
  const group = await createGroup('turn-owner', 'Turns private', 'public')
  expect((await call(bookmarkPath(group.id), 'turn-reader', 'PUT')).status).toBe(
    201,
  )

  expect(
    (
      await call(`/api/groups/${group.id}`, 'turn-owner', 'PATCH', {
        visibility: 'private',
      })
    ).status,
  ).toBe(200)

  const [saved] = await list('turn-reader')
  expect(saved?.accessible).toBe(false)
  expect(saved?.visibility).toBe('private')
})

test('an archived group is named in the lost list', async () => {
  const group = await createGroup('arc-owner', 'Archived group', 'private')
  await invite(group, 'arc-owner', 'arc-member')
  expect((await call(bookmarkPath(group.id), 'arc-member', 'PUT')).status).toBe(
    201,
  )

  expect((await call(`/api/groups/${group.id}`, 'arc-owner', 'DELETE')).status).toBe(
    200,
  )
  const [saved] = await list('arc-member')
  expect(saved).toMatchObject({ accessible: false, name: 'Archived group' })
})

test('access that comes back clears the lost record', async () => {
  const group = await createGroup('back-owner', 'Comes back', 'private')
  await invite(group, 'back-owner', 'back-member')
  await call(bookmarkPath(group.id), 'back-member', 'PUT')
  await call(`/api/groups/${group.id}/members/back-member`, 'back-owner', 'DELETE')

  expect((await list('back-member'))[0]?.accessible).toBe(false)

  await invite(group, 'back-owner', 'back-member')
  const [saved] = await list('back-member')
  expect(saved?.accessible).toBe(true)
  expect(saved?.lostAt).toBeUndefined()
  expect(saved?.noticedAt).toBeUndefined()
})

test('acknowledging a lost bookmark is per account and per row', async () => {
  const group = await createGroup('ack-owner', 'Ack group', 'private')
  for (const member of ['ack-one', 'ack-two']) await invite(group, 'ack-owner', member)
  for (const member of ['ack-one', 'ack-two']) {
    await call(bookmarkPath(group.id), member, 'PUT')
  }
  for (const member of ['ack-one', 'ack-two']) {
    await call(`/api/groups/${group.id}/members/${member}`, 'ack-owner', 'DELETE')
  }
  expect((await list('ack-one'))[0]?.lostAt).toBeGreaterThan(0)

  expect(
    (await call('/api/bookmarks/acknowledge', 'ack-one', 'POST')).status,
  ).toBe(200)

  expect((await list('ack-one'))[0]?.noticedAt).toBeGreaterThan(0)
  // The other account was not told by someone else's dismissal.
  expect((await list('ack-two'))[0]?.noticedAt).toBeUndefined()
})

test('bookmarks are per account, and need a same-origin session', async () => {
  const group = await createGroup('iso-owner', 'Isolated', 'public')
  await call(bookmarkPath(group.id), 'iso-one', 'PUT')

  expect(await list('iso-two')).toHaveLength(0)

  expect((await call('/api/bookmarks')).status).toBe(401)
  expect(
    (
      await call(bookmarkPath(group.id), 'iso-two', 'PUT', undefined, 'https://evil.example')
    ).status,
  ).toBe(403)
})
