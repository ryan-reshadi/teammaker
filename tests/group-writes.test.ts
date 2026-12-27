import { afterEach, beforeEach, expect, test } from 'bun:test'
import { bunSqliteExecutor } from '../scripts/bun-sqlite'
import { databaseFromExecutor } from '../src/server/libsql'
import { createApp } from '../src/worker/app'
import { RECEIPT_LIMIT } from '../src/worker/groupWrites'
import { ensureSchema, type Database } from '../src/worker/db'
import type { RatingPreview } from '../src/shared/elo'

const origin = 'https://app.example.test'
const revision = 'X-Group-Revision'
const key = 'c0ffee00-0000-4000-8000-000000000001'
const duel = {
  label: 'First',
  winner: 0,
  teams: ['a', 'b'].map((id) => ({
    players: [{ id, name: id, tracked: true, damage: 100 }],
  })),
}
const imports = { players: [{ name: 'Kai', skill: 6, startingElo: 612 }, { name: 'Lee', skill: 3 }] }
type Write = [method: string, path: string, body?: unknown, rev?: number, token?: string]

function client(sub: string, db: Database, group = 'g') {
  const app = createApp(async () => ({ sub }))
  return async (method: string, path: string, body?: unknown, rev?: number, token?: string) =>
    app.request(`${origin}/api/groups/${group}${path ? '/' + path : ''}`, {
      method,
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        ...(rev === undefined ? {} : { [revision]: String(rev) }),
        ...(token ? { 'Idempotency-Key': token } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }, { DB: db, APP_ORIGIN: origin })
}

let sql: ReturnType<typeof bunSqliteExecutor>
let owner: ReturnType<typeof client>
let editor: ReturnType<typeof client>
let beforeCommit: (() => Promise<void>) | undefined

beforeEach(async () => {
  sql = bunSqliteExecutor()
  beforeCommit = undefined
  const db = databaseFromExecutor({
    execute: sql.execute,
    async batch(statements) {
      // Run the other client after planning and before the transaction.
      const interleave = beforeCommit
      beforeCommit = undefined
      await interleave?.()
      await sql.batch(statements)
    },
  })
  await ensureSchema(db)
  sql.raw.run(`INSERT INTO groups (id, owner_sub, name, created_at, updated_at)
    VALUES ('g','owner','First',1,1), ('other','owner','Second',1,1)`)
  sql.raw.run(`INSERT INTO group_members (group_id, user_sub, role, created_at, updated_at)
    VALUES ('g','editor','editor',1,1)`)
  sql.raw.run(`INSERT INTO players (id, owner_sub, group_id, name, skill, elo, base_elo, created_at, updated_at)
    VALUES ('a','owner','g','a',5,500,500,1,1), ('b','owner','g','b',5,500,500,2,2)`)
  owner = client('owner', db)
  editor = client('editor', db)
})
afterEach(() => sql.raw.close())

const snapshot = () => ['groups', 'players', 'rating_events', 'rating_results', 'group_rating_meta',
  'group_write_receipts', 'group_player_profiles', 'group_squashes']
  .map((table) => sql.raw.query(`SELECT * FROM ${table} ORDER BY rowid`).values())

async function conflict(late: Write, first: Write) {
  let committed: ReturnType<typeof snapshot> | undefined
  let status: number | undefined
  beforeCommit = async () => {
    status = (await editor(...first)).status
    committed = snapshot()
  }
  const response = await owner(...late)
  const creates = first[0] === 'POST' && !first[1].endsWith('/restore')
  expect(status).toBe(creates ? 201 : 200)
  expect(response.status).toBe(409)
  expect(snapshot()).toEqual(committed!)
}

test('group settings compete with the K shortcut and retain the original rating factor', async () => {
  const patch = { name: '  Third  ', kFactor: 16, visibility: 'transparent', allowCreateRequests: false }
  expect((await editor('PATCH', '', patch, 0, key)).status).toBe(403)
  await conflict(['PATCH', '', patch, 0, key], ['PUT', 'settings', { kFactor: 24 }, 0])
  const reply = await owner('PATCH', '', patch, 1, key)
  expect(reply.status).toBe(200)
  const body = await reply.json()
  expect(body).toMatchObject({ group: { ...patch, name: 'Third', rev: 2 } })
  expect(await (await owner('GET', '')).json()).toEqual(body)
  expect((await editor('PATCH', '', { name: 'Last' }, 2)).status).toBe(200)
  const retry = await owner('PATCH', '', patch, 1, key)
  expect(retry.headers.get('Idempotency-Replayed')).toBe('true')
  expect(await retry.json()).toEqual(body)
  expect(await (await owner('GET', '')).json()).toMatchObject({ group: { name: 'Last', rev: 3 } })
  expect(sql.raw.query('SELECT legacy_k FROM group_rating_meta').values()).toEqual([[32]])
})

test('changing K in the group dialog pins the old K before the first match', async () => {
  sql.raw.run("UPDATE groups SET k_factor = 40 WHERE id = 'g'")
  expect((await editor('PATCH', '', { kFactor: 24 }, 0)).status).toBe(200)
  expect(sql.raw.query('SELECT legacy_k FROM group_rating_meta').values()).toEqual([[40]])
})

test('restore preserves replayed ratings and history without restoring removed links or tags', async () => {
  sql.raw.run("INSERT INTO group_tags (id, group_id, label, created_at, updated_at) VALUES ('a','g','Scout',0,0)")
  sql.raw.run(`UPDATE players SET tags='["a","gone"]',username='scout' WHERE id='a'`)
  const logged = await owner('POST', 'matches', duel)
  const { match } = await logged.json() as { match: { id: string } }
  expect((await editor('DELETE', 'players/a')).status).toBe(200)
  // A correction during the absence changes the archived rating too.
  expect((await owner('PATCH', 'matches/' + match.id, { input: { ...duel, winner: 1 } })).status).toBe(200)
  sql.raw.run("INSERT INTO group_player_emails VALUES ('g','a','synthetic@example.test','owner',1)")
  const list = await editor('GET', 'players/archived')
  expect(list.headers.get(revision)).toBe('3')
  const archive = await list.json()
  expect(archive).toMatchObject({ total: 1, next: null, items: [
    { id: 'a', username: 'scout', tags: ['Scout'], elo: 484 },
  ] })
  expect(JSON.stringify(archive)).not.toContain('example.test')
  const log = await (await owner('GET', 'matches')).json() as { events: unknown[] }
  const restore: Write = ['POST', 'players/a/restore', undefined, 3, key]
  const restored = await editor(...restore)
  expect(restored.status).toBe(200)
  expect(await restored.json()).toMatchObject({ player: { id: 'a', elo: 484, tags: ['a'], emails: [] } })
  expect((await editor(...restore)).headers.get('Idempotency-Replayed')).toBe('true')
  expect((await owner('POST', 'players/a/restore', undefined, 4)).status).toBe(404)
  expect(sql.raw.query("SELECT elo, base_elo, created_at FROM players WHERE id='a'").values()).toEqual([[484,500,1]])
  expect(sql.raw.query('SELECT count(*) FROM group_player_emails').values()).toEqual([[0]])
  expect(await (await owner('GET', 'matches')).json()).toMatchObject({ events: log.events })
  expect(await (await owner('GET', 'players/archived')).json()).toEqual({ total: 0, items: [], next: null })
})

test('archive pages preserve timestamp ties and block viewers, outsiders and cross-group restores', async () => {
  sql.raw.run(`WITH RECURSIVE n(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM n WHERE i<40)
    INSERT INTO players (id, owner_sub, group_id, name, skill, elo, base_elo, created_at, updated_at, deleted_at)
    SELECT 'x'||i,'owner','g','Past',5,500,500,1,1,90 FROM n`)
  const first = await (await owner('GET', 'players/archived')).json() as { next: string; items: {id:string}[] }
  expect(first.items).toHaveLength(40)
  const second = await (await owner('GET', 'players/archived?before=' + first.next)).json() as typeof first
  expect(second.next).toBeNull()
  expect(new Set([...first.items, ...second.items].map(p => p.id)).size).toBe(41)
  const db = databaseFromExecutor(sql)
  const viewer = client('viewer', db)
  sql.raw.run("INSERT INTO group_members (group_id,user_sub,role,created_at,updated_at) VALUES ('g','viewer','viewer',1,1)")
  expect((await viewer('GET', 'players/archived')).status).toBe(403)
  expect((await viewer('POST', 'players/x1/restore', undefined, 0)).status).toBe(403)
  expect((await client('outsider', db)('GET', 'players/archived')).status).toBe(404)
  expect((await client('owner', db, 'other')('POST', 'players/x1/restore', undefined, 0)).status).toBe(404)
  expect((await owner('POST', 'players/x1/restore')).status).toBe(400)
})

test('restoring into the last open slot is revision guarded and never displaces anyone', async () => {
  sql.raw.run("UPDATE players SET deleted_at=90")
  sql.raw.run(`WITH RECURSIVE n(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM n WHERE i<198)
    INSERT INTO players (id,owner_sub,group_id,name,skill,elo,base_elo,created_at,updated_at)
    SELECT 'p'||i,'owner','g','Player',5,500,500,1,1 FROM n`)
  await conflict(['POST', 'players/a/restore', undefined, 0, key], ['POST', 'players/b/restore', undefined, 0])
  expect((await owner('POST', 'players/a/restore', undefined, 1, key)).status).toBe(400)
  expect(sql.raw.query("SELECT COUNT(*) FROM players WHERE deleted_at IS NULL").values()).toEqual([[200]])
})

test('read-only correction previews match committed ratings across a manual adjustment and archive', async () => {
  const logged = await owner('POST', 'matches', duel)
  const { match } = await logged.json() as { match: { id: string } }
  const path = 'matches/' + match.id
  expect((await editor('PATCH', 'players/b', { elo: 630 })).status).toBe(200)
  expect((await editor('POST', 'matches', { ...duel, label: 'Last', winner: 1 })).status).toBe(201)
  expect((await editor('DELETE', 'players/a')).status).toBe(200)
  const ratings = () => sql.raw.query("SELECT id, elo FROM players WHERE group_id='g' ORDER BY id")
    .all() as { id: string; elo: number }[]
  const check = async (change: object, base: number, replayed: number) => {
    const before = snapshot()
    const result = await editor('POST', path + '/preview', change, base, key)
    expect(result.status).toBe(200)
    expect(result.headers.get('Cache-Control')).toBe('no-store')
    expect(snapshot()).toEqual(before)
    const preview = await result.json() as RatingPreview
    expect(preview.revision).toBe(base)
    expect(preview.replayed).toBe(replayed)
    const predicted = ratings()
    for (const row of preview.changes) {
      const player = predicted.find(p => p.id === row.id)!
      expect(row.archived).toBe(row.id === 'a')
      expect(player.elo).toBe(row.before)
      expect(row.after).not.toBe(row.before)
      player.elo = row.after
    }
    const commit = 'remove' in change
      ? await editor('DELETE', path, undefined, base)
      : await editor('PATCH', path, change, base)
    expect(commit.status).toBe(200)
    expect(ratings()).toEqual(predicted)
    return preview.changes.map(item => item.id)
  }
  expect(await check({ input: { ...duel, label: 'Renamed' } }, 4, 3)).toEqual([])
  expect(await check({ input: { ...duel, winner: 1 } }, 5, 3)).toContain('a')
  expect(await check({ position: 2 }, 6, 3)).toContain('b')
  expect(await check({ remove: true }, 7, 0)).toContain('a')
})

test('previews enforce access and validation, and a stale confirmation cannot overwrite a later write', async () => {
  const db = databaseFromExecutor(sql)
  sql.raw.run("INSERT INTO group_members (group_id,user_sub,role,created_at,updated_at) VALUES ('g','viewer','viewer',1,1)")
  const { match } = await (await owner('POST', 'matches', duel)).json() as { match: { id: string } }
  const path = 'matches/' + match.id
  const preview = path + '/preview'
  const change = { remove: true }
  const before = snapshot()
  expect((await client('viewer', db)('POST', preview, change, 1)).status).toBe(403)
  expect((await client('owner', db, 'other')('POST', preview, change, 0)).status).toBe(404)
  expect((await owner('POST', preview, change)).status).toBe(409)
  expect((await owner('POST', preview, { ...change, input: duel }, 1)).status).toBe(400)
  expect((await owner('POST', preview, { input: { ...duel, winner: -1 } }, 1)).status).toBe(400)
  expect((await owner('POST', preview, change, 1)).status).toBe(200)
  expect(snapshot()).toEqual(before)
  expect((await editor('PATCH', path, { input: { ...duel, winner: 1 } }, 1)).status).toBe(200)
  const updated = snapshot()
  expect((await owner('POST', preview, change, 1)).status).toBe(409)
  expect((await owner('DELETE', path, undefined, 1)).status).toBe(409)
  expect(snapshot()).toEqual(updated)
})

test('two concurrent matches commit one complete set of ratings and one revision', async () => {
  await conflict(['POST', 'matches', { ...duel, winner: 1 }, 0, key], ['POST', 'matches', duel, 0])
  const log = await owner('GET', 'matches')
  const roster = await editor('GET', 'players')
  for (const read of [log, roster]) expect(read.headers.get(revision)).toBe('1')
  expect(await log.json()).toMatchObject({
    total: 1,
    events: [{ position: 0, winner: 0, teams: [
      { players: [{ id: 'a', eloBefore: 500, eloAfter: 516, delta: 16 }] },
      { players: [{ id: 'b', eloBefore: 500, eloAfter: 484, delta: -16 }] },
    ] }],
  })
  expect(await roster.json()).toMatchObject({ players: [{ id: 'a', elo: 516 }, { id: 'b', elo: 484 }] })
  const before = snapshot()
  expect((await owner('POST', 'matches', duel, 0)).status).toBe(409)
  expect(snapshot()).toEqual(before)
})

test('a lost response replays on a fresh app even with the original revision', async () => {
  const request: Write = ['POST', 'matches', duel, 0, key]
  const first = await editor(...request)
  expect(first.status).toBe(201)
  expect(first.headers.get(revision)).toBe('1')
  const before = snapshot()
  const retry = client('editor', databaseFromExecutor(sql))
  const replay = await retry(...request)
  expect(replay.status).toBe(first.status)
  expect(replay.headers.get('Idempotency-Replayed')).toBe('true')
  expect(await replay.json()).toEqual(await first.json())
  expect((await retry('POST', 'matches', { ...duel, winner: 1 }, 1, key)).status).toBe(409)
  expect(snapshot()).toEqual(before)
})

test('import tokens are independent across actors and groups', async () => {
  const other = client('owner', databaseFromExecutor(sql), 'other')
  for (const write of [owner, editor, other]) {
    const created = await write('POST', 'players', imports, undefined, key)
    expect(created.status).toBe(201)
    expect(created.headers.get('Idempotency-Replayed')).toBeNull()
    expect(await created.json()).toMatchObject({ players: [{ name: 'Kai', elo: 612 }, { name: 'Lee', elo: 300 }] })
  }
  expect(sql.raw.query('SELECT group_id, COUNT(*) FROM players GROUP BY group_id ORDER BY group_id').values())
    .toEqual([['g', 6], ['other', 2]])
})

test('an editor cannot reuse either group’s key to read or change another private group', async () => {
  const request: Write = ['POST', 'players', imports, 0, key]
  expect((await editor(...request)).status).toBe(201)
  const db = databaseFromExecutor(sql)
  expect((await client('owner', db, 'other')(...request)).status).toBe(201)
  const before = snapshot()
  const denied = await client('editor', db, 'other')(...request)
  expect([403, 404]).toContain(denied.status)
  expect(denied.headers.has('Idempotency-Replayed')).toBe(false)
  expect(await denied.text()).not.toContain('Kai')
  expect(snapshot()).toEqual(before)
})

test('competing imports, edits and archives reject stale plans even for legacy clients', async () => {
  expect((await owner('POST', 'matches', duel)).status).toBe(201)
  await conflict(['POST', 'players', imports], ['POST', 'players', { name: 'Alex', skill: 7 }])
  await conflict(['DELETE', 'players/a'], ['PATCH', 'players/a', { name: 'Ace', elo: 700 }])
  await conflict(['PATCH', 'players/a', { elo: 800 }], ['DELETE', 'players/a'])
  expect(sql.raw.query("SELECT elo, name, deleted_at IS NOT NULL FROM players WHERE id='a'").values())
    .toEqual([[700, 'Ace', 1]])
})

test('match edit, delete and reorder never overwrite another committed replay', async () => {
  const add = async (label: string) => {
    const response = await owner('POST', 'matches', { ...duel, label })
    expect(response.status).toBe(201)
    return 'matches/' + ((await response.json()) as { match: { id: string } }).match.id
  }
  const a = await add('A')
  const b = await add('B')
  const edit = { input: { ...duel, label: 'Corrected', winner: 1 } }
  await conflict(['PATCH', a, edit], ['PATCH', b, { position: 0 }])
  await conflict(['DELETE', b], ['PATCH', b, edit])
  await conflict(['PATCH', a, { position: 0 }], ['DELETE', a])
  expect(await (await owner('GET', 'matches')).json()).toMatchObject({
    total: 1, events: [{ label: 'Corrected', winner: 1 }],
  })
  expect(sql.raw.query('SELECT player_id, elo_after FROM rating_results ORDER BY player_id').values())
    .toEqual([['a', 484], ['b', 516]])
})

test('a late SQL failure rolls back the event, ratings and token, allowing a clean retry', async () => {
  const request: Write = ['POST', 'matches', duel, 0, key]
  const before = snapshot()
  sql.raw.run(`CREATE TRIGGER fail_slot BEFORE INSERT ON rating_results WHEN NEW.slot = '1:0'
    BEGIN SELECT RAISE(ABORT, 'test result failure'); END`)
  expect((await owner(...request)).status).toBe(500)
  expect(snapshot()).toEqual(before)
  sql.raw.run('DROP TRIGGER fail_slot')
  const retry = await owner(...request)
  expect(retry.status).toBe(201)
  expect(retry.headers.get('Idempotency-Replayed')).toBeNull()
  expect(retry.headers.get(revision)).toBe('1')
})

test('demotion blocks both an in-flight commit and replay of a previous response', async () => {
  const request: Write = ['POST', 'matches', duel, 0, key]
  expect((await editor(...request)).status).toBe(201)
  const before = snapshot()
  beforeCommit = async () => {
    // Membership may change before the separate revision bump.
    sql.raw.run("UPDATE group_members SET role='viewer' WHERE group_id='g' AND user_sub='editor'")
  }
  expect([403, 404, 409]).toContain((await editor('POST', 'matches', duel, 1)).status)
  expect((await editor(...request)).status).toBe(403)
  expect(snapshot()).toEqual(before)
})

test('concurrent identical deliveries share one import, one revision and one response', async () => {
  const input: Write = ['POST', 'players', imports, 0, key]
  let first: unknown
  beforeCommit = async () => { first = await (await owner(...input)).json() }
  const second = await owner(...input)
  expect(second.status).toBe(201)
  expect(second.headers.get('Idempotency-Replayed')).toBe('true')
  expect(await second.json()).toEqual(first)
  expect(sql.raw.query('SELECT count(*) FROM players').values()).toEqual([[4]])
  expect(sql.raw.query('SELECT rev FROM groups WHERE id=?').values('g')).toEqual([[1]])
})

test('receipt count and lifetime are bounded, and eviction cannot bypass the revision', async () => {
  const input: Write = ['PUT', 'settings', { kFactor: 18 }, 0, key]
  expect((await owner(...input)).status).toBe(200)
  for (let rev = 1; rev <= RECEIPT_LIMIT; rev++) {
    const write = await owner('PUT', 'settings', { kFactor: 20 }, rev, crypto.randomUUID())
    expect(write.status).toBe(200)
  }
  expect(sql.raw.query('SELECT count(*) FROM group_write_receipts').values()).toEqual([[RECEIPT_LIMIT]])
  expect((await owner(...input)).status).toBe(409)
  const last: Write = ['PUT', 'settings', { kFactor: 21 }, RECEIPT_LIMIT + 1, key]
  expect((await owner(...last)).status).toBe(200)
  sql.raw.run('UPDATE group_write_receipts SET created_at=0')
  expect((await owner(...last)).status).toBe(409)
  expect((await owner('PUT', 'settings', { kFactor: 22 }, undefined, crypto.randomUUID())).status).toBe(200)
  expect(sql.raw.query('SELECT count(*) FROM group_write_receipts').values()).toEqual([[1]])
})

test('a failed append rolls back automatic compaction, including its anchors and summaries', async () => {
  sql.raw.run(`WITH RECURSIVE n(i) AS (VALUES(0) UNION ALL SELECT i+1 FROM n WHERE i < 999)
    INSERT INTO rating_events (id, owner_sub, group_id, position, kind, payload, created_at, updated_at)
    SELECT 'e'||i, 'owner', 'g', i, 'adjust', '{"playerId":"a","elo":640,"reason":"test"}', i, i FROM n`)
  sql.raw.run("UPDATE players SET elo=640, skill=6 WHERE id='a'")
  sql.raw.run(`CREATE TRIGGER fail_revision BEFORE UPDATE OF rev ON groups
    BEGIN SELECT RAISE(ABORT, 'late failure'); END`)
  const before = snapshot()
  expect((await owner('POST', 'matches', duel, 0, key)).status).toBe(500)
  expect(snapshot()).toEqual(before)
  sql.raw.run('DROP TRIGGER fail_revision')
  expect((await owner('POST', 'matches', duel, 0, key)).status).toBe(201)
  expect(sql.raw.query('SELECT rev FROM groups WHERE id=?').values('g')).toEqual([[1]])
  expect(sql.raw.query('SELECT count(*) FROM rating_events').values()).toEqual([[501]])
  expect(sql.raw.query('SELECT base_elo FROM players WHERE id=?').values('a')).toEqual([[640]])
})

test('an older database upgrades and the receipt-only rollback preserves existing rows', async () => {
  sql.raw.run('DROP TABLE group_write_receipts')
  const original = sql.raw.query('SELECT * FROM players').values()
  await ensureSchema(databaseFromExecutor(sql))
  expect(sql.raw.query('SELECT count(*) FROM group_write_receipts').values()).toEqual([[0]])
  sql.raw.run('DROP TABLE group_write_receipts')
  expect(sql.raw.query('SELECT * FROM players').values()).toEqual(original)
  await ensureSchema(databaseFromExecutor(sql))
  expect((await owner('POST', 'matches', duel, 0, key)).status).toBe(201)
})
