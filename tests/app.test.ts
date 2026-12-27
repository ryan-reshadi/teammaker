import { afterAll, beforeAll, expect, test } from 'bun:test'
import { Miniflare } from 'miniflare'
import { compactLog, createApp } from '../src/worker/app'
import { currentUser, type Env } from '../src/worker/auth'
import {
  FLAT_K_FORMULA,
  RATING_FORMULA,
  replay,
  skillFromElo,
  type MatchInput,
  type MatchRoster,
  type RatingEvent,
} from '../src/shared/elo'
import type { Database } from '../src/worker/db'

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'test-db',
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
        env: { DB: { type: 'd1', name: 'teammaker-test' } },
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

// This identity seam exists only in the app factory. The Worker entrypoint
// never reads these test headers and always calls the real auth SDK.
const app = createApp(async (request) => {
  const sub = request.headers.get('test-user')
  return sub ? { sub } : null
})
const groupIds = new Map<string, string>()

/** Resolves (and creates) the user's group without going through `call`. */
async function groupFor(user: string): Promise<string> {
  const known = groupIds.get(user)
  if (known) return known
  const headers = {
    'test-user': user,
    Origin: env.APP_ORIGIN!,
    'Content-Type': 'application/json',
  }
  const listed = await app.request(
    'https://app.example.test/api/groups',
    { headers },
    env,
  )
  const body = (await listed.json()) as { groups: { id: string }[] }
  if (body.groups[0]) {
    groupIds.set(user, body.groups[0].id)
    return body.groups[0].id
  }
  const created = await app.request(
    'https://app.example.test/api/groups',
    { method: 'POST', headers, body: JSON.stringify({ name: `Test ${user}` }) },
    env,
  )
  const { group } = (await created.json()) as { group: { id: string } }
  groupIds.set(user, group.id)
  return group.id
}

const groupPath = async (user: string, sub: string) =>
  `/api/groups/${await groupFor(user)}${sub}`

const DATA_ROUTES = ['/api/players', '/api/matches', '/api/settings', '/api/rounds']

/** Data routes live inside the user's group; the helper scopes them for tests. */
async function call(
  path: string,
  user?: string,
  method = 'GET',
  body?: unknown,
  origin = env.APP_ORIGIN!,
): Promise<Response> {
  // A query string belongs to the route, not to the scoping decision.
  const route = path.split('?')[0]!
  const query = path.slice(route.length)
  const scopedPath =
    user && DATA_ROUTES.some((entry) => route === entry || route.startsWith(`${entry}/`))
      ? `/api/groups/${await groupFor(user)}${route.slice('/api'.length)}${query}`
      : path
  return app.request(
    `https://app.example.test${scopedPath}`,
    {
      method,
      headers: {
        ...(user ? { 'test-user': user } : {}),
        Origin: origin,
        'Content-Type': 'application/json',
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
    env,
  )
}

const roundConfig = {
  version: 2,
  teamCount: 2,
  tolerance: 200,
  spread: 100,
  teams: [
    {
      sum: 1600,
      players: [
        { id: 'a', name: 'Ada', elo: 900 },
        { id: 'b', name: 'Bo', elo: 700 },
      ],
    },
    {
      sum: 1500,
      players: [
        { id: 'c', name: 'Cy', elo: 800 },
        { id: 'd', name: 'Di', elo: 700 },
      ],
    },
  ],
  benchedIds: ['e'],
}

test('unauthenticated data routes refuse access and public assets remain public', async () => {
  for (const [path, method] of [
    ['/api/groups/missing/players', 'GET'],
    ['/api/groups/missing/players', 'POST'],
    ['/api/groups/missing/players/absent', 'PATCH'],
    ['/api/groups/missing/players/absent', 'DELETE'],
    ['/api/groups/missing/rounds', 'GET'],
    ['/api/groups/missing/matches', 'GET'],
    ['/api/groups/missing/matches', 'POST'],
    ['/api/groups/missing/matches/absent', 'PATCH'],
    ['/api/groups/missing/matches/absent', 'DELETE'],
    ['/api/groups/missing/players/absent/elo', 'POST'],
    ['/api/groups/missing/settings', 'GET'],
    ['/api/groups/missing/settings', 'PUT'],
    ['/api/groups/missing', 'GET'],
    ['/api/groups/missing', 'DELETE'],
    ['/api/groups/missing/invites', 'POST'],
  ]) {
    const response = await call(path!, undefined, method)
    expect(response.status).toBe(401)
    expect(response.headers.get('Cache-Control')).toBe('private, no-store')
  }
  expect(await (await call('/')).text()).toBe('public page')
  expect((await call('/api/health')).status).toBe(200)
})

test('players can be added in bulk, renamed, rated, benched and removed by their owner only', async () => {
  const created = await call('/api/players', 'alice', 'POST', {
    players: [
      { name: '  Ada  ', username: ' ada#1 ', skill: 9 },
      { name: 'Bo', skill: 4 },
    ],
  })
  expect(created.status).toBe(201)
  const { players } = (await created.json()) as {
    players: {
      id: string
      name: string
      username: string
      skill: number
    }[]
  }
  expect(players).toHaveLength(2)
  expect(players[0]).toMatchObject({
    name: 'Ada',
    username: 'ada#1',
    skill: 9,
    elo: 900,
  })
  expect(players[1]!.username).toBe('')

  // Detail edits carry no rating, so elo, skill and the log stay untouched.
  const details = await call(`/api/players/${players[0]!.id}`, 'alice', 'PATCH', {
    name: 'Ada L',
    username: 'ada-l',
  })
  expect(details.status).toBe(200)
  expect(await details.json()).toMatchObject({
    player: { name: 'Ada L', username: 'ada-l', skill: 9, elo: 900 },
  })
  const cleared = await call(`/api/players/${players[0]!.id}`, 'alice', 'PATCH', {
    username: '',
  })
  expect(await cleared.json()).toMatchObject({
    player: { name: 'Ada L', username: '', skill: 9, elo: 900 },
  })

  expect(
    ((await (await call('/api/players', 'alice')).json()) as { players: unknown[] })
      .players,
  ).toHaveLength(2)
  expect(
    ((await (await call('/api/players', 'bob')).json()) as { players: unknown[] })
      .players,
  ).toHaveLength(0)

  const id = players[1]!.id
  const patched = await call(`/api/players/${id}`, 'alice', 'PATCH', {
    name: 'Bea',
    skill: 6,
  })
  expect(patched.status).toBe(200)
  expect(await patched.json()).toMatchObject({
    player: { name: 'Bea', username: '', skill: 6, elo: 600 },
  })

  // Sitting out is a per-device decision now, never group data.
  expect(
    (await call(`/api/players/${id}`, 'alice', 'PATCH', { sittingOut: true }))
      .status,
  ).toBe(400)

  expect(
    (await call(`/api/players/${id}`, 'bob', 'PATCH', { skill: 2 })).status,
  ).toBe(404)
  expect((await call(`/api/players/${id}`, 'bob', 'DELETE')).status).toBe(404)
  expect((await call(`/api/players/${id}`, 'alice', 'DELETE')).status).toBe(200)
  expect(
    ((await (await call('/api/players', 'alice')).json()) as { players: unknown[] })
      .players,
  ).toHaveLength(1)
})

test('legacy saved rounds are read-only and belong to one group', async () => {
  const groupId = await groupFor('carol')
  const db = env.DB as unknown as Database
  const config = {
    ...roundConfig,
    benchedIds: ['e'],
  }
  await db
    .prepare(
      'INSERT INTO rounds (id, owner_sub, group_id, config, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .bind('legacy-round', 'carol', groupId, JSON.stringify(config), 1)
    .run()

  const listed = (await (await call('/api/rounds', 'carol')).json()) as {
    rounds: { id: string; config: { teamCount: number; benchedIds: string[] } }[]
  }
  expect(listed.rounds).toHaveLength(1)
  expect(listed.rounds[0]!.config.teamCount).toBe(2)
  expect(listed.rounds[0]!.config.benchedIds).toEqual(['e'])

  // Nothing writes saved rounds to the group any more; they are per device.
  expect(
    (await call('/api/rounds', 'carol', 'POST', { config })).status,
  ).toBe(404)
  expect((await call('/api/rounds/legacy-round', 'carol', 'DELETE')).status).toBe(404)

  expect(
    ((await (await call('/api/rounds', 'dave')).json()) as { rounds: unknown[] })
      .rounds,
  ).toHaveLength(0)
})

test('a group defines its own tags, and players reject ids from outside it', async () => {
  const addTag = async (label: string, short: string) => {
    const response = await call(await groupPath('erin', '/tags'), 'erin', 'POST', {
      label,
      short,
    })
    expect(response.status).toBe(201)
    return ((await response.json()) as { tag: { id: string } }).tag.id
  }
  const sniper = await addTag('Sniper', 'SN')
  const igl = await addTag('IGL', 'IG')
  const anti = await addTag('Anti-push', 'AP')

  const created = await call('/api/players', 'erin', 'POST', {
    players: [
      { name: 'Sniper Sam', skill: 8, tags: [sniper, igl] },
      { name: 'Plain Pat', skill: 5 },
    ],
  })
  expect(created.status).toBe(201)
  const { players } = (await created.json()) as {
    players: { id: string; name: string; tags: string[] }[]
  }
  expect(players[0]!.tags).toEqual([sniper, igl])
  expect(players[1]!.tags).toEqual([])

  const id = players[1]!.id
  const patched = await call(`/api/players/${id}`, 'erin', 'PATCH', {
    tags: [anti, sniper, sniper],
  })
  expect(patched.status).toBe(200)
  expect(await patched.json()).toMatchObject({
    player: { tags: [sniper, anti] },
  })

  // Unknown ids, legacy role ids from another catalogue and malformed lists are
  // rejected rather than silently dropped.
  for (const tags of [['wizard'], 'sniper', [1], [sniper, sniper, 'nope']]) {
    expect((await call(`/api/players/${id}`, 'erin', 'PATCH', { tags })).status).toBe(
      400,
    )
  }

  const listed = (await (await call('/api/players', 'erin')).json()) as {
    players: { name: string; tags: string[] }[]
  }
  expect(listed.players[1]!.tags).toEqual([sniper, anti])

  // Deleting a tag strips it from every player in the group.
  expect(
    (
      await call(await groupPath('erin', `/tags/${anti}`), 'erin', 'DELETE')
    ).status,
  ).toBe(200)
  const stripped = (await (await call('/api/players', 'erin')).json()) as {
    players: { name: string; tags: string[] }[]
  }
  expect(stripped.players[1]!.tags).toEqual([sniper])
})

test('rejects foreign and absent origins, spoofing, malformed input and oversized bodies', async () => {
  expect(
    (
      await call(
        '/api/players',
        'alice',
        'POST',
        { name: 'Mallory', skill: 5 },
        'https://foreign.example',
      )
    ).status,
  ).toBe(403)
  expect(
    (
      await app.request(
        'https://app.example.test/api/groups/anything/players',
        { method: 'POST', headers: { 'test-user': 'alice' } },
        env,
      )
    ).status,
  ).toBe(403)

  for (const body of [
    { name: ' ', skill: 5 },
    { name: 'Zero', skill: 0 },
    { name: 'Eleven', skill: 11 },
    { name: 'Half', skill: 5.5 },
    { name: 'Out of range', skill: 10, startingElo: 1001 },
    { name: 'Mismatched', skill: 8, startingElo: 525 },
    { name: 'Fraction', skill: 5, startingElo: 500.5 },
    { name: 'Sneaky', skill: 5, ownerSub: 'bob' },
    { name: 'Long handle', skill: 5, username: 'x'.repeat(33) },
    { name: 'Bad handle', skill: 5, username: 7 },
    { players: [] },
    { players: [{ name: 'Ok', skill: 5 }, { name: '', skill: 5 }] },
    [],
    null,
  ]) {
    expect((await call('/api/players', 'alice', 'POST', body)).status).toBe(400)
  }

  expect(
    (
      await call('/api/players', 'alice', 'POST', {
        players: Array.from({ length: 51 }, (_, index) => ({
          name: `Player ${index}`,
          skill: 5,
        })),
      })
    ).status,
  ).toBe(400)

  expect(
    (await call('/api/players', 'alice', 'POST', { name: 'x'.repeat(80_000), skill: 5 }))
      .status,
  ).toBe(413)

  expect(
    (
      await call(await groupPath('alice', '/tags'), 'alice', 'POST', {
        label: '',
      })
    ).status,
  ).toBe(400)
  expect(
    (
      await call(await groupPath('alice', '/invites'), 'alice', 'POST', {
        role: 'owner',
      })
    ).status,
  ).toBe(400)
})

test('missing database reports setup and local preview identity never activates on hosted origins', async () => {
  const noDb = await app.request(
    'https://app.example.test/api/groups/anything/players',
    { headers: { 'test-user': 'alice' } },
    { ...env, DB: undefined },
  )
  expect(noDb.status).toBe(503)
  expect(
    await currentUser(new Request('https://app.example.test/'), {} as Env),
  ).toBeNull()
  expect(
    await currentUser(new Request('http://localhost:5000/'), {
      APP_ORIGIN: 'https://app.example.test',
    } as Env),
  ).toBeNull()
  expect(
    await currentUser(new Request('http://localhost:5000/'), {} as Env),
  ).toMatchObject({ sub: 'local-preview' })
})

test('matches tune elo, replay edits, log manual ratings and stay private', async () => {
  type PlayerRow = { id: string; name: string; elo: number; skill: number }
  type Logged = {
    kFactor: number
    events: {
      id: string
      kind: string
      position: number
      winner?: number
      teams?: {
        players: {
          name: string
          delta: number
          eloBefore: number
          eloAfter: number
        }[]
      }[]
    }[]
  }

  const created = await call('/api/players', 'frank', 'POST', {
    players: [
      { name: 'Ada', skill: 5 },
      { name: 'Bo', skill: 5 },
      { name: 'Cy', skill: 5 },
      { name: 'Di', skill: 5 },
    ],
  })
  expect(created.status).toBe(201)
  const roster = ((await created.json()) as { players: PlayerRow[] }).players
  const byName = new Map(roster.map((player) => [player.name, player]))
  const ada = byName.get('Ada')!
  const team = (names: string[]) => ({
    players: names.map((name) => ({
      id: byName.get(name)!.id,
      name,
      damage: 100,
      tracked: true,
    })),
  })
  const body = {
    label: 'Scrim',
    winner: 0,
    teams: [team(['Ada', 'Bo']), team(['Cy', 'Di'])],
  }
  const listed = async () =>
    ((await (await call('/api/players', 'frank')).json()) as {
      players: PlayerRow[]
    }).players
  const eloOf = async (name: string) =>
    (await listed()).find((player) => player.name === name)!.elo

  const logged = await call('/api/matches', 'frank', 'POST', body)
  expect(logged.status).toBe(201)
  // K is the account setting from a player's first match: no provisional window.
  expect(await eloOf('Ada')).toBe(516)
  expect(await eloOf('Bo')).toBe(516)
  expect(await eloOf('Cy')).toBe(484)
  expect(await eloOf('Di')).toBe(484)

  let log = (await (await call('/api/matches', 'frank')).json()) as Logged
  expect(log.kFactor).toBe(32)
  expect(log.events).toHaveLength(1)
  const matchId = log.events[0]!.id
  expect(log.events[0]!.kind).toBe('match')
  expect(log.events[0]!.teams![0]!.players[0]).toMatchObject({
    name: 'Ada',
    delta: 16,
    eloBefore: 500,
    eloAfter: 516,
  })

  // Formula and K are server-stamped; a client cannot supply them.
  expect(
    (await call('/api/matches', 'frank', 'POST', { ...body, formula: 4, k: 64 }))
      .status,
  ).toBe(400)

  // The first three teams, a winner outside 0/1 and all-random teams are invalid.
  expect(
    (await call('/api/matches', 'frank', 'POST', { ...body, teams: [team(['Ada', 'Bo'])] }))
      .status,
  ).toBe(400)
  expect((await call('/api/matches', 'frank', 'POST', { ...body, winner: 2 })).status).toBe(
    400,
  )
  expect(
    (
      await call('/api/matches', 'frank', 'POST', {
        label: '',
        winner: 0,
        teams: [
          { players: [{ id: 'r1', name: 'Random 1', damage: 100, tracked: false }] },
          { players: [{ id: 'r2', name: 'Random 2', damage: 100, tracked: false }] },
        ],
      })
    ).status,
  ).toBe(400)
  expect(
    (
      await call('/api/matches', 'frank', 'POST', {
        ...body,
        teams: [
          { players: [{ id: ada.id, name: 'Ada', damage: 100, tracked: true }] },
          { players: [{ id: ada.id, name: 'Ada', damage: 100, tracked: true }] },
        ],
      })
    ).status,
  ).toBe(400)
  expect(
    (
      await call('/api/matches', 'frank', 'POST', {
        ...body,
        teams: [
          { players: [{ id: 'nope', name: 'Ghost', damage: 100, tracked: true }] },
          { players: [{ id: byName.get('Cy')!.id, name: 'Cy', damage: 0, tracked: true }] },
        ],
      })
    ).status,
  ).toBe(400)
  expect(
    (
      await call('/api/matches', 'frank', 'POST', {
        ...body,
        teams: [
          {
            players: [
              { id: ada.id, name: 'Ada', damage: 0, tracked: true },
              { id: byName.get('Bo')!.id, name: 'Bo', damage: 0, tracked: true },
            ],
          },
          {
            players: [
              { id: byName.get('Cy')!.id, name: 'Cy', damage: 0, tracked: true },
              { id: byName.get('Di')!.id, name: 'Di', damage: 0, tracked: true },
            ],
          },
        ],
      })
    ).status,
  ).toBe(400)

  // Editing the winner replays the match.
  const edited = await call(`/api/matches/${matchId}`, 'frank', 'PATCH', {
    input: { ...body, winner: 1 },
  })
  expect(edited.status).toBe(200)
  expect(await eloOf('Ada')).toBe(484)
  expect(await eloOf('Cy')).toBe(516)

  // K is forward-only: changing it never replays old matches.
  expect((await call('/api/settings', 'frank', 'PUT', { kFactor: 7 })).status).toBe(400)
  const tuned = await call('/api/settings', 'frank', 'PUT', { kFactor: 8 })
  expect(tuned.status).toBe(200)
  expect((await (await call('/api/settings', 'frank')).json()) as { kFactor: number }).toEqual(
    { kFactor: 8 },
  )
  expect(await eloOf('Ada')).toBe(484)
  expect(await eloOf('Cy')).toBe(516)

  // Editing keeps the K the match was rated with, not the new setting.
  expect(
    (
      await call(`/api/matches/${matchId}`, 'frank', 'PATCH', {
        input: { ...body, winner: 0 },
      })
    ).status,
  ).toBe(200)
  expect(await eloOf('Ada')).toBe(516)
  expect(await eloOf('Cy')).toBe(484)
  expect(
    (
      await call(`/api/matches/${matchId}`, 'frank', 'PATCH', {
        input: { ...body, winner: 1 },
      })
    ).status,
  ).toBe(200)
  expect(await eloOf('Ada')).toBe(484)
  expect(await eloOf('Cy')).toBe(516)

  // A manual rating lands in the same log and survives the match's deletion.
  const adjusted = await call(`/api/players/${ada.id}/elo`, 'frank', 'POST', {
    elo: 700,
    reason: 'VOD review',
  })
  expect(adjusted.status).toBe(200)
  expect(((await adjusted.json()) as { player: PlayerRow }).player.elo).toBe(700)
  log = (await (await call('/api/matches', 'frank')).json()) as Logged
  expect(log.events.map((event) => event.kind)).toEqual(['match', 'adjust'])

  // A player with match history is no longer pinned: removing them archives the
  // row instead of answering 409 (the archive test below covers the ratings).
  const removed = await call(`/api/matches/${matchId}`, 'frank', 'DELETE')
  expect(removed.status).toBe(200)
  log = (await (await call('/api/matches', 'frank')).json()) as Logged
  expect(log.events.map((event) => event.kind)).toEqual(['adjust'])
  expect(await eloOf('Ada')).toBe(700)
  expect(await eloOf('Cy')).toBe(500)

  // With the match gone only a manual edit remains. Removing the player takes
  // them off the roster but keeps that edit in the log, so the history stays
  // readable and no rating is rewritten.
  expect((await call(`/api/players/${ada.id}`, 'frank', 'DELETE')).status).toBe(200)
  expect((await listed()).some((player) => player.id === ada.id)).toBe(false)
  log = (await (await call('/api/matches', 'frank')).json()) as Logged
  expect(log.events.map((event) => event.kind)).toEqual(['adjust'])
  expect((await call(`/api/players/${byName.get('Cy')!.id}`, 'frank', 'DELETE')).status).toBe(
    200,
  )

  // Another account sees none of it.
  const strangers = (await (await call('/api/matches', 'gina')).json()) as Logged
  expect(strangers.events).toHaveLength(0)
  expect((await call(`/api/matches/${matchId}`, 'gina', 'DELETE')).status).toBe(404)
})

test('/api/matches carries the breakdown that explains each delta', async () => {
  type PlayerRow = { id: string; name: string }
  type Breakdown = { winShare: number; result: number; performance: number; k: number }
  type Logged = {
    events: {
      kind: string
      teams?: { players: { name: string; delta: number; breakdown?: Breakdown }[] }[]
    }[]
  }

  const created = await call('/api/players', 'hana', 'POST', {
    players: [
      { name: 'Low', skill: 5 },
      { name: 'High', skill: 7 },
    ],
  })
  expect(created.status).toBe(201)
  const roster = ((await created.json()) as { players: PlayerRow[] }).players
  const id = (name: string) => roster.find((player) => player.name === name)!.id

  expect(
    (
      await call('/api/matches', 'hana', 'POST', {
        label: 'Breakdown',
        winner: 0,
        teams: [
          { players: [{ id: id('Low'), name: 'Low', damage: 339, tracked: true }] },
          { players: [{ id: id('High'), name: 'High', damage: 781, tracked: true }] },
        ],
      })
    ).status,
  ).toBe(201)

  const log = (await (await call('/api/matches', 'hana')).json()) as Logged
  const teams = log.events[0]!.teams!
  for (const team of teams)
    for (const player of team.players) {
      const parts = player.breakdown
      expect(parts).toBeDefined()
      expect(parts!.winShare).toBeGreaterThan(0)
      expect(parts!.winShare).toBeLessThan(1)
      expect(Number.isInteger(parts!.k)).toBe(true)
      // This is what the row renders: K scales each term, and their rounded sum
      // is the delta already stored beside it.
      expect(Math.round(parts!.k * (parts!.result + parts!.performance))).toBe(
        player.delta,
      )
    }
  // The two teams' expectations share out exactly one win.
  expect(teams[0]!.players[0]!.breakdown!.winShare).toBeCloseTo(0.24025, 4)
  expect(
    teams[0]!.players[0]!.breakdown!.winShare +
      teams[1]!.players[0]!.breakdown!.winShare,
  ).toBeCloseTo(1, 10)
})

test('editing a stamped match keeps its formula and K after the account K changes', async () => {
  type PlayerRow = { id: string; name: string; elo: number }
  type Logged = {
    events: {
      id: string
      kind: string
      teams?: { players: { name: string; delta: number }[] }[]
    }[]
  }
  const created = await call('/api/players', 'jules', 'POST', {
    players: [
      { name: 'Ada', skill: 5 },
      { name: 'Bo', skill: 5 },
    ],
  })
  expect(created.status).toBe(201)
  const roster = ((await created.json()) as { players: PlayerRow[] }).players
  const byName = new Map(roster.map((player) => [player.name, player]))
  const team = (name: string) => ({
    players: [{ id: byName.get(name)!.id, name, damage: 100, tracked: true }],
  })
  const body = { label: 'Duel', winner: 0, teams: [team('Ada'), team('Bo')] }
  const eloOf = async (name: string) =>
    ((await (await call('/api/players', 'jules')).json()) as { players: PlayerRow[] }).players
      .find((player) => player.name === name)!.elo
  const stored = async (id: string) =>
    JSON.parse(
      (
        await env.DB!.prepare('SELECT payload FROM rating_events WHERE id = ? AND owner_sub = ?')
          .bind(id, 'jules')
          .first<{ payload: string }>()
      )!.payload,
    ) as { formula?: number; k?: number }

  // The first match pins the legacy K (32) that unmarked events replay with.
  expect((await call('/api/matches', 'jules', 'POST', body)).status).toBe(201)
  // Lower the account K before this one, so it is stamped with K 8.
  expect((await call('/api/settings', 'jules', 'PUT', { kFactor: 8 })).status).toBe(200)
  expect((await call('/api/matches', 'jules', 'POST', { ...body, winner: 1 })).status).toBe(
    201,
  )
  const second = ((await (await call('/api/matches', 'jules')).json()) as Logged).events[1]!
  expect(await stored(second.id)).toMatchObject({ formula: 7, k: 8 })
  expect(second.teams![1]!.players[0]!.delta).toBe(4)
  const settled = { ada: await eloOf('Ada'), bo: await eloOf('Bo') }

  // Raise the account K, then edit the match. A stamped event keeps the K it
  // was rated with: the new 16 would move Bo by 7 and the legacy 32 by 17.
  expect((await call('/api/settings', 'jules', 'PUT', { kFactor: 16 })).status).toBe(200)
  expect(
    (
      await call(`/api/matches/${second.id}`, 'jules', 'PATCH', {
        input: { ...body, label: 'Duel (fixed)', winner: 1 },
      })
    ).status,
  ).toBe(200)
  expect(await stored(second.id)).toMatchObject({ formula: 7, k: 8 })
  expect({ ada: await eloOf('Ada'), bo: await eloOf('Bo') }).toEqual(settled)
  expect(
    ((await (await call('/api/matches', 'jules')).json()) as Logged).events[1]!.teams![1]!
      .players[0]!.delta,
  ).toBe(4)
})

test('editing a placement match keeps its places and refuses a team-count change', async () => {
  type PlayerRow = { id: string; name: string }
  const created = await call('/api/players', 'placed', 'POST', {
    players: [
      { name: 'Ada', skill: 5 },
      { name: 'Bo', skill: 5 },
      { name: 'Cy', skill: 5 },
    ],
  })
  const roster = ((await created.json()) as { players: PlayerRow[] }).players
  const byName = new Map(roster.map((player) => [player.name, player]))
  const team = (name: string) => ({
    players: [{ id: byName.get(name)!.id, name, damage: 100, tracked: true }],
  })
  const groupId = await groupFor('placed')
  // A placement (v3) event that predates the current writer, as an import would carry.
  const eventId = 'placed-v3-event'
  const payload = {
    label: 'Placed duel',
    winner: 0,
    formula: 3,
    places: [2, 1],
    teams: [team('Ada'), team('Bo')],
  }
  await env.DB!
    .prepare(
      'INSERT INTO rating_events (id, owner_sub, group_id, position, kind, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(eventId, 'placed', groupId, 0, 'match', JSON.stringify(payload), 1, 1)
    .run()

  const body = {
    label: 'Placed duel (edited)',
    winner: 0,
    teams: [team('Ada'), team('Bo')],
  }
  const edited = await call(`/api/matches/${eventId}`, 'placed', 'PATCH', {
    input: body,
  })
  expect(edited.status).toBe(200)
  const page = await call('/api/matches', 'placed')
  expect(await page.json()).toMatchObject({ events: [{ id: eventId, placement: true, places: [2, 1] }] })
  // Flipping the winner flag cannot change the historical finishing order.
  const preview = await app.request(`https://app.example.test/api/groups/${groupId}/matches/${eventId}/preview`, {
    method: 'POST',
    headers: { 'test-user': 'placed', Origin: env.APP_ORIGIN!, 'Content-Type': 'application/json',
      'X-Group-Revision': page.headers.get('X-Group-Revision')! },
    body: JSON.stringify({ input: { ...body, winner: 1 } }),
  }, env)
  expect(preview.status).toBe(200)
  expect(await preview.json()).toMatchObject({ changes: [], replayed: 1 })
  const stored = JSON.parse(
    (
      await env.DB!.prepare(
        'SELECT payload FROM rating_events WHERE id = ? AND owner_sub = ?',
      )
        .bind(eventId, 'placed')
        .first<{ payload: string }>()
    )!.payload,
  ) as { formula?: number; places?: number[]; label?: string }
  expect(stored).toMatchObject({
    formula: 3,
    places: [2, 1],
    label: 'Placed duel (edited)',
  })

  // The old finishing order cannot describe a field of another size.
  const three = await call(`/api/matches/${eventId}`, 'placed', 'PATCH', {
    input: {
      label: 'Three way',
      winner: 0,
      teams: [team('Ada'), team('Bo'), team('Cy')],
    },
  })
  expect(three.status).toBe(400)
  expect(await three.json()).toMatchObject({
    error: 'Editing a placement match cannot change the number of teams.',
  })
})

test('a match can have more than two teams', async () => {
  type RosterPlayer = { id: string; name: string; elo: number }
  type Logged = {
    events: {
      id: string
      winner?: number
      teams?: { players: { name: string; delta: number }[] }[]
    }[]
  }
  const created = await call('/api/players', 'iris', 'POST', {
    players: [
      { name: 'Ana', skill: 5 },
      { name: 'Ben', skill: 5 },
      { name: 'Cal', skill: 5 },
    ],
  })
  const roster = ((await created.json()) as { players: RosterPlayer[] }).players
  const byName = new Map(roster.map((player) => [player.name, player]))
  const team = (name: string) => ({
    players: [{ id: byName.get(name)!.id, name, damage: 100, tracked: true }],
  })
  const body = {
    label: 'Three way',
    winner: 2,
    teams: [team('Ana'), team('Ben'), team('Cal')],
  }
  expect((await call('/api/matches', 'iris', 'POST', body)).status).toBe(201)

  const listed = async () =>
    (await (await call('/api/matches', 'iris')).json()) as Logged
  const eloOf = async (name: string) =>
    ((await (await call('/api/players', 'iris')).json()) as {
      players: RosterPlayer[]
    }).players.find((player) => player.name === name)!.elo

  let log = await listed()
  expect(log.events).toHaveLength(1)
  expect(log.events[0]!.winner).toBe(2)
  expect(log.events[0]!.teams).toHaveLength(3)
  // 21 points split into losses of 10 and 11, with the tie broken by player id.
  const deltas = log.events[0]!.teams!.map((team) => team.players[0]!.delta)
  expect(deltas.slice(0, 2).sort((a, b) => a - b)).toEqual([-11, -10])
  expect(deltas[2]).toBe(21)
  expect(await eloOf('Ana')).toBe(500 + deltas[0]!)
  expect(await eloOf('Cal')).toBe(521)

  // Editing the winner of a three-team match replays the whole field.
  const matchId = log.events[0]!.id
  const edited = await call(`/api/matches/${matchId}`, 'iris', 'PATCH', {
    input: { ...body, winner: 0 },
  })
  expect(edited.status).toBe(200)
  expect(await eloOf('Ana')).toBe(521)
  expect([await eloOf('Ben'), await eloOf('Cal')].sort()).toEqual([489, 490])

  // A winner past the last team, and more teams than the app supports, are invalid.
  expect((await call('/api/matches', 'iris', 'POST', { ...body, winner: 3 })).status).toBe(
    400,
  )
  const nineTeams = [
    team('Ana'),
    ...Array.from({ length: 8 }, (_entry, index) => ({
      players: [
        { id: `r${index}`, name: `Random ${index + 1}`, damage: 100, tracked: false },
      ],
    })),
  ]
  expect(
    (await call('/api/matches', 'iris', 'POST', { ...body, teams: nineTeams })).status,
  ).toBe(400)

  log = await listed()
  expect(log.events).toHaveLength(1)
})

test('a match can be reordered within the log', async () => {
  type RosterPlayer = { id: string; name: string }
  type Log = { events: { id: string; position: number }[] }
  const created = await call('/api/players', 'hank', 'POST', {
    players: [
      { name: 'Ace', skill: 5 },
      { name: 'Bee', skill: 5 },
    ],
  })
  const roster = ((await created.json()) as { players: RosterPlayer[] }).players
  const [ace, bee] = roster
  const duel = (winner: number) => ({
    label: '',
    winner,
    teams: [
      { players: [{ id: ace!.id, name: 'Ace', damage: 100, tracked: true }] },
      { players: [{ id: bee!.id, name: 'Bee', damage: 100, tracked: true }] },
    ],
  })
  expect((await call('/api/matches', 'hank', 'POST', duel(0))).status).toBe(201)
  expect((await call('/api/matches', 'hank', 'POST', duel(1))).status).toBe(201)

  const listed = async () =>
    (await (await call('/api/matches', 'hank')).json()) as Log
  let log = await listed()
  const [first, second] = log.events
  expect(log.events.map((event) => event.position)).toEqual([0, 1])

  const moved = await call(`/api/matches/${second!.id}`, 'hank', 'PATCH', {
    position: 0,
  })
  expect(moved.status).toBe(200)
  log = await listed()
  expect(log.events.map((event) => event.id)).toEqual([second!.id, first!.id])
  expect(log.events.map((event) => event.position)).toEqual([0, 1])
  expect(
    (await call(`/api/matches/${second!.id}`, 'hank', 'PATCH', { position: 1.5 }))
      .status,
  ).toBe(400)
})

test('deleting a player archives them and never moves anyone elo', async () => {
  type RosterPlayer = { id: string; name: string; elo: number }
  type LogPlayer = {
    id: string | null
    name: string
    damage: number
    tracked: boolean
    eloBefore: number
    eloAfter: number
    delta: number
  }
  type LogEvent = {
    id: string
    kind: string
    position: number
    label?: string
    winner?: number
    playerId?: string | null
    name?: string
    reason?: string
    eloBefore?: number
    eloAfter?: number
    delta?: number
    teams?: { players: LogPlayer[] }[]
  }
  type Log = { events: LogEvent[] }

  const created = await call('/api/players', 'ivy', 'POST', {
    players: [
      { name: 'Ada', skill: 6 },
      { name: 'Bo', skill: 5 },
      { name: 'Cy', skill: 7 },
      { name: 'Di', skill: 4 },
    ],
  })
  expect(created.status).toBe(201)
  const roster = ((await created.json()) as { players: RosterPlayer[] }).players
  const [ada, bo, cy, di] = roster
  expect(di).toBeDefined()

  const duel = (
    left: RosterPlayer,
    leftDamage: number,
    right: RosterPlayer,
    rightDamage: number,
    winner: number,
  ) => ({
    label: '',
    winner,
    teams: [
      {
        players: [
          { id: left.id, name: left.name, damage: leftDamage, tracked: true },
        ],
      },
      {
        players: [
          { id: right.id, name: right.name, damage: rightDamage, tracked: true },
        ],
      },
    ],
  })

  // Ada plays both matches, so her second rating is the one a vanished opponent
  // would silently re-rate.
  expect(
    (await call('/api/matches', 'ivy', 'POST', duel(ada!, 120, bo!, 90, 0))).status,
  ).toBe(201)
  expect(
    (await call('/api/matches', 'ivy', 'POST', duel(ada!, 80, cy!, 140, 1))).status,
  ).toBe(201)

  const listed = async () =>
    (await (await call('/api/matches', 'ivy')).json()) as Log
  const rosterNow = async () =>
    (
      (await (await call('/api/players', 'ivy')).json()) as {
        players: RosterPlayer[]
      }
    ).players
  // Every stored rating row, match and manual adjustment alike: archiving a
  // player must not drop either kind from the log.
  const snapshot = (log: Log) =>
    log.events.map((event) => ({
      id: event.id,
      position: event.position,
      rows:
        event.kind === 'adjust'
          ? [
              {
                id: event.playerId ?? null,
                name: event.name ?? '',
                eloBefore: event.eloBefore,
                eloAfter: event.eloAfter,
                delta: event.delta,
              },
            ]
          : (event.teams ?? []).flatMap((team) =>
              team.players.map((player) => ({
                id: player.id,
                name: player.name,
                eloBefore: player.eloBefore,
                eloAfter: player.eloAfter,
                delta: player.delta,
              })),
            ),
    }))

  // A manual adjustment is a log row of its own, and it holds the rating Cy is
  // last recorded with, so it has to survive the archive replay too.
  const adjusted = await call(`/api/players/${cy!.id}/elo`, 'ivy', 'POST', {
    elo: 825,
    reason: 'Warm-up correction',
  })
  expect(adjusted.status).toBe(200)

  const logBefore = await listed()
  expect(logBefore.events).toHaveLength(3)
  const adjustmentBefore = logBefore.events.find((event) => event.kind === 'adjust')!
  const elosBefore = new Map(
    (await rosterNow()).map((player) => [player.name, player.elo]),
  )

  // Cy has match history, which used to answer 409.
  expect((await call(`/api/players/${cy!.id}`, 'ivy', 'DELETE')).status).toBe(200)

  const survivors = await rosterNow()
  expect(survivors.map((player) => player.name)).toEqual(['Ada', 'Bo', 'Di'])
  for (const player of survivors)
    expect(player.elo).toBe(elosBefore.get(player.name)!)

  // A no-op reorder replays the whole log from position 0 with unchanged input.
  const first = logBefore.events[0]!
  const replayed = await call(`/api/matches/${first.id}`, 'ivy', 'PATCH', {
    position: 0,
  })
  expect(replayed.status).toBe(200)
  expect(
    ((await replayed.json()) as { players: RosterPlayer[] }).players.map(
      (player) => player.name,
    ),
  ).toEqual(['Ada', 'Bo', 'Di'])

  // Every stored rating is byte-identical, Cy's rows included: the history is
  // kept, not orphaned.
  const logAfter = await listed()
  expect(snapshot(logAfter)).toEqual(snapshot(logBefore))
  expect(
    logAfter.events.flatMap((event) =>
      (event.teams ?? []).flatMap((team) =>
        team.players.filter((player) => player.id === cy!.id),
      ),
    ),
  ).toHaveLength(1)

  // Cy's manual adjustment is still theirs, with the same stored ratings.
  const adjustmentAfter = logAfter.events.find((event) => event.kind === 'adjust')!
  expect(adjustmentAfter).toMatchObject({
    id: adjustmentBefore.id,
    playerId: cy!.id,
    reason: 'Warm-up correction',
    eloBefore: adjustmentBefore.eloBefore,
    eloAfter: 825,
    delta: adjustmentBefore.delta,
  })
  for (const player of await rosterNow())
    expect(player.elo).toBe(elosBefore.get(player.name)!)

  // A lineup that already names an archived player stays editable.
  const archived = logAfter.events.find((event) =>
    (event.teams ?? []).some((team) =>
      team.players.some((player) => player.id === cy!.id),
    ),
  )!
  const resaved = await call(`/api/matches/${archived.id}`, 'ivy', 'PATCH', {
    input: {
      label: archived.label ?? '',
      winner: archived.winner!,
      teams: (archived.teams ?? []).map((team) => ({
        players: team.players.map((player) => ({
          id: player.id,
          name: player.name,
          damage: player.damage,
          tracked: player.tracked,
        })),
      })),
    },
  })
  expect(resaved.status).toBe(200)
  expect(snapshot(await listed())).toEqual(snapshot(logBefore))

  // A new match may not add them, and they can no longer be edited or re-rated.
  expect(
    (await call('/api/matches', 'ivy', 'POST', duel(ada!, 100, cy!, 100, 0))).status,
  ).toBe(400)
  expect(
    (await call(`/api/players/${cy!.id}`, 'ivy', 'PATCH', { name: 'Ghost' })).status,
  ).toBe(404)
  expect(
    (await call(`/api/players/${cy!.id}/elo`, 'ivy', 'POST', { elo: 500 })).status,
  ).toBe(404)
})

type SeedPlayer = { id: string; name: string; elo: number }

/**
 * Writes `count` duels straight into D1 and then stores the ratings a replay
 * produces, which is the state every write path leaves behind. Building the log
 * through the API would be a thousand round trips per fixture.
 */
async function seedLog(
  user: string,
  count: number,
  legacyAt = -1,
  /** Index of the first match a fourth player joins, on the old formula. */
  newcomerAt = -1,
) {
  const db = env.DB as unknown as Database
  const groupId = await groupFor(user)
  const created = await call('/api/players', user, 'POST', {
    players: [
      { name: 'Ada', skill: 6 },
      { name: 'Bo', skill: 5 },
      { name: 'Cy', skill: 4 },
      ...(newcomerAt >= 0 ? [{ name: 'Eve', skill: 5 }] : []),
    ],
  })
  const players = ((await created.json()) as { players: SeedPlayer[] }).players
  const [ada, bo, cy] = players as [SeedPlayer, SeedPlayer, SeedPlayer]
  const roster: MatchRoster[] = players.map((player) => ({
    id: player.id,
    name: player.name,
    baseElo: player.elo,
  }))
  const events: RatingEvent[] = Array.from({ length: count }, (_, index) => {
    const payload: MatchInput = {
      label: `duel ${index}`,
      winner: index % 2,
      formula: FLAT_K_FORMULA,
      k: 32,
      teams: [
        {
          players: [
            { id: ada.id, name: 'Ada', damage: 100, tracked: true },
            { id: cy.id, name: 'Cy', damage: 60, tracked: true },
          ],
        },
        { players: [{ id: bo.id, name: 'Bo', damage: 90, tracked: true }] },
      ],
    }
    if (index === legacyAt) payload.formula = RATING_FORMULA
    // A newcomer plays only the tail on the old formula, so those events stay
    // provisional for them and a squash cannot cut past them.
    if (newcomerAt >= 0 && index >= newcomerAt) {
      const eve = players[3]!
      payload.formula = RATING_FORMULA
      payload.teams[0]!.players.push({
        id: eve.id,
        name: eve.name,
        damage: 100,
        tracked: true,
      })
    }
    return {
      id: `evt-${user}-${index}`,
      position: index,
      kind: 'match',
      createdAt: index + 1,
      updatedAt: index + 1,
      payload,
    }
  })
  const { elos, outcomes } = replay(events, roster, 32, 32)

  for (let start = 0; start < events.length; start += 20) {
    const statements = events.slice(start, start + 20).flatMap((event) => {
      const outcome = outcomes.get(event.id)
      if (!outcome || outcome.kind !== 'match') return []
      const rows = outcome.result.teams.flatMap((team, teamIndex) =>
        team.players.map((player, slot) => ({ player, slot: `${teamIndex}:${slot}` })),
      )
      return [
        db
          .prepare(
            'INSERT INTO rating_events (id, owner_sub, group_id, position, kind, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          )
          .bind(
            event.id,
            user,
            groupId,
            event.position,
            'match',
            JSON.stringify(event.payload),
            event.createdAt,
            event.updatedAt,
          ),
        ...rows.map(({ player, slot }) =>
          db
            .prepare(
              'INSERT INTO rating_results (event_id, owner_sub, group_id, slot, player_id, name, elo_before, elo_after, delta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            )
            .bind(
              event.id,
              user,
              groupId,
              slot,
              player.id,
              player.name,
              player.eloBefore,
              player.eloAfter,
              player.delta,
            ),
        ),
      ]
    })
    await db.batch(statements)
  }
  await db.batch(
    players.map((player) => {
      const elo = elos.get(player.id) ?? player.elo
      return db
        .prepare('UPDATE players SET elo = ?, skill = ? WHERE id = ? AND owner_sub = ?')
        .bind(elo, skillFromElo(elo), player.id, user)
    }),
  )
  return { db, players, events, roster }
}

const rosterNow = async (user: string) =>
  (
    (await (await call('/api/players', user)).json()) as {
      players: { id: string; elo: number }[]
    }
  ).players

const rowCounts = async (db: Database, user: string) =>
  (await db
    .prepare(
      'SELECT (SELECT COUNT(*) FROM rating_events WHERE owner_sub = ?) AS events, (SELECT COUNT(*) FROM rating_results WHERE owner_sub = ?) AS results',
    )
    .bind(user, user)
    .first<{ events: number; results: number }>())!

test(
  'a full log is squashed to its newest half without moving a rating',
  async () => {
    const user = 'squash-main'
    const { db, events, roster } = await seedLog(user, 1000)
    const before = await rosterNow(user)
    const elosBefore = new Map(before.map((player) => [player.id, player.elo]))

    // Nothing has gone missing yet, so there is nothing to explain.
    expect(
      ((await (await call('/api/matches?limit=1000', user)).json()) as { squashed: unknown })
        .squashed,
    ).toBeNull()

    expect(await compactLog(db, await groupFor(user))).toEqual({ removed: 500, kept: 500 })
    expect(await rowCounts(db, user)).toEqual({ events: 500, results: 1500 })

    for (const player of await rosterNow(user))
      expect(player.elo).toBe(elosBefore.get(player.id)!)

    // The anchor is the rating at the cut, not the final one: replaying only the
    // deleted events reproduces it, and the kept half builds on top.
    const boundary = replay(events.slice(0, 500), roster, 32, 32)
    const rows = await db
      .prepare('SELECT id, elo, base_elo FROM players WHERE owner_sub = ?')
      .bind(user)
      .all<{ id: string; elo: number; base_elo: number }>()
    for (const row of rows.results) {
      expect(row.base_elo).toBe(boundary.elos.get(row.id)!)
      expect(row.elo).toBe(elosBefore.get(row.id)!)
    }

    const log = (await (await call('/api/matches?limit=1000', user)).json()) as {
      events: { position: number }[]
      squashed: { removed: number; at: number } | null
    }
    expect(log.events).toHaveLength(500)
    expect(log.events[0]!.position).toBe(500)
    // The list can say why 500 entries vanished.
    expect(log.squashed?.removed).toBe(500)
    expect(log.squashed?.at).toBeGreaterThan(0)
    expect(before).toHaveLength(3)
  },
  60_000,
)

test(
  'a squash keeps its promised half when old-formula history sits inside it',
  async () => {
    const user = 'squash-legacy-deep'
    // The one pre-flat-K match sits at position 749 of 1000: deep inside the
    // newest half, but long past this roster's provisional window.
    const { db } = await seedLog(user, 1000, 749)
    const elosBefore = new Map(
      (await rosterNow(user)).map((player) => [player.id, player.elo]),
    )

    expect(await compactLog(db, await groupFor(user))).toEqual({
      removed: 500,
      kept: 500,
    })
    expect(await rowCounts(db, user)).toEqual({ events: 500, results: 1500 })
    for (const player of await rosterNow(user))
      expect(player.elo).toBe(elosBefore.get(player.id)!)

    const log = (await (await call('/api/matches?limit=1000', user)).json()) as {
      events: { position: number }[]
    }
    expect(log.events).toHaveLength(500)
    expect(log.events[0]!.position).toBe(500)
  },
  60_000,
)

test(
  'a cut moves past a match that is still inside a provisional window',
  async () => {
    const user = 'squash-window-move'
    // The tenth event is the old-formula one, so the cut has to keep the
    // matches after it: replaying it from the window start would double its K
    // and move every rating that follows.
    const { db } = await seedLog(user, 20, 10)
    const elosBefore = new Map(
      (await rosterNow(user)).map((player) => [player.id, player.elo]),
    )

    expect(await compactLog(db, await groupFor(user), 10)).toEqual({
      removed: 11,
      kept: 9,
    })
    for (const player of await rosterNow(user))
      expect(player.elo).toBe(elosBefore.get(player.id)!)
  },
  60_000,
)

test(
  'a cut that would leave no rateable log is refused instead of applied',
  async () => {
    const user = 'squash-window-floor'
    // Position 17 is provisional and only two matches follow it, so dropping it
    // would leave a window nothing can replay: no history is removed.
    const { db } = await seedLog(user, 20, 17)
    const elosBefore = new Map(
      (await rosterNow(user)).map((player) => [player.id, player.elo]),
    )

    expect(await compactLog(db, await groupFor(user), 5)).toEqual({
      removed: 0,
      kept: 20,
    })
    expect((await rowCounts(db, user)).events).toBe(20)
    for (const player of await rosterNow(user))
      expect(player.elo).toBe(elosBefore.get(player.id)!)
  },
  60_000,
)

test(
  'an adjustment on a full log that cannot be squashed is refused',
  async () => {
    const user = 'adjust-cap'
    // The newest event is a pre-flat-K match for a fourth player with no
    // history, so the cut has to run past it and the squash refuses: 1000
    // events, none of them safely removable.
    const { db, players } = await seedLog(user, 1000, -1, 999)
    const [ada, bo] = players as [SeedPlayer, SeedPlayer, SeedPlayer, SeedPlayer]
    const refused = 'The log holds 1000 events. Delete one to add another.'
    const roster = (await (await call('/api/players', user)).json()) as {
      players: { id: string; name: string; elo: number }[]
    }
    const before = roster.players.find((player) => player.id === ada.id)!
    const elo = before.elo >= 900 ? 500 : 900

    // A rename rides along with the rating edit, so it is refused as a whole.
    const patched = await call(`/api/players/${ada.id}`, user, 'PATCH', {
      name: 'Ada Prime',
      elo,
    })
    expect(patched.status).toBe(400)
    expect(await patched.json()).toEqual({ error: refused })

    const posted = await call(`/api/players/${ada.id}/elo`, user, 'POST', {
      elo,
      reason: 'Cap check',
    })
    expect(posted.status).toBe(400)
    expect(await posted.json()).toEqual({ error: refused })

    // The refusal the match route has always used is the same one.
    const matched = await call('/api/matches', user, 'POST', {
      label: '',
      winner: 0,
      teams: [
        { players: [{ id: ada.id, name: 'Ada', damage: 100, tracked: true }] },
        { players: [{ id: bo.id, name: 'Bo', damage: 90, tracked: true }] },
      ],
    })
    expect(matched.status).toBe(400)
    expect(await matched.json()).toEqual({ error: refused })

    // Nothing was written: no 1001st event, no rename, no rating change.
    expect((await rowCounts(db, user)).events).toBe(1000)
    const after = ((await (await call('/api/players', user)).json()) as {
      players: { id: string; name: string; elo: number }[]
    }).players.find((player) => player.id === ada.id)!
    expect(after.name).toBe('Ada')
    expect(after.elo).toBe(before.elo)
  },
  90_000,
)

test('D1 aborts the entire stale write batch and replays a committed import', async () => {
  const actor = 'd1-race'
  const group = await groupFor(actor)
  const url = `${env.APP_ORIGIN}/api/groups/${group}/players`
  const read = () => app.request(url, { headers: { 'test-user': actor } }, env)
  const base = Number((await read()).headers.get('X-Group-Revision'))
  const add = (id: string, name: string) => app.request(url, {
    method: 'POST',
    headers: {
      'test-user': actor, Origin: env.APP_ORIGIN!, 'Content-Type': 'application/json',
      'X-Group-Revision': String(base), 'Idempotency-Key': id,
    },
    body: JSON.stringify({ players: [{ name, skill: 4 }] }),
  }, env)
  const keys = [crypto.randomUUID(), crypto.randomUUID()]
  const results = await Promise.all(keys.map((key, i) => add(key, 'Team' + i)))
  expect(results.map((r) => r.status).sort()).toEqual([201, 409])
  const index = results.findIndex((r) => r.ok)
  const replay = await add(keys[index]!, 'Team' + index)
  expect(replay.headers.get('Idempotency-Replayed')).toBe('true')
  expect(await replay.json()).toEqual(await results[index]!.json())
  const latest = await read()
  expect(latest.headers.get('X-Group-Revision')).toBe(String(base + 1))
  expect(((await latest.json()) as { players: unknown[] }).players).toHaveLength(1)
}, 15_000)

test(
  'an elo edit announces its revision only after the adjustment is logged',
  async () => {
    const user = 'patch-rev'
    const { players } = await seedLog(user, 3)
    const groupId = await groupFor(user)
    const [ada] = players as [SeedPlayer, SeedPlayer, SeedPlayer]

    // Record the SQL in the order the route prepares it; a poller sees the
    // revision between statements, so the bump has to come last.
    const sql: string[] = []
    const real = env.DB as unknown as Database
    const original = env.DB
    const recorded: Database = {
      prepare: (query) => {
        sql.push(query)
        return real.prepare(query)
      },
      batch: (statements) => real.batch(statements),
    }
    env = { ...env, DB: recorded as unknown as D1Database }
    let response: Response | null = null
    try {
      response = await call(`/api/groups/${groupId}/players/${ada.id}`, user, 'PATCH', {
        elo: 700,
      })
    } finally {
      env = { ...env, DB: original }
    }
    expect(response!.status).toBe(200)

    const bumps = sql.filter((query) =>
      query.startsWith('UPDATE groups SET rev = rev + 1'),
    )
    const inserted = sql.findIndex((query) =>
      query.startsWith('INSERT INTO rating_events'),
    )
    expect(inserted).toBeGreaterThan(-1)
    expect(bumps).toHaveLength(1)
    expect(sql.indexOf(bumps[0]!)).toBeGreaterThan(inserted)

    // The response and the log agree: the adjustment is in the history.
    expect(((await response!.json()) as { player: { elo: number } }).player.elo).toBe(700)
    const log = (await (await call('/api/matches?limit=1000', user)).json()) as {
      events: { kind: string; playerId?: string; eloAfter?: number }[]
    }
    expect(
      log.events.find((event) => event.kind === 'adjust' && event.playerId === ada.id)
        ?.eloAfter,
    ).toBe(700)
  },
  60_000,
)

test(
  'a second squash adds to what the match list says is missing',
  async () => {
    const user = 'squash-note'
    const { db } = await seedLog(user, 300)
    const groupId = await groupFor(user)

    expect(await compactLog(db, groupId, 200)).toEqual({ removed: 100, kept: 200 })
    const first = (await (await call('/api/matches?limit=1000', user)).json()) as {
      squashed: { removed: number; at: number } | null
    }
    expect(first.squashed?.removed).toBe(100)

    expect(await compactLog(db, groupId, 100)).toEqual({ removed: 100, kept: 100 })
    const second = (await (await call('/api/matches?limit=1000', user)).json()) as {
      squashed: { removed: number; at: number } | null
    }
    // The note accounts for everything that has gone, not just the latest cut.
    expect(second.squashed?.removed).toBe(200)
    expect(second.squashed?.at).toBeGreaterThanOrEqual(first.squashed!.at)
  },
  60_000,
)

test(
  'adding a match at the cap squashes instead of refusing',
  async () => {
    const user = 'squash-cap'
    const { db, players } = await seedLog(user, 1000)
    const elosBefore = new Map(
      (await rosterNow(user)).map((player) => [player.id, player.elo]),
    )
    const [ada, bo] = players as [SeedPlayer, SeedPlayer]

    const response = await call('/api/matches', user, 'POST', {
      label: 'after squash',
      winner: 0,
      teams: [
        { players: [{ id: ada.id, name: 'Ada', damage: 100, tracked: true }] },
        { players: [{ id: bo.id, name: 'Bo', damage: 70, tracked: true }] },
      ],
    })
    expect(response.status).toBe(201)
    expect((await rowCounts(db, user)).events).toBe(501)

    const log = (await (await call('/api/matches?limit=1000', user)).json()) as {
      events: {
        label?: string
        position: number
        teams?: { players: { eloBefore: number }[] }[]
      }[]
    }
    expect(log.events[0]!.position).toBe(500)
    const added = log.events.find((event) => event.label === 'after squash')!
    // Rated from the pre-squash ratings: the fold left nobody behind.
    expect(added.teams![0]!.players[0]!.eloBefore).toBe(elosBefore.get(ada.id)!)
    expect(added.teams![1]!.players[0]!.eloBefore).toBe(elosBefore.get(bo.id)!)
  },
  60_000,
)

test(
  'a squash never keeps a count-dependent event behind a deleted prefix',
  async () => {
    // Formula 2 doubles K from a count built out of the log, so an event of that
    // era has to fall inside the deleted prefix.
    const user = 'squash-legacy'
    const { db } = await seedLog(user, 300, 200)
    const before = await rosterNow(user)
    expect(await compactLog(db, await groupFor(user), 100)).toEqual({ removed: 201, kept: 99 })
    for (const player of await rosterNow(user))
      expect(player.elo).toBe(before.find((entry) => entry.id === player.id)!.elo)

    // A legacy event already inside the prefix does not shrink the kept window.
    const clean = 'squash-legacy-prefix'
    const second = await seedLog(clean, 300, 10)
    const beforeClean = await rosterNow(clean)
    expect(await compactLog(second.db, await groupFor(clean), 100)).toEqual({
      removed: 200,
      kept: 100,
    })
    for (const player of await rosterNow(clean))
      expect(player.elo).toBe(beforeClean.find((entry) => entry.id === player.id)!.elo)
  },
  60_000,
)

test(
  'a squash folds an archived player without moving anyone else',
  async () => {
    const user = 'squash-archive'
    const { db, players, events, roster } = await seedLog(user, 200)
    const archived = players[2]!
    expect((await call(`/api/players/${archived.id}`, user, 'DELETE')).status).toBe(200)
    const before = await rosterNow(user)

    expect(await compactLog(db, await groupFor(user), 100)).toEqual({ removed: 100, kept: 100 })
    for (const player of await rosterNow(user))
      expect(player.elo).toBe(before.find((entry) => entry.id === player.id)!.elo)

    // The archived row still seeds the replay, so its anchor moved too.
    const row = await db
      .prepare('SELECT base_elo FROM players WHERE id = ?')
      .bind(archived.id)
      .first<{ base_elo: number }>()
    expect(row!.base_elo).toBe(
      replay(events.slice(0, 100), roster, 32, 32).elos.get(archived.id)!,
    )
  },
  60_000,
)

test(
  'editing after a squash replays from the folded anchor',
  async () => {
    const user = 'squash-edit'
    const { db, events, roster } = await seedLog(user, 200)
    expect(await compactLog(db, await groupFor(user), 100)).toEqual({ removed: 100, kept: 100 })

    const log = (await (await call('/api/matches?limit=1000', user)).json()) as {
      events: { id: string }[]
    }
    const newest = log.events[log.events.length - 1]!
    expect((await call(`/api/matches/${newest.id}`, user, 'DELETE')).status).toBe(200)

    const boundary = replay(events.slice(0, 100), roster, 32, 32)
    const folded = roster.map((player) => ({
      ...player,
      baseElo: boundary.elos.get(player.id) ?? player.baseElo,
    }))
    const expected = replay(events.slice(100, 199), folded, 32, 32)
    for (const player of await rosterNow(user))
      expect(player.elo).toBe(expected.elos.get(player.id)!)
  },
  60_000,
)

test(
  'a profile is readable by every member and survives a squash',
  async () => {
    const user = 'profile-squash'
    const { db, players } = await seedLog(user, 30)
    const groupId = await groupFor(user)
    const [ada, bo, cy] = players as [SeedPlayer, SeedPlayer, SeedPlayer]

    // Handles travel with a referenced player, so the panel can show them.
    for (const [id, username] of [
      [bo.id, 'bo_plays'],
      [cy.id, 'cy_plays'],
    ] as const)
      expect(
        (
          await call(`/api/groups/${groupId}/players/${id}`, user, 'PATCH', {
            username,
          })
        ).status,
      ).toBe(200)

    type Profile = {
      player: { id: string; name: string; archived: boolean }
      stats: {
        matches: number
        wins: number
        losses: number
        streak: number
        longestWin: number
        peakElo: number
        lowElo: number
        avgTeamShare: number
        teamShareMatches: number
        bestWin: { eventId: string; delta: number } | null
        worstLoss: { eventId: string; delta: number } | null
      }
      teammates: {
        mostCommon: { playerId: string; username: string; matches: number }[]
      }
      rivals: {
        top: {
          playerId: string
          username: string
          matches: number
          winsFor: number
          winsAgainst: number
          duels: number
        }[]
      }
      coverage: {
        logMatches: number
        foldedEvents: number
        squashedRemoved: number
      }
    }

    const profileOf = async (
      who: string,
      playerId = ada.id,
    ): Promise<Profile | undefined> => {
      const response = await call(
        `/api/groups/${groupId}/players/${playerId}/profile`,
        who,
      )
      const body = (await response.json()) as {
        profile?: Profile
        error?: string
      }
      return response.ok ? body.profile : undefined
    }

    const before = await profileOf(user)
    expect(before).toBeDefined()
    expect(before!.player).toMatchObject({
      id: ada.id,
      name: 'Ada',
      archived: false,
    })
    expect(before!.stats.matches).toBe(30)
    // Every seeded match puts Ada with Cy against Bo.
    expect(before!.teammates.mostCommon).toEqual([
      expect.objectContaining({ playerId: cy.id, matches: 30 }),
    ])
    expect(before!.rivals.top[0]).toMatchObject({
      playerId: bo.id,
      username: 'bo_plays',
      matches: 30,
    })
    expect(before!.teammates.mostCommon[0]!.username).toBe('cy_plays')
    expect(before!.coverage).toMatchObject({
      logMatches: 30,
      foldedEvents: 0,
      squashedRemoved: 0,
    })

    expect(await compactLog(db, groupId, 10)).toEqual({ removed: 20, kept: 10 })

    // The lifetime numbers do not notice the log shrinking.
    const after = await profileOf(user)
    expect(after!.stats).toEqual(before!.stats)
    expect(after!.teammates).toEqual(before!.teammates)
    expect(after!.rivals).toEqual(before!.rivals)
    expect(after!.coverage).toMatchObject({
      logMatches: 10,
      foldedEvents: 20,
      squashedRemoved: 20,
    })

    // Any member reads any player's profile; outsiders see nothing.
    const invite = await call(`/api/groups/${groupId}/invites`, user, 'POST', {
      role: 'viewer',
    })
    const { invite: created } = (await invite.json()) as {
      invite: { url: string }
    }
    const token = created.url.split('/').pop()!
    expect(
      (await call(`/api/invites/${token}/accept`, 'profile-viewer', 'POST')).status,
    ).toBe(200)
    expect((await profileOf('profile-viewer'))?.stats.matches).toBe(30)
    expect(
      (
        await call(
          `/api/groups/${groupId}/players/${ada.id}/profile`,
          'profile-stranger',
        )
      ).status,
    ).toBe(404)

    const otherGroup = await groupFor('profile-other')
    expect(
      (
        await call(
          `/api/groups/${otherGroup}/players/${ada.id}/profile`,
          'profile-other',
        )
      ).status,
    ).toBe(404)

    // Archived players stay readable, because a rival may since be gone.
    expect((await call(`/api/players/${bo.id}`, user, 'DELETE')).status).toBe(200)
    expect((await profileOf(user, bo.id))!.player.archived).toBe(true)

    // A new player has a profile with nothing in it yet.
    const fresh = await call('/api/players', user, 'POST', { name: 'Nova', skill: 3 })
    const { players: added } = (await fresh.json()) as { players: { id: string }[] }
    const empty = await profileOf(user, added[0]!.id)
    expect(empty!.stats.matches).toBe(0)
    expect(empty!.teammates.mostCommon).toEqual([])
    expect(empty!.rivals.top).toEqual([])
  },
  60_000,
)

test(
  'an approved claim names its player even when the claim used a typed email',
  async () => {
    const owner = 'claim-list-owner'
    const member = 'claim-list-member'
    const created = await call('/api/players', owner, 'POST', {
      name: 'Ada',
      skill: 5,
    })
    const { players } = (await created.json()) as { players: { id: string }[] }
    const playerId = players[0]!.id
    const groupId = await groupFor(owner)

    const invite = await call(`/api/groups/${groupId}/invites`, owner, 'POST', {
      role: 'viewer',
    })
    const { invite: link } = (await invite.json()) as {
      invite: { url: string }
    }
    const token = link.url.split('/').pop()!

    // This account has no email at all, so the claim carries an address its own
    // account email could never match.
    expect(
      (
        await call(`/api/invites/${token}/accept`, member, 'POST', {
          claim: { kind: 'link', playerId },
          email: 'typed@example.test',
        })
      ).status,
    ).toBe(200)

    const ownerView = (await (
      await call(`/api/groups/${groupId}/player-requests`, owner)
    ).json()) as { requests: { id: string }[] }
    expect(
      (
        await call(
          `/api/groups/${groupId}/player-requests/${ownerView.requests[0]!.id}/approve`,
          owner,
          'POST',
        )
      ).status,
    ).toBe(200)

    // The connection is keyed on the approved request, not on the address the
    // account happens to have.
    expect(
      await (
        await call(`/api/groups/${groupId}/player-requests`, member)
      ).json(),
    ).toMatchObject({ connected: true, playerIds: [playerId] })

    // A member who never filed a claim holds nothing.
    const other = 'claim-list-other'
    expect(
      (await call(`/api/invites/${token}/accept`, other, 'POST')).status,
    ).toBe(200)
    expect(
      await (
        await call(`/api/groups/${groupId}/player-requests`, other)
      ).json(),
    ).toMatchObject({ connected: false, playerIds: [] })
  },
  20_000,
)

test(
  'the log is paged, and its total and bench still cover everything kept',
  async () => {
    const user = 'paged-log'
    // The first visible event uses v2 and must count all 150 earlier
    // appearances, even though none of those breakdowns is requested.
    const { players } = await seedLog(user, 250, 150)
    type Page = {
      events: {
        id: string
        position: number
        teams: { players: { breakdown: { k: number } }[] }[]
      }[]
      total: number
      bench: { counts: Record<string, number>; matchCount: number }
    }
    const newest = (await (await call('/api/matches', user)).json()) as Page
    expect(newest.events).toHaveLength(100)
    expect(newest.events[0]!.position).toBe(150)
    expect(newest.events[0]!.teams[0]!.players[0]!.breakdown.k).toBe(32)
    expect(newest.total).toBe(250)
    // Everyone on the seeded roster played every match, so nobody sat out — and
    // that answer comes from the whole log, not from this page.
    expect(newest.bench.matchCount).toBe(250)
    expect(newest.bench.counts).toEqual({})

    const older = (await (await call('/api/matches?before=150', user)).json()) as Page
    expect(older.events).toHaveLength(100)
    expect(older.events.at(-1)!.position).toBe(149)
    expect(older.total).toBe(250)

    const oldest = (await (await call('/api/matches?before=50', user)).json()) as Page
    expect(oldest.events).toHaveLength(50)
    expect(oldest.events[0]!.position).toBe(0)

    const empty = (await (await call('/api/matches?before=0', user)).json()) as Page
    expect(empty.events).toEqual([])
    expect(empty.total).toBe(250)
    expect(empty.bench).toEqual(newest.bench)

    // A player's panel does not depend on which page the list happens to hold.
    const ada = players[0]!
    const history = (await (
      await call(`/api/players/${ada.id}/history`, user)
    ).json()) as { history: { position: number }[] }
    expect(history.history).toHaveLength(250)
    expect(history.history[0]!.position).toBe(0)
    expect(history.history.at(-1)!.position).toBe(249)
  },
  30_000,
)
