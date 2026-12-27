import type { MiddlewareHandler } from 'hono'
import type { Database, Statement } from './db'
import type { AppContext } from './guard'
import { bumpRev, roleFor } from './groups'

export const RECEIPT_LIMIT = 32
const LIFETIME = 24 * 60 * 60 * 1000

// A conditional UPDATE alone silently affects zero rows on conflict. Force
// the batch to fail before its first mutation via the revision NOT NULL
// constraint. The SELECT produces no rows when the precondition holds.
export function revisionGuard(
  db: Database, groupId: string, revision: number, actor?: string,
): Statement {
  const permitted = actor === undefined ? '' : `AND (g.owner_sub = ? OR EXISTS (
    SELECT 1 FROM group_members m WHERE m.group_id = g.id AND m.user_sub = ? AND m.role = 'editor'
  ))`
  return db.prepare(`INSERT INTO group_write_receipts
    (group_id, actor, request_id, fingerprint, revision, status, response, created_at)
    SELECT '', '', '', '', NULL, 0, '', 0 WHERE NOT EXISTS (
      SELECT 1 FROM groups g WHERE g.id = ? AND g.rev = ? AND g.deleted_at IS NULL ${permitted}
    )`).bind(groupId, revision, ...(actor === undefined ? [] : [actor, actor]))
}

type Receipt = { fingerprint: string; revision: number; status: number; response: string }

async function digest(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('')
}

/**
 * Run after the normal group guard. Handlers read the current snapshot and
 * stage SQL only. Publish their JSON only after the whole batch commits.
 */
export const groupWrite: MiddlewareHandler<AppContext> = async (c, next) => {
  const db = c.get('db')
  const groupId = c.get('groupId')
  const actor = c.get('user').sub
  const base = c.get('access')!.rev
  const key = c.req.header('Idempotency-Key')
  const expected = c.req.header('X-Group-Revision')
  if (expected !== undefined && (!/^(0|[1-9]\d*)$/.test(expected) ||
      !Number.isSafeInteger(Number(expected))))
    return c.json({ error: 'Invalid group revision.' }, 400)
  if (key !== undefined && !/^[a-zA-Z0-9._:-]{8,128}$/.test(key))
    return c.json({ error: 'Invalid request ID.' }, 400)

  const fingerprint = key && await digest(JSON.stringify([
    c.req.method, c.req.path, await c.req.text(),
  ]))
  const prior = async () => {
    if (!key) return null
    const row = await db.prepare(`SELECT fingerprint, revision, status, response
      FROM group_write_receipts WHERE group_id = ? AND actor = ? AND request_id = ?
      AND created_at >= ?`).bind(groupId, actor, key, Date.now() - LIFETIME).first<Receipt>()
    if (!row) return null
    if (row.fingerprint !== fingerprint)
      return c.json({ code: 'request_id_reused', error: 'This request ID was used for a different change.' }, 409)
    c.header('X-Group-Revision', String(row.revision))
    c.header('Idempotency-Replayed', 'true')
    c.header('Content-Type', 'application/json; charset=UTF-8')
    return c.body(row.response, row.status as 200 | 201)
  }
  const conflict = (revision: number) => {
    c.header('X-Group-Revision', String(revision))
    return c.json({ code: 'revision_conflict', revision,
      error: 'Another editor changed this group. Refresh and review your changes before saving.' }, 409)
  }
  // A lost success response is retried with the *old* revision.
  const saved = await prior()
  if (saved) return saved
  if (expected !== undefined && Number(expected) !== base) return conflict(base)

  const changes: Statement[] = []
  c.set('changes', changes)
  c.set('writeAt', Date.now())
  await next()
  const recover = async () => {
    const role = await roleFor(db, groupId, actor)
    if (role !== 'owner' && role !== 'editor')
      return c.json({ error: 'You no longer have permission to edit this group.' }, 403)
    const duplicate = await prior()
    if (duplicate) return duplicate
    const now = await db.prepare('SELECT rev FROM groups WHERE id = ? AND deleted_at IS NULL')
      .bind(groupId).first<{ rev: number }>()
    return now && now.rev !== base ? conflict(now.rev) : null
  }
  if (!c.res.ok) {
    // A concurrent delete may make a retry look like "not found".
    if (c.res.status === 404 || (key && c.res.status === 400)) {
      const raced = await recover()
      if (raced) c.res = raced
    }
    return
  }
  const at = Date.now()
  const batch = [revisionGuard(db, groupId, base, actor), ...changes]
  if (key) {
    const body = await c.res.clone().text()
    batch.push(
      db.prepare(`DELETE FROM group_write_receipts WHERE group_id = ? AND
        (created_at < ? OR revision IN (SELECT revision FROM group_write_receipts
        WHERE group_id = ? ORDER BY revision DESC LIMIT -1 OFFSET ?))`)
        .bind(groupId, at - LIFETIME, groupId, RECEIPT_LIMIT - 1),
      db.prepare(`INSERT INTO group_write_receipts
        (group_id, actor, request_id, fingerprint, revision, status, response, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
        .bind(groupId, actor, key, fingerprint, base + 1, c.res.status, body, at),
    )
  }
  batch.push(bumpRev(db, groupId, c.get('writeAt')))
  try {
    await db.batch(batch)
  } catch (error) {
    const raced = await recover()
    if (!raced) throw error
    c.res = raced
    return
  }
  c.header('X-Group-Revision', String(base + 1))
}
