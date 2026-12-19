/**
 * Explicit, offline rating migration. No HTTP route or automatic startup write.
 * See README for preview, apply and verification commands.
 */
import { existsSync } from 'node:fs'
import { createLibsqlDatabase } from '../src/server/libsql'
import {
  CONSERVED_FORMULA,
  eventFormula,
  isKFactor,
  replay,
  skillFromElo,
  type MatchInput,
  type RatingEvent,
} from '../src/shared/elo'
import type { Database, Statement } from '../src/worker/db'
import { createBunSqliteDatabase } from './bun-sqlite'

type Group = {
  id: string
  rev: number
  k_factor: number
  legacy_k: number | null
  removed: number
}
type Player = { id: string; name: string; base_elo: number; elo: number; skill: number }
type Event = {
  id: string
  kind: string
  position: number
  payload: string
  created_at: number
  updated_at: number
}
type Result = {
  event_id: string
  slot: string
  player_id: string | null
  elo_before: number
  elo_after: number
  delta: number
}

function requireValid(ok: unknown, reason: string): asserts ok {
  if (!ok) throw new Error(`Elo migration stopped. ${reason}`)
}

async function groupsWithMatches(db: Database) {
  const unassigned = await db.prepare(
    `SELECT COUNT(*) AS n FROM rating_events e LEFT JOIN groups g ON e.group_id = g.id
     WHERE e.kind = 'match' AND g.id IS NULL`,
  ).first<{ n: number }>()
  requireValid(unassigned?.n === 0, 'Assign legacy workspaces to groups first.')
  return (await db.prepare(
    `SELECT g.id, g.rev, g.k_factor, m.legacy_k, COALESCE(s.removed, 0) AS removed
     FROM groups g LEFT JOIN group_rating_meta m ON g.id = m.group_id
     LEFT JOIN group_squashes s ON g.id = s.group_id
     WHERE EXISTS (SELECT 1 FROM rating_events e WHERE e.group_id = g.id AND e.kind = 'match')
     ORDER BY g.id`,
  ).all<Group>()).results
}

function convert(row: Event, legacyK: number): RatingEvent {
  const base = {
    id: row.id, position: row.position, createdAt: row.created_at, updatedAt: row.updated_at,
  }
  const payload = JSON.parse(row.payload)
  if (row.kind === 'adjust') {
    requireValid(typeof payload.playerId === 'string' && Number.isInteger(payload.elo),
      'Invalid manual adjustment.')
    return { ...base, kind: 'adjust', payload }
  }
  requireValid(row.kind === 'match', 'Unknown event kind.')
  const input: MatchInput = payload
  const prior = eventFormula(input)
  requireValid(input.formula == null || input.formula === prior, 'Unknown formula.')
  const seen = new Set<string>()
  for (const team of input.teams) {
    for (const player of team.players) {
      requireValid(typeof player.tracked === 'boolean' && Number.isInteger(player.damage) &&
        player.damage >= 0 && typeof player.id === 'string' && !seen.has(player.id),
      'Invalid or duplicate player in match.')
      seen.add(player.id)
    }
  }
  const k = prior !== 1 && isKFactor(input.k) ? input.k : legacyK
  return { ...base, kind: 'match', payload: { ...input, formula: CONSERVED_FORMULA, k } }
}

async function plan(db: Database, group: Group) {
  const [roster, log, results] = await Promise.all([
    db.prepare('SELECT id, name, base_elo, elo, skill FROM players WHERE group_id = ?')
      .bind(group.id).all<Player>(),
    db.prepare(`SELECT id, kind, position, payload, created_at, updated_at FROM rating_events
      WHERE group_id = ? ORDER BY position, created_at, id`).bind(group.id).all<Event>(),
    db.prepare(`SELECT event_id, slot, player_id, elo_before, elo_after, delta FROM rating_results
      WHERE group_id = ?`).bind(group.id).all<Result>(),
  ])
  const legacyK = isKFactor(group.legacy_k) ? group.legacy_k : group.k_factor
  requireValid(isKFactor(legacyK), 'Missing historical K.')
  const events = log.results.map((row) => convert(row, legacyK))
  const playerIds = new Set(roster.results.map((player) => player.id))
  const { elos, outcomes } = replay(events, roster.results.map((player) => ({
    id: player.id, name: player.name, baseElo: player.base_elo,
  })), group.k_factor, legacyK)
  const rows = new Map(results.results.map((r) => [`${r.event_id}:${r.slot}`, r]))
  const changes: Statement[] = []
  let matches = 0
  let converted = 0
  let changedResults = 0
  let changedPlayers = 0
  let oldMatchNet = 0
  let adjustmentChange = 0
  let rosterChange = 0

  function checkRow(id: string, slot: string, player: string | null, before: number, after: number) {
    const key = `${id}:${slot}`
    const row = rows.get(key)
    requireValid(player === null || playerIds.has(player), 'Missing tracked player in roster.')
    requireValid(row && row.player_id === player, 'Stored result does not match the lineup.')
    rows.delete(key)
    const delta = after - before
    if (slot === '0') adjustmentChange += delta - row.delta
    else oldMatchNet += row.delta
    if (row.elo_before === before && row.elo_after === after && row.delta === delta) return
    changedResults++
    changes.push(db.prepare(
      'UPDATE rating_results SET elo_before = ?, elo_after = ?, delta = ? WHERE group_id = ? AND event_id = ? AND slot = ?',
    ).bind(before, after, delta, group.id, id, slot))
  }

  for (const [index, event] of events.entries()) {
    const outcome = outcomes.get(event.id)
    requireValid(outcome, 'Missing replay result.')
    if (outcome.kind === 'adjust') {
      const { playerId, eloBefore, eloAfter } = outcome.result
      checkRow(event.id, '0', playerId, eloBefore, eloAfter)
      continue
    }
    requireValid(event.kind === 'match' && outcome.result.teams.length > 0, 'Invalid match.')
    matches++
    const original: MatchInput = JSON.parse(log.results[index]!.payload)
    if (original.formula !== CONSERVED_FORMULA || original.k !== event.payload.k) {
      converted++
      changes.push(db.prepare('UPDATE rating_events SET payload = ? WHERE group_id = ? AND id = ?')
        .bind(JSON.stringify(event.payload), group.id, event.id))
    }
    let net = 0
    for (const [team, lineup] of outcome.result.teams.entries()) {
      for (const [slot, player] of lineup.players.entries()) {
        net += player.delta
        checkRow(event.id, `${team}:${slot}`, player.id, player.eloBefore, player.eloAfter)
      }
    }
    requireValid(net === 0, 'Nonzero match total.')
  }
  requireValid(rows.size === 0, 'Unexpected stored results.')
  for (const player of roster.results) {
    const elo = elos.get(player.id)!
    const skill = skillFromElo(elo)
    if (player.elo === elo && player.skill === skill) continue
    changedPlayers++
    rosterChange += elo - player.elo
    changes.push(db.prepare('UPDATE players SET elo = ?, skill = ? WHERE group_id = ? AND id = ?')
      .bind(elo, skill, group.id, player.id))
  }
  const summary = {
    matches, converted, adjustments: events.length - matches, removed: group.removed,
    players: roster.results.length, changedPlayers, rosterChange, oldMatchNet,
    adjustmentChange, resultRows: results.results.length, changedResults,
  }
  if (!converted) {
    requireValid(!changes.length, 'Current formula and stored ratings disagree.')
    return { summary, statements: [] }
  }
  // Keep the exact pre-migration columns in the same database. A missing or
  // changed revision yields NULL and violates the constraint, aborting the batch.
  const backup = db.prepare(
    `INSERT INTO elo_v7_backup (group_id, rev, saved_at, players, events, results)
     VALUES (?, (SELECT rev FROM groups WHERE id = ? AND rev = ?
       AND (SELECT COUNT(*) FROM rating_events WHERE group_id = ?) = ?
       AND (SELECT COUNT(*) FROM rating_results WHERE group_id = ?) = ?), ?,
       (SELECT json_group_array(json_array(id, elo, skill)) FROM players WHERE group_id = ?),
       (SELECT json_group_array(json_array(id, payload)) FROM rating_events WHERE group_id = ?),
       (SELECT json_group_array(json_array(event_id, slot, elo_before, elo_after, delta))
        FROM rating_results WHERE group_id = ?))`,
  ).bind(group.id, group.id, group.rev, group.id, events.length, group.id, results.results.length,
    Date.now(), group.id, group.id, group.id)
  const bump = db.prepare('UPDATE groups SET rev = rev + 1 WHERE id = ?').bind(group.id)
  return { summary, statements: [backup, ...changes, bump] }
}

export async function migrateElo(db: Database, apply = false) {
  const groups = await groupsWithMatches(db)
  const plans = []
  for (const group of groups) plans.push(await plan(db, group))
  const statements = plans.flatMap((item) => item.statements)
  if (apply && statements.length) {
    await db.batch([
      db.prepare(`CREATE TABLE IF NOT EXISTS elo_v7_backup (
        group_id TEXT PRIMARY KEY, rev INTEGER NOT NULL, saved_at INTEGER NOT NULL,
        players TEXT NOT NULL, events TEXT NOT NULL, results TEXT NOT NULL
      )`),
      ...statements,
    ])
    // Read through the adapter again and replay the persisted payloads. Every
    // current player and every slot, including adjustments, must already agree.
    for (const group of await groupsWithMatches(db)) {
      const checked = await plan(db, group)
      requireValid(!checked.statements.length, 'Verification found unconverted matches.')
    }
  }
  return plans.map(({ summary }) => summary)
}

if (import.meta.main) {
  const [target, ...options] = process.argv.slice(2)
  const apply = options[0] === '--apply'
  requireValid(target && options.length === Number(apply),
    'Use bun scripts/migrate-elo.ts <sqlite-path|--turso> [--apply].')
  try {
    let db: Database
    if (target === '--turso') {
      const { TURSO_DATABASE_URL: url, TURSO_AUTH_TOKEN: token } = process.env
      requireValid(url && token, 'Turso is not configured.')
      db = createLibsqlDatabase(url, token)
    } else {
      requireValid(existsSync(target), 'SQLite file not found.')
      db = createBunSqliteDatabase(target)
    }
    const groups = await migrateElo(db, apply)
    console.log('ELO_V7', JSON.stringify({ mode: apply ? 'applied and verified' : 'preview', groups }))
  } catch (error) {
    // Keep database URLs, SQL parameters and player information out of build logs.
    const message = error instanceof Error && error.message.startsWith('Elo migration stopped.')
      ? error.message : String((error as { code?: string }).code ?? 'database or input error')
    console.error('ELO_V7 failed', message)
    process.exitCode = 1
  }
}
