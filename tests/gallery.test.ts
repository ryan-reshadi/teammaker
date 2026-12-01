import { afterAll, beforeAll, expect, test } from 'bun:test'
import { Miniflare } from 'miniflare'
import { createApp } from '../src/worker/app'
import type { Env } from '../src/worker/auth'

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'test-gallery',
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
        env: { DB: { type: 'd1', name: 'teammaker-gallery-test' } },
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
): Promise<Response> {
  return app.request(
    `https://app.example.test${path}`,
    {
      method,
      headers: {
        ...(user ? { 'test-user': user, 'test-name': `Name ${user}` } : {}),
        Origin: env.APP_ORIGIN!,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  )
}

type Card = {
  id: string
  name: string
  ownerName: string
  visibility: string
  playerCount: number
  memberCount: number
  tags: string[]
  updatedAt: number
}

async function gallery(path = ''): Promise<Card[]> {
  const response = await call(`/api/gallery${path}`)
  expect(response.status).toBe(200)
  return ((await response.json()) as { groups: Card[] }).groups
}

async function createGroup(
  user: string,
  name: string,
  visibility: 'public' | 'transparent' | 'private' = 'public',
) {
  const response = await call('/api/groups', user, 'POST', { name, visibility })
  expect(response.status).toBe(201)
  return ((await response.json()) as { group: { id: string } }).group.id
}

test('only live public and transparent groups are listed', async () => {
  const publicId = await createGroup('list-owner', 'Listed public', 'public')
  const transparentId = await createGroup(
    'list-owner',
    'Listed transparent',
    'transparent',
  )
  await createGroup('list-owner', 'Hidden private', 'private')
  const archived = await createGroup('list-owner', 'Archived public', 'public')
  expect((await call(`/api/groups/${archived}`, 'list-owner', 'DELETE')).status).toBe(
    200,
  )

  const cards = await gallery()
  const ids = cards.map((card) => card.id)
  expect(ids).toContain(publicId)
  expect(ids).toContain(transparentId)
  expect(cards.some((card) => card.name === 'Hidden private')).toBe(false)
  expect(cards.some((card) => card.name === 'Archived public')).toBe(false)
  expect(
    cards.find((card) => card.id === transparentId)?.visibility,
  ).toBe('transparent')

  // Nothing sensitive leaves the endpoint.
  const card = cards.find((entry) => entry.id === publicId)!
  expect(Object.keys(card).sort()).toEqual(
    [
      'id',
      'memberCount',
      'name',
      'ownerName',
      'playerCount',
      'tags',
      'updatedAt',
      'visibility',
    ].sort(),
  )
})

test('search matches name, owner, tag and player, case-insensitively', async () => {
  const id = await createGroup('search-owner', 'Night Shift')

  await call(`/api/groups/${id}/tags`, 'search-owner', 'POST', {
    label: 'Sniper',
  })
  await call(`/api/groups/${id}/players`, 'search-owner', 'POST', {
    players: [{ name: 'Widowmaker', skill: 6 }],
  })

  expect((await gallery('?q=night')).map((card) => card.id)).toEqual([id])
  expect((await gallery('?q=SEARCH-OWNER')).map((card) => card.id)).toEqual([id])
  expect((await gallery('?q=sniper')).map((card) => card.id)).toEqual([id])
  expect((await gallery('?q=widow')).map((card) => card.id)).toEqual([id])
  expect(await gallery('?q=nothing-matches-this')).toEqual([])
})

test('wildcards in a query are literal, not patterns', async () => {
  const percent = await createGroup('like-owner', '100% Club')
  const underscore = await createGroup('like-owner', '100_Club')
  const other = await createGroup('like-owner', '100XClub')

  const percentHits = (await gallery('?q=%25')).map((card) => card.id)
  expect(percentHits).toContain(percent)
  expect(percentHits).not.toContain(underscore)
  expect(percentHits).not.toContain(other)

  const underscoreHits = (await gallery('?q=_')).map((card) => card.id)
  expect(underscoreHits).toContain(underscore)
  expect(underscoreHits).not.toContain(percent)
  expect(underscoreHits).not.toContain(other)
})

test('paging is stable and non-overlapping', async () => {
  const ids: string[] = []
  for (let index = 1; index <= 25; index += 1)
    ids.push(
      await createGroup('page-owner', `Page ${String(index).padStart(2, '0')}`),
    )

  const first = await call('/api/gallery?q=Page%20&offset=0')
  expect(first.status).toBe(200)
  const firstBody = (await first.json()) as {
    groups: Card[]
    nextOffset: number | null
  }
  expect(firstBody.groups).toHaveLength(24)
  expect(firstBody.nextOffset).toBe(24)

  const second = await call('/api/gallery?q=Page%20&offset=24')
  const secondBody = (await second.json()) as {
    groups: Card[]
    nextOffset: number | null
  }
  expect(secondBody.groups).toHaveLength(1)
  expect(secondBody.nextOffset).toBeNull()

  const seen = new Set(firstBody.groups.map((card) => card.id))
  expect(secondBody.groups.some((card) => seen.has(card.id))).toBe(false)
  expect(new Set([...firstBody.groups, ...secondBody.groups].map((c) => c.id))).toEqual(
    new Set(ids),
  )

  // An oversized offset is capped rather than rejected.
  expect((await call('/api/gallery?offset=9999')).status).toBe(200)
})

test('the gallery is readable signed out and rate limited', async () => {
  expect((await call('/api/gallery')).status).toBe(200)

  const headers = {
    'cf-connecting-ip': '203.0.113.9',
    Origin: env.APP_ORIGIN!,
  }
  let limited: Response | null = null
  for (let index = 0; index < 61; index += 1) {
    const response = await app.request(
      'https://app.example.test/api/gallery',
      { headers },
      env,
    )
    if (response.status === 429) {
      limited = response
      break
    }
  }
  expect(limited?.status).toBe(429)
  expect(limited?.headers.get('Retry-After')).toBe('60')
})
