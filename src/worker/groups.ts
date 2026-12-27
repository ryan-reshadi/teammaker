import { DEFAULT_K_FACTOR, isKFactor } from '../shared/elo'
import { ROLE_IDS, ROLES } from '../shared/roles'
import type {
  BookmarkedGroup,
  GroupDetail,
  GroupMember,
  GroupRole,
  GroupSummary,
  GroupTag,
  GroupVisibility,
  InviteRef,
} from '../shared/types'
import { cleanText } from '../shared/text'
import type { Database, Statement } from './db'

export const MAX_GROUPS = 25
export const MAX_BOOKMARKS = 200
export const MAX_MEMBERS = 100
export const MAX_TAGS = 16
export const MAX_GROUP_NAME = 40
export const MAX_TAG_LABEL = 24
export const MAX_TAG_SHORT = 3
export const MAX_TAG_ID = 40
export const MAX_EMAIL_LENGTH = 254
export const MAX_REQUEST_NOTE = 280
export const MAX_EMAILS_PER_PLAYER = 10

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export type GroupRow = {
  id: string
  owner_sub: string
  owner_name: string
  owner_email?: string
  name: string
  k_factor: number
  visibility: string
  allow_create_requests: number
  allow_represent_requests: number
  rev: number
  created_at: number
  updated_at: number
  role?: string | null
  player_count?: number
  member_count?: number
  average_elo?: number | null
}

/** The stored visibility, defaulting to the safest level for an old row. */
export const isGroupVisibility = (value: unknown): value is GroupVisibility =>
  value === 'public' || value === 'transparent' || value === 'private'

/**
 * Everything the guard needs to decide who may read a group, in one query.
 * Liveness is reported rather than filtered so a deleted group is a 404 and
 * never a silent link seat.
 */
export type GroupAccess = {
  rev: number
  visibility: GroupVisibility
  allowCreateRequests: boolean
  allowRepresentRequests: boolean
  deleted: boolean
}

export async function loadGroupAccess(
  db: Database,
  groupId: string,
): Promise<GroupAccess | null> {
  const row = await db
    .prepare(
      `SELECT rev, visibility, allow_create_requests, allow_represent_requests,
              deleted_at
       FROM groups WHERE id = ?`,
    )
    .bind(groupId)
    .first<{
      rev: number
      visibility: string
      allow_create_requests: number
      allow_represent_requests: number
      deleted_at: number | null
    }>()
  if (!row) return null
  return {
    rev: row.rev,
    visibility: isGroupVisibility(row.visibility) ? row.visibility : 'private',
    allowCreateRequests: row.allow_create_requests !== 0,
    allowRepresentRequests: row.allow_represent_requests !== 0,
    deleted: Boolean(row.deleted_at),
  }
}

export type TagRow = {
  id: string
  label: string
  short: string
  sort: number
}

export type MemberRow = {
  user_sub: string
  role: string
  display_name: string
  email?: string | null
  created_at: number
  /** The invite this member joined through, when one is on record. */
  invite_id?: string | null
  invite_role?: string | null
  invite_created_at?: number | null
  invite_token?: string | null
  invite_revoked_at?: number | null
}

export const isGroupRole = (value: unknown): value is GroupRole =>
  value === 'owner' || value === 'editor' || value === 'viewer'

/** Emails are labels on a player, stored lowercase and never used for access. */
export const readEmail = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const email = value.trim().toLowerCase()
  return email.length >= 3 &&
    email.length <= MAX_EMAIL_LENGTH &&
    EMAIL_SHAPE.test(email) &&
    !/[\u0000-\u001f\u007f]/.test(email)
    ? email
    : null
}

/** A request's personal note is optional free text with a small bound. */
export const readNote = (value: unknown): string | null => {
  if (value === undefined) return ''
  if (typeof value !== 'string') return null
  const note = cleanText(value.trim()).replace(/\s+/g, ' ')
  return note.length <= MAX_REQUEST_NOTE ? note : null
}

export const readGroupName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const name = cleanText(value.trim())
  return name.length >= 1 && name.length <= MAX_GROUP_NAME ? name : null
}

/** Tag labels are free text within a small bound; ids are generated. */
export const readTagLabel = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const label = cleanText(value.trim()).replace(/\s+/g, ' ')
  return label.length >= 1 && label.length <= MAX_TAG_LABEL ? label : null
}

export const readTagShort = (value: unknown): string | null => {
  if (value === undefined) return ''
  if (typeof value !== 'string') return null
  const short = cleanText(value.trim())
  return short.length <= MAX_TAG_SHORT && !/[\u0000-\u001f\u007f]/.test(short)
    ? short
    : null
}

export const mapTag = (row: TagRow): GroupTag => ({
  id: row.id,
  label: row.label,
  short: row.short,
  sort: row.sort,
})

/**
 * The invite a member or request came through, carrying the copyable link when
 * the token was kept and the link is still live. A revoked or legacy invite
 * still names itself, which is enough to say which link was used.
 */
export const inviteRef = (
  row: {
    invite_id?: string | null
    invite_role?: string | null
    invite_created_at?: number | null
    invite_token?: string | null
    invite_revoked_at?: number | null
  },
  origin?: string,
): InviteRef | null => {
  if (!row.invite_id) return null
  const revoked = Boolean(row.invite_revoked_at)
  return {
    id: row.invite_id,
    role: row.invite_role === 'editor' ? 'editor' : 'viewer',
    createdAt: row.invite_created_at ?? 0,
    // Handing back a revoked token would only spread a dead link.
    ...(revoked ? { revoked: true } : {}),
    ...(origin && row.invite_token && !revoked
      ? { url: `${origin}/join/${row.invite_token}` }
      : {}),
  }
}

type MemberPlayerRow = {
  requester_sub: string
  player_id: string
  player_name: string
}

/**
 * The player each account is connected to, keyed by member sub. A connection is
 * an approved request whose email is still linked to the player — the same join
 * the represented-player page reads — so the share menu never names a player the
 * person has since been disconnected from.
 */
export async function loadMemberPlayers(
  db: Database,
  groupId: string,
): Promise<Map<string, { id: string; name: string }>> {
  const rows = await db
    .prepare(
      `SELECT DISTINCT r.requester_sub, p.id AS player_id, p.name AS player_name
       FROM group_player_requests r
       JOIN players p
         ON p.group_id = r.group_id AND p.deleted_at IS NULL
        AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
       JOIN group_player_emails e
         ON e.group_id = p.group_id AND e.player_id = p.id AND e.email = r.email
       WHERE r.group_id = ? AND r.status = 'approved'
       ORDER BY p.name ASC, p.id ASC`,
    )
    .bind(groupId)
    .all<MemberPlayerRow>()
  const players = new Map<string, { id: string; name: string }>()
  for (const row of rows.results)
    if (!players.has(row.requester_sub))
      players.set(row.requester_sub, {
        id: row.player_id,
        name: row.player_name,
      })
  return players
}

export async function loadTags(db: Database, groupId: string): Promise<GroupTag[]> {
  const rows = await db
    .prepare(
      'SELECT id, label, short, sort FROM group_tags WHERE group_id = ? ORDER BY sort ASC, id ASC',
    )
    .bind(groupId)
    .all<TagRow>()
  return rows.results.map(mapTag)
}

/**
 * The caller's role in a live group, or null when the group is deleted or they
 * are not a member. The owner's row is implicit: `groups.owner_sub`.
 */
export async function roleFor(
  db: Database,
  groupId: string,
  sub: string,
): Promise<GroupRole | null> {
  const row = await db
    .prepare(
      `SELECT g.owner_sub, m.role FROM groups g
       LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
       WHERE g.id = ? AND g.deleted_at IS NULL`,
    )
    .bind(sub, groupId)
    .first<{ owner_sub: string; role: string | null }>()
  if (!row) return null
  if (row.owner_sub === sub) return 'owner'
  return row.role === 'editor' || row.role === 'viewer' ? row.role : null
}

export async function loadGroupDetail(
  db: Database,
  groupId: string,
  sub: string,
  /** Canonical origin, so a kept token can be handed back as a link. */
  origin?: string,
  /**
   * The guard's verdict for a caller with no row of their own: an invite-link
   * guest or a visitor to a listed group reads as a viewer. Membership still
   * comes from the database for everyone else.
   */
  roleOverride?: GroupRole,
  /** A non-member reader: the member list and its emails are not theirs. */
  visitor = false,
): Promise<GroupDetail | null> {
  const row = await db
    .prepare(
      `SELECT g.id, g.owner_sub, g.owner_name, g.owner_email, g.name, g.k_factor,
              g.visibility, g.allow_create_requests, g.allow_represent_requests,
              g.rev, g.created_at, g.updated_at,
              CASE WHEN g.owner_sub = ? THEN 'owner' ELSE m.role END AS role,
              (SELECT COUNT(*) FROM players p WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS player_count,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) + 1 AS member_count,
              (SELECT CAST(ROUND(AVG(p.elo)) AS INTEGER) FROM players p WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS average_elo
       FROM groups g
       LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
       WHERE g.id = ? AND g.deleted_at IS NULL`,
    )
    .bind(sub, sub, groupId)
    .first<GroupRow>()
  if (!row) return null
  const role = roleOverride ?? (row.owner_sub === sub ? 'owner' : row.role)
  if (!isGroupRole(role)) return null
  // A visitor reads no membership row: names and account emails are
  // membership data, so the list stays empty while the count does not.
  const list: GroupMember[] = []
  if (!visitor) {
    // Account emails are personal, so only the owner's share view receives them.
    const shareEmails = role === 'owner'
    // Who each account is connected to is share-menu information too: owners and
    // editors assign players there, viewers read the roster without it.
    const connectedPlayers: Map<string, { id: string; name: string }> =
      role === 'viewer' ? new Map() : await loadMemberPlayers(db, groupId)
    const members = await db
      .prepare(
        `SELECT m.user_sub, m.role, m.display_name, m.email, m.created_at,
                i.id AS invite_id, i.role AS invite_role,
                i.created_at AS invite_created_at, i.token AS invite_token,
                i.revoked_at AS invite_revoked_at
         FROM group_members m
         LEFT JOIN group_invites i ON i.id = m.invite_id
         WHERE m.group_id = ? ORDER BY m.created_at ASC, m.user_sub ASC`,
      )
      .bind(groupId)
      .all<MemberRow>()
    list.push(
      {
        id: row.owner_sub,
        name: cleanText(row.owner_name || '') || 'Owner',
        ...(shareEmails ? { email: row.owner_email || undefined } : {}),
        role: 'owner',
        isYou: row.owner_sub === sub,
        joinedAt: row.created_at,
        ...(connectedPlayers.has(row.owner_sub)
          ? { player: connectedPlayers.get(row.owner_sub)! }
          : {}),
      },
      ...members.results.map((member): GroupMember => {
        const invite = inviteRef(member, role === 'owner' ? origin : undefined)
        const player = connectedPlayers.get(member.user_sub)
        return {
          id: member.user_sub,
          name: cleanText(member.display_name || '') || 'Member',
          ...(shareEmails ? { email: member.email || undefined } : {}),
          role: member.role === 'editor' ? 'editor' : 'viewer',
          isYou: member.user_sub === sub,
          joinedAt: member.created_at,
          // Which link brought someone in is share-menu information: the owner
          // gets the link; editors see the role and date, viewers neither.
          ...(role !== 'viewer' && invite ? { joinedVia: invite } : {}),
          ...(player ? { player } : {}),
        }
      }),
    )
  }

  return {
    id: row.id,
    name: row.name,
    role,
    kFactor: isKFactor(row.k_factor) ? row.k_factor : DEFAULT_K_FACTOR,
    rev: row.rev,
    playerCount: row.player_count ?? 0,
    memberCount: visitor ? (row.member_count ?? 1) : list.length,
    updatedAt: row.updated_at,
    ownerName: cleanText(row.owner_name || '') || 'Owner',
    tags: await loadTags(db, groupId),
    members: list,
    visibility: isGroupVisibility(row.visibility) ? row.visibility : 'private',
    allowCreateRequests: row.allow_create_requests !== 0,
    allowRepresentRequests: row.allow_represent_requests !== 0,
    visitor,
    averageElo: row.average_elo ?? null,
  }
}

export async function listGroups(
  db: Database,
  sub: string,
): Promise<GroupSummary[]> {
  const rows = await db
    .prepare(
      `SELECT g.id, g.owner_sub, g.owner_name, g.owner_email, g.name, g.k_factor, g.rev,
              g.created_at, g.updated_at,
              CASE WHEN g.owner_sub = ? THEN 'owner' ELSE m.role END AS role,
              (SELECT COUNT(*) FROM players p WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS player_count,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) + 1 AS member_count
       FROM groups g
       LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
       WHERE g.deleted_at IS NULL AND (g.owner_sub = ? OR m.user_sub IS NOT NULL)
       ORDER BY g.updated_at DESC, g.id ASC`,
    )
    .bind(sub, sub, sub)
    .all<GroupRow>()
  return rows.results.flatMap((row) => {
    const role = row.owner_sub === sub ? 'owner' : row.role
    if (!isGroupRole(role)) return []
    return [
      {
        id: row.id,
        name: row.name,
        role,
        kFactor: isKFactor(row.k_factor) ? row.k_factor : DEFAULT_K_FACTOR,
        rev: row.rev,
        playerCount: row.player_count ?? 0,
        memberCount: row.member_count ?? 1,
        updatedAt: row.updated_at,
      },
    ]
  })
}

/** One bookmark joined with its group and the caller's own seat in it. */
export type BookmarkRow = {
  group_id: string
  created_at: number
  lost_at: number | null
  noticed_at: number | null
  name: string | null
  visibility: string | null
  owner_sub: string | null
  deleted_at: number | null
  member_role: string | null
  player_count: number
  member_count: number
}

/**
 * The account's bookmarks with the access each one still carries.
 *
 * Reading is also the moment a lost or regained seat is noticed: the result
 * records `lost_at` the first time a group stops being reachable and clears it
 * (with `noticed_at`) when access returns, so the app can say what happened
 * once instead of the group quietly disappearing from the list. Both updates
 * are idempotent, so two tabs reading at the same time agree.
 *
 * A bookmark carries no permission of its own: whether the group can be opened
 * is decided here from ownership, membership and visibility, and every read of
 * the group still goes through `groupGuard`.
 */
export async function loadBookmarks(
  db: Database,
  sub: string,
): Promise<BookmarkedGroup[]> {
  const rows = await db
    .prepare(
      `SELECT b.group_id, b.created_at, b.lost_at, b.noticed_at,
              g.name, g.visibility, g.owner_sub, g.deleted_at,
              m.role AS member_role,
              (SELECT COUNT(*) FROM players p
                WHERE p.group_id = b.group_id AND p.deleted_at IS NULL) AS player_count,
              (SELECT COUNT(*) FROM group_members gm
                WHERE gm.group_id = b.group_id) + 1 AS member_count
       FROM group_bookmarks b
       LEFT JOIN groups g ON g.id = b.group_id
       LEFT JOIN group_members m
         ON m.group_id = b.group_id AND m.user_sub = b.user_sub
       WHERE b.user_sub = ?
       ORDER BY b.created_at DESC, b.group_id ASC`,
    )
    .bind(sub)
    .all<BookmarkRow>()

  const now = Date.now()
  const lost: string[] = []
  const restored: string[] = []
  const bookmarks = rows.results.map((row): BookmarkedGroup => {
    const live = row.name !== null && row.deleted_at === null
    const role =
      row.owner_sub === sub
        ? 'owner'
        : row.member_role === 'editor' || row.member_role === 'viewer'
          ? row.member_role
          : null
    const listed =
      row.visibility === 'public' || row.visibility === 'transparent'
    const accessible = Boolean(live && (role !== null || listed))
    if (accessible && row.lost_at !== null) restored.push(row.group_id)
    else if (!accessible && row.lost_at === null) lost.push(row.group_id)
    return {
      id: row.group_id,
      // A group deleted outright is still named by whoever was told about it.
      name:
        cleanText(row.name ?? '') || 'A group that is no longer available',
      role,
      visibility: isGroupVisibility(row.visibility) ? row.visibility : null,
      accessible,
      ...(accessible ? {} : { lostAt: row.lost_at ?? now }),
      ...(row.noticed_at === null ? {} : { noticedAt: row.noticed_at }),
      addedAt: row.created_at,
      playerCount: accessible ? row.player_count : 0,
      memberCount: accessible ? row.member_count : 0,
    }
  })

  if (lost.length === 0 && restored.length === 0) return bookmarks
  const statements: Statement[] = []
  if (lost.length > 0)
    statements.push(
      db
        .prepare(
          `UPDATE group_bookmarks SET lost_at = ?
           WHERE user_sub = ? AND lost_at IS NULL
             AND group_id IN (${lost.map(() => '?').join(', ')})`,
        )
        .bind(now, sub, ...lost),
    )
  if (restored.length > 0)
    statements.push(
      db
        .prepare(
          `UPDATE group_bookmarks SET lost_at = NULL, noticed_at = NULL
           WHERE user_sub = ?
             AND group_id IN (${restored.map(() => '?').join(', ')})`,
        )
        .bind(sub, ...restored),
    )
  await db.batch(statements)
  return bookmarks
}

/**
 * The membership row a self-service join or a visitor's player request writes.
 * It is always a viewer row: joining never grants editing, and an existing
 * member's role is left alone.
 */
export const viewerMemberStatement = (
  db: Database,
  groupId: string,
  user: { sub: string; name?: string; email?: string },
  at: number,
): Statement =>
  db
    .prepare(
      `INSERT INTO group_members (group_id, user_sub, role, display_name, email, invite_id, created_at, updated_at)
       VALUES (?, ?, 'viewer', ?, ?, NULL, ?, ?)
       ON CONFLICT(group_id, user_sub) DO NOTHING`,
    )
    .bind(
      groupId,
      user.sub,
      cleanText(user.name ?? ''),
      readEmail(user.email) ?? '',
      at,
      at,
    )

/** One statement that marks the group's data as changed for the live poll. */
export const bumpRev = (
  db: Database,
  groupId: string,
  at = Date.now(),
): Statement =>
  db
    .prepare('UPDATE groups SET rev = rev + 1, updated_at = ? WHERE id = ?')
    .bind(at, groupId)

export async function createGroup(
  db: Database,
  user: { sub: string; name?: string; email?: string },
  name: string,
  visibility: GroupVisibility = 'private',
): Promise<GroupSummary> {
  const now = Date.now()
  const id = crypto.randomUUID()
  await db
    .prepare(
      `INSERT INTO groups (id, owner_sub, owner_name, owner_email, name, k_factor, visibility, rev, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    )
    .bind(
      id,
      user.sub,
      cleanText(user.name ?? ''),
      readEmail(user.email) ?? '',
      name,
      DEFAULT_K_FACTOR,
      visibility,
      now,
      now,
    )
    .run()
  return {
    id,
    name,
    role: 'owner',
    kFactor: DEFAULT_K_FACTOR,
    rev: 0,
    playerCount: 0,
    memberCount: 1,
    updatedAt: now,
  }
}

export async function countOwnedGroups(
  db: Database,
  sub: string,
): Promise<number> {
  const row = await db
    .prepare(
      'SELECT COUNT(*) AS total FROM groups WHERE owner_sub = ? AND deleted_at IS NULL',
    )
    .bind(sub)
    .first<{ total: number }>()
  return row?.total ?? 0
}

const base64url = (bytes: Uint8Array): string => {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** 32 random bytes: unguessable, and only its hash is ever stored. */
export function newInviteToken(): string {
  const bytes = new Uint8Array(32)
  crypto.getRandomValues(bytes)
  return base64url(bytes)
}

export async function hashInviteToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(token),
  )
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

/**
 * Folds a pre-groups workspace into its owner's first group.
 *
 * The group id is deterministic (`g:<sub>`) so two concurrent first requests
 * cannot create two homes for the same history, and the row updates are
 * `WHERE group_id IS NULL` so re-running is harmless. Only the roles the
 * account actually used become tags, keeping their legacy ids so existing
 * player tags stay valid.
 */
export async function ensureGroupForUser(
  db: Database,
  user: { sub: string; name?: string; email?: string },
): Promise<void> {
  const legacy = await db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM players WHERE owner_sub = ? AND group_id IS NULL) AS players,
        (SELECT COUNT(*) FROM rating_events WHERE owner_sub = ? AND group_id IS NULL) AS events,
        (SELECT COUNT(*) FROM rating_results WHERE owner_sub = ? AND group_id IS NULL) AS results,
        (SELECT COUNT(*) FROM rounds WHERE owner_sub = ? AND group_id IS NULL) AS rounds,
        (SELECT COUNT(*) FROM log_squashes WHERE owner_sub = ? AND group_id IS NULL) AS squashes`,
    )
    .bind(user.sub, user.sub, user.sub, user.sub, user.sub)
    .first<{
      players: number
      events: number
      results: number
      rounds: number
      squashes: number
    }>()
  const total =
    (legacy?.players ?? 0) +
    (legacy?.events ?? 0) +
    (legacy?.results ?? 0) +
    (legacy?.rounds ?? 0) +
    (legacy?.squashes ?? 0)
  if (total === 0) return

  const groupId = `g:${user.sub}`
  const now = Date.now()
  const settings = await db
    .prepare('SELECT k_factor FROM settings WHERE owner_sub = ?')
    .bind(user.sub)
    .first<{ k_factor: number }>()
  const kFactor =
    settings && isKFactor(settings.k_factor) ? settings.k_factor : DEFAULT_K_FACTOR

  const used = new Set<string>()
  const tagged = await db
    .prepare('SELECT tags FROM players WHERE owner_sub = ? AND group_id IS NULL')
    .bind(user.sub)
    .all<{ tags: string }>()
  for (const row of tagged.results) {
    try {
      const tags: unknown = JSON.parse(row.tags)
      if (Array.isArray(tags))
        for (const tag of tags) if (typeof tag === 'string') used.add(tag)
    } catch {
      // A malformed legacy tag list is treated as no tags.
    }
  }

  const statements: Statement[] = [
    db
      .prepare(
        `INSERT INTO groups (id, owner_sub, owner_name, owner_email, name, k_factor, rev, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)
         ON CONFLICT(id) DO NOTHING`,
      )
      .bind(
        groupId,
        user.sub,
        cleanText(user.name ?? ''),
        readEmail(user.email) ?? '',
        'My roster',
        kFactor,
        now,
        now,
      ),
  ]
  let sort = 0
  for (const roleId of ROLE_IDS) {
    if (!used.has(roleId)) continue
    const role = ROLES.find((entry) => entry.id === roleId)!
    statements.push(
      db
        .prepare(
          `INSERT INTO group_tags (group_id, id, label, short, sort, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(group_id, id) DO NOTHING`,
        )
        .bind(groupId, roleId, role.label, role.short, sort, now, now),
    )
    sort += 1
  }
  for (const table of ['players', 'rating_events', 'rating_results', 'rounds'] as const) {
    statements.push(
      db
        .prepare(`UPDATE ${table} SET group_id = ? WHERE owner_sub = ? AND group_id IS NULL`)
        .bind(groupId, user.sub),
    )
  }
  statements.push(
    db
      .prepare(
        `INSERT INTO group_rating_meta (group_id, legacy_k, created_at)
         SELECT ?, legacy_k, created_at FROM rating_meta WHERE owner_sub = ?
         ON CONFLICT(group_id) DO NOTHING`,
      )
      .bind(groupId, user.sub),
    db
      .prepare(
        `INSERT INTO group_squashes (group_id, removed, squashed_at)
         SELECT ?, removed, squashed_at FROM log_squashes WHERE owner_sub = ?
         ON CONFLICT(group_id) DO NOTHING`,
      )
      .bind(groupId, user.sub),
  )
  await db.batch(statements)
}
