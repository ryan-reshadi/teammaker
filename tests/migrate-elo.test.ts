import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { bunSqliteExecutor } from '../scripts/bun-sqlite'
import { migrateElo } from '../scripts/migrate-elo'
import { databaseFromExecutor } from '../src/server/libsql'
import { ensureSchema, type Database } from '../src/worker/db'

describe('offline Elo migration', () => {
  let db: Database
  let raw: ReturnType<typeof bunSqliteExecutor>['raw']

  beforeEach(async () => {
    const executor = bunSqliteExecutor(':memory:')
    raw = executor.raw
    db = databaseFromExecutor(executor)
    await ensureSchema(db)

    // Pinned pre-migration values. The removed prefix left anchors of 650
    // and 460. Bo has since been archived and Cal never played in this window.
    raw.run(`INSERT INTO groups (id, owner_sub, name, k_factor, rev, created_at, updated_at)
      VALUES ('g', 'owner', 'Duel', 64, 8, 1, 2)`)
    raw.run("INSERT INTO group_rating_meta VALUES ('g', 16, 1)")
    raw.run("INSERT INTO group_squashes VALUES ('g', 10, 1)")
    raw.run(`INSERT INTO players
      (id, owner_sub, group_id, name, skill, elo, base_elo, deleted_at, created_at, updated_at)
      VALUES ('a', 'owner', 'g', 'Ada', 6, 602, 650, NULL, 1, 1),
             ('b', 'owner', 'g', 'Bo', 4, 434, 460, 99, 1, 1),
             ('c', 'owner', 'g', 'Cal', 8, 777, 777, NULL, 1, 1)`)
    const duel = (winner: number, a: number, b: number) => ({
      label: 'Duel', winner,
      teams: [
        { players: [{ id: 'a', name: 'Ada', damage: a, tracked: true }] },
        { players: [{ id: 'b', name: 'Bo', damage: b, tracked: true }] },
      ],
    })
    const events = [
      ['m10', 'match', duel(1, 300, 50)],
      ['fix', 'adjust', { playerId: 'a', elo: 580, reason: 'Fix' }],
      ['m12', 'match', { ...duel(0, 800, 20), formula: 6, k: 48 }],
      ['m13', 'match', { ...duel(1, 300, 100), formula: 7, k: 24 }],
    ] as const
    events.forEach(([id, kind, payload], i) => {
      raw.run(`INSERT INTO rating_events
        (id, owner_sub, group_id, position, kind, payload, created_at, updated_at)
        VALUES (?, 'owner', 'g', ?, ?, ?, 1, 1)`, [id, i + 10, kind, JSON.stringify(payload)])
    })
    raw.run(`INSERT INTO rating_results
      (event_id, owner_sub, group_id, slot, player_id, name, elo_before, elo_after, delta)
      VALUES ('m10', 'owner', 'g', '0:0', 'a', 'Ada', 650, 644, -6),
             ('m10', 'owner', 'g', '1:0', 'b', 'Bo', 460, 463, 3),
             ('fix', 'owner', 'g', '0', 'a', 'Ada', 644, 580, -64),
             ('m12', 'owner', 'g', '0:0', 'a', 'Ada', 580, 618, 38),
             ('m12', 'owner', 'g', '1:0', 'b', 'Bo', 463, 418, -45),
             ('m13', 'owner', 'g', '0:0', 'a', 'Ada', 618, 602, -16),
             ('m13', 'owner', 'g', '1:0', 'b', 'Bo', 418, 434, 16)`)
  })

  afterEach(() => raw.close())

  const snapshot = () => ({
    groups: raw.query('SELECT id, rev, k_factor FROM groups').values(),
    players: raw.query('SELECT id, elo, skill FROM players ORDER BY id').values(),
    events: raw.query('SELECT id, payload FROM rating_events ORDER BY position').values(),
    results: raw.query(`SELECT event_id, slot, elo_before, elo_after, delta
      FROM rating_results ORDER BY event_id, slot`).values(),
    backup: raw.query("SELECT name FROM sqlite_master WHERE name = 'elo_v7_backup'").get(),
  })

  test('the default preview counts differences without writing anything', async () => {
    const before = snapshot()
    expect(await migrateElo(db)).toEqual([{
      matches: 3, converted: 2, adjustments: 1, removed: 10, players: 3,
      changedPlayers: 2, rosterChange: 13, oldMatchNet: -10, adjustmentChange: 3,
      resultRows: 7, changedResults: 7,
    }])
    expect(snapshot()).toEqual(before)
  })

  test('replays from anchors through absolute edits and later v7 games exactly once', async () => {
    const before = snapshot()
    await migrateElo(db, true)
    const after = snapshot()
    expect(after.groups).toEqual([['g', 9, 64]])
    expect(after.players).toEqual([['a', 594, 6], ['b', 455, 5], ['c', 777, 8]])
    expect(raw.query('SELECT id, base_elo, deleted_at FROM players ORDER BY id').values())
      .toEqual([['a', 650, null], ['b', 460, 99], ['c', 777, null]])
    expect(raw.query('SELECT removed FROM group_squashes').values()).toEqual([[10]])
    const ks = [16, null, 48, 24]
    expect(after.events).toEqual(before.events.map(([id, json], i) => [
      id, ks[i] === null ? json : JSON.stringify({ ...JSON.parse(String(json)), formula: 7, k: ks[i] }),
    ]))
    expect(after.results).toEqual([
      ['fix', '0', 641, 580, -61],
      ['m10', '0:0', 650, 641, -9], ['m10', '1:0', 460, 469, 9],
      ['m12', '0:0', 580, 609, 29], ['m12', '1:0', 469, 440, -29],
      ['m13', '0:0', 609, 594, -15], ['m13', '1:0', 440, 455, 15],
    ])

    const backups = () => raw.query('SELECT * FROM elo_v7_backup').all()
    const saved = backups()
    expect(saved).toHaveLength(1)
    const backup = saved[0] as { group_id: string; rev: number; players: string; events: string; results: string }
    expect(backup).toMatchObject({ group_id: 'g', rev: 8 })
    for (const key of ['players', 'events', 'results'] as const)
      expect(JSON.parse(backup[key]).sort()).toEqual([...before[key]].sort())

    expect((await migrateElo(db, true))[0]).toMatchObject({
      converted: 0, changedResults: 0, changedPlayers: 0, oldMatchNet: 0, rosterChange: 0,
    })
    expect(snapshot()).toEqual(after)
    expect(backups()).toEqual(saved)
  })

  test('refuses a missing historical slot before writing', async () => {
    raw.run("DELETE FROM rating_results WHERE event_id = 'm12' AND slot = '1:0'")
    const before = snapshot()
    await expect(migrateElo(db, true)).rejects.toThrow('Stored result does not match the lineup')
    expect(snapshot()).toEqual(before)
  })

  test('refuses a missing tracked player instead of guessing a starting rating', async () => {
    raw.run("DELETE FROM players WHERE id = 'b'")
    const before = snapshot()
    await expect(migrateElo(db, true)).rejects.toThrow('Missing tracked player in roster')
    expect(snapshot()).toEqual(before)
  })

  test('a group edit between the preview and write invalidates the batch', async () => {
    const before = snapshot()
    const concurrent: Database = {
      prepare: (sql) => db.prepare(sql),
      batch: async (statements) => {
        raw.run("UPDATE groups SET rev = 9 WHERE id = 'g'")
        return db.batch(statements)
      },
    }
    await expect(migrateElo(concurrent, true)).rejects.toThrow('elo_v7_backup.rev')
    expect(snapshot()).toEqual({ ...before, groups: [['g', 9, 64]] })
  })

  test('a failure at the revision bump rolls back every change and the backup', async () => {
    raw.run(`CREATE TRIGGER fail_revision BEFORE UPDATE OF rev ON groups
      BEGIN SELECT RAISE(ABORT, 'failed revision'); END`)
    const before = snapshot()
    await expect(migrateElo(db, true)).rejects.toThrow('failed revision')
    expect(snapshot()).toEqual(before)
  })
})
