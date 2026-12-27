import { isSameOriginRequest } from '@freebuff/auth'
import { Hono, type Context, type Handler } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import {
  DEFAULT_K_FACTOR,
  CONSERVED_FORMULA,
  MAX_DAMAGE,
  MAX_EVENTS,
  MAX_MATCH_PLAYERS,
  MAX_MATCH_TEAMS,
  PLACEMENT_FORMULA,
  PROVISIONAL_MATCHES,
  eventFormula,
  isKFactor,
  isPlacement,
  priorMatchCounts,
  rateMatch,
  replay,
  skillFromElo,
  usesProvisionalK,
  type AdjustInput,
  type MatchEventView,
  type MatchInput,
  type MatchPlayerInput,
  type MatchRoster,
  type MatchTeamInput,
  type RatingEvent,
  type RatingEventView,
  type RatingPreview,
  type ReplayResult,
} from '../shared/elo'
import { viewsFromOutcomes } from '../shared/profile'
import { matchSitOutCounts } from '../shared/bench'
import { playerHistory } from '../shared/history'
import { normalizeTags, ROLE_IDS } from '../shared/roles'
import type {
  GroupDetail,
  GroupPlayerRequest,
  GroupRole,
  Player,
  RepresentedPlayer,
} from '../shared/types'
import { appOrigin, authMode, currentUser, isLocalPreview } from './auth'
import {
  defaultGoogleDeps,
  registerGoogleRoutes,
  type GoogleDeps,
} from './google'
import {
  ensureSchema,
  mapPlayer,
  mapRound,
  parseTags,
  REQUIRED_TABLES,
  type Database,
  type PlayerRow,
  type RoundRow,
  type Statement,
} from './db'
import {
  MAX_BOOKMARKS,
  MAX_EMAILS_PER_PLAYER,
  MAX_GROUPS,
  MAX_MEMBERS,
  MAX_REQUEST_NOTE,
  MAX_TAGS,
  bumpRev,
  countOwnedGroups,
  createGroup,
  ensureGroupForUser,
  hashInviteToken,
  inviteRef,
  isGroupRole,
  isGroupVisibility,
  loadBookmarks,
  listGroups,
  loadGroupDetail,
  loadTags,
  newInviteToken,
  readEmail,
  readGroupName,
  viewerMemberStatement,
  readNote,
  readTagLabel,
  readTagShort,
  roleFor,
  type MemberRow,
} from './groups'
import { groupWrite, revisionGuard } from './groupWrites'
import { guestCookie, readGuestToken } from './guest'
import {
  groupGuard,
  sessionGuard,
  type AppContext,
  type Authenticate,
  type GuestResolver,
} from './guard'
import {
  mintRealtimeTicket,
  publishGroupRev,
  realtimeRoom,
} from './realtime'
import {
  ROSTER_LIMIT,
  playerStatements,
  type Draft,
  readDrafts,
  readElo,
  readName,
  readSkill,
  readTags,
  readUsername,
} from './players'
import { foldProfileBaselines, loadPlayerProfile } from './profiles'
import { DEV_SECURITY_HEADERS, SECURITY_HEADERS } from '../shared/security'
import { cleanText } from '../shared/text'
import { allowRequest, clientKey, hostPlatform } from './limit'
import {
  accountsCookie,
  forgetAccount,
  issueSession,
  readAccounts,
  refreshSession,
  rememberAccount,
  sameAccounts,
} from './session'

const MAX_LABEL = 60
const MAX_REASON = 80
/** Events a squash removes from the front and keeps at the back. */
export const SQUASH_KEEP = 500
const MATCH_ERROR =
  'A match needs two to eight teams, damage for every player, a winner and at least one player from your roster.'
/** The refusal shared by every route that would append to a full log. */
const LOG_FULL_ERROR = `The log holds ${MAX_EVENTS} events. Delete one to add another.`

const readRole = (value: unknown): 'editor' | 'viewer' | null =>
  value === 'editor' || value === 'viewer' ? value : null

/** A claim on a roster player, or a proposal to add one. */
type Claim =
  | { kind: 'link'; playerId: string }
  | { kind: 'create'; name: string; username: string }

function readClaim(value: unknown): Claim | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (record.kind === 'link') {
    if (Object.keys(record).some((key) => key !== 'kind' && key !== 'playerId'))
      return null
    if (
      typeof record.playerId !== 'string' ||
      record.playerId.length < 1 ||
      record.playerId.length > 64
    )
      return null
    return { kind: 'link', playerId: record.playerId }
  }
  if (record.kind === 'create') {
    if (
      Object.keys(record).some(
        (key) => key !== 'kind' && key !== 'name' && key !== 'username',
      )
    )
      return null
    const name = readName(record.name)
    const username = readUsername(record.username)
    // A new player arrives with both details and no elo field, so nobody can
    // seed themselves a rating.
    if (!name || !username) return null
    return { kind: 'create', name, username }
  }
  return null
}

type ClaimDraft = { claim: Claim; note: string; email: string }

/**
 * The account's own email is attached automatically. Only an account without
 * one may supply an address, so a form cannot file a request for somebody
 * else's mailbox.
 */
function readClaimDraft(
  body: Record<string, unknown>,
  user: { email?: string },
): { draft: ClaimDraft | null; error: string } {
  if (
    Object.keys(body).some(
      (key) => key !== 'claim' && key !== 'note' && key !== 'email',
    )
  )
    return { draft: null, error: 'Choose a player to connect.' }
  const claim = readClaim(body.claim)
  if (!claim)
    return {
      draft: null,
      error:
        'Choose a player from the roster, or add one with a name and username.',
    }
  const note = readNote(body.note)
  if (note === null)
    return {
      draft: null,
      error: `A note is up to ${MAX_REQUEST_NOTE} characters.`,
    }
  const accountEmail =
    typeof user.email === 'string' && user.email.trim() ? user.email : null
  const supplied = typeof body.email === 'string' ? body.email.trim() : ''
  const email = accountEmail ? readEmail(accountEmail) : readEmail(body.email)
  if (!email)
    return {
      draft: null,
      error: accountEmail
        ? 'Your account email cannot be used for this request.'
        : supplied
          ? 'That does not look like an email address.'
          : 'Enter the email to connect before sending the request.',
    }
  return { draft: { claim, note, email }, error: '' }
}

function readMatchInput(value: unknown): MatchInput | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (
    Object.keys(record).some(
      (key) => key !== 'label' && key !== 'teams' && key !== 'winner',
    )
  )
    return null
  const label =
    record.label === undefined
      ? ''
      : typeof record.label === 'string' && record.label.trim().length <= MAX_LABEL
        ? cleanText(record.label.trim())
        : null
  if (label === null) return null
  if (
    !Array.isArray(record.teams) ||
    record.teams.length < 2 ||
    record.teams.length > MAX_MATCH_TEAMS
  )
    return null

  const seen = new Set<string>()
  const teams: MatchTeamInput[] = []
  let tracked = 0
  let totalDamage = 0
  for (const rawTeam of record.teams) {
    if (!rawTeam || typeof rawTeam !== 'object' || Array.isArray(rawTeam))
      return null
    const team = rawTeam as Record<string, unknown>
    if (Object.keys(team).some((key) => key !== 'players')) return null
    if (
      !Array.isArray(team.players) ||
      team.players.length < 1 ||
      team.players.length > MAX_MATCH_PLAYERS
    )
      return null
    const players: MatchPlayerInput[] = []
    for (const rawPlayer of team.players) {
      if (
        !rawPlayer ||
        typeof rawPlayer !== 'object' ||
        Array.isArray(rawPlayer)
      )
        return null
      const player = rawPlayer as Record<string, unknown>
      if (
        Object.keys(player).some(
          (key) => key !== 'id' && key !== 'name' && key !== 'damage' && key !== 'tracked',
        )
      )
        return null
      if (
        typeof player.id !== 'string' ||
        player.id.length < 1 ||
        player.id.length > 64 ||
        seen.has(player.id)
      )
        return null
      seen.add(player.id)
      const name = readName(player.name)
      if (!name) return null
      if (
        typeof player.damage !== 'number' ||
        !Number.isInteger(player.damage) ||
        player.damage < 0 ||
        player.damage > MAX_DAMAGE
      )
        return null
      if (typeof player.tracked !== 'boolean') return null
      if (player.tracked) tracked++
      totalDamage += player.damage
      players.push({
        id: player.id,
        name,
        damage: player.damage,
        tracked: player.tracked,
      })
    }
    teams.push({ players })
  }
  if (tracked === 0 || totalDamage === 0) return null
  if (
    typeof record.winner !== 'number' ||
    !Number.isInteger(record.winner) ||
    record.winner < 0 ||
    record.winner >= teams.length
  )
    return null
  return { label, teams, winner: record.winner }
}

type EventRow = {
  id: string
  position: number
  kind: string
  payload: string
  created_at: number
  updated_at: number
}

type ResultRow = {
  event_id: string
  slot: string
  player_id: string | null
  name: string
  elo_before: number
  elo_after: number
  delta: number
}

type BaseRow = PlayerRow & { base_elo: number }

async function loadEvents(db: Database, groupId: string, strict = false): Promise<RatingEvent[]> {
  const rows = await db
    .prepare(
      'SELECT id, position, kind, payload, created_at, updated_at FROM rating_events WHERE group_id = ? ORDER BY position ASC, created_at ASC, id ASC',
    )
    .bind(groupId)
    .all<EventRow>()
  const events: RatingEvent[] = []
  for (const row of rows.results) {
    let payload: unknown
    try {
      payload = JSON.parse(row.payload)
    } catch {
      continue
    }
    if (row.kind === 'match')
      events.push({
        id: row.id,
        position: row.position,
        kind: 'match',
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        payload: payload as MatchInput,
      })
    else if (row.kind === 'adjust')
      events.push({
        id: row.id,
        position: row.position,
        kind: 'adjust',
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        payload: payload as AdjustInput,
      })
  }
  if (strict && events.length !== rows.results.length)
    throw new Error('The rating log contains unreadable events.')
  return events
}

async function getKFactor(db: Database, groupId: string): Promise<number> {
  const row = await db
    .prepare('SELECT k_factor FROM groups WHERE id = ? AND deleted_at IS NULL')
    .bind(groupId)
    .first<{ k_factor: number }>()
  return row && isKFactor(row.k_factor) ? row.k_factor : DEFAULT_K_FACTOR
}

/**
 * The K that produced ratings written before versioning. Until a K change or
 * the first v2 match pins it, the group's current setting is still that K.
 */
async function getLegacyK(
  db: Database,
  groupId: string,
  currentK: number,
): Promise<number> {
  const row = await db
    .prepare('SELECT legacy_k FROM group_rating_meta WHERE group_id = ?')
    .bind(groupId)
    .first<{ legacy_k: number }>()
  return row && isKFactor(row.legacy_k) ? row.legacy_k : currentK
}

/** One additive row; it never rewrites an existing event or result. */
function pinLegacyK(
  db: Database,
  groupId: string,
  legacyK: number,
): Statement {
  return db
    .prepare(
      'INSERT INTO group_rating_meta (group_id, legacy_k, created_at) VALUES (?, ?, ?) ON CONFLICT(group_id) DO NOTHING',
    )
    .bind(groupId, legacyK, Date.now())
}

async function loadPlayers(
  db: Database,
  groupId: string,
  allowedTags: readonly string[],
  /** Viewers read the roster without the addresses connected to it. */
  includeEmails = true,
): Promise<Player[]> {
  const result = await db
    .prepare(
      'SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at FROM players WHERE group_id = ? AND deleted_at IS NULL ORDER BY created_at ASC, id ASC',
    )
    .bind(groupId)
    .all<PlayerRow>()
  const emails = includeEmails
    ? await loadEmailMap(db, groupId)
    : new Map<string, string[]>()
  return result.results.map((row) =>
    mapPlayer(row, allowedTags, emails.get(row.id) ?? []),
  )
}

type EmailRow = { player_id: string; email: string }

async function loadPlayerEmailList(
  db: Database,
  groupId: string,
  playerId: string,
): Promise<string[]> {
  const rows = await db
    .prepare(
      'SELECT email FROM group_player_emails WHERE group_id = ? AND player_id = ? ORDER BY email ASC',
    )
    .bind(groupId, playerId)
    .all<{ email: string }>()
  return rows.results.map((row) => row.email)
}

/** Every player's connected emails, in one query for the whole roster. */
async function loadEmailMap(
  db: Database,
  groupId: string,
): Promise<Map<string, string[]>> {
  const rows = await db
    .prepare(
      'SELECT player_id, email FROM group_player_emails WHERE group_id = ? ORDER BY email ASC',
    )
    .bind(groupId)
    .all<EmailRow>()
  const map = new Map<string, string[]>()
  for (const row of rows.results) {
    const emails = map.get(row.player_id)
    if (emails) emails.push(row.email)
    else map.set(row.player_id, [row.email])
  }
  return map
}

const linkEmailStatement = (
  db: Database,
  groupId: string,
  playerId: string,
  email: string,
  sub: string,
  at: number,
): Statement =>
  db
    .prepare(
      'INSERT INTO group_player_emails (group_id, player_id, email, added_by_sub, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(group_id, player_id, email) DO NOTHING',
    )
    .bind(groupId, playerId, email, sub, at)

type RequestRow = {
  id: string
  requester_sub: string
  requester_name: string
  email: string
  kind: string
  player_id: string | null
  name: string | null
  username: string | null
  note: string
  created_at: number
  player_name?: string | null
  invite_id?: string | null
  invite_role?: string | null
  invite_created_at?: number | null
  invite_token?: string | null
  invite_revoked_at?: number | null
}

const mapRequest = (
  row: RequestRow,
  sub: string,
  origin?: string,
): GroupPlayerRequest => {
  const joinedVia = inviteRef(row, origin)
  return {
    id: row.id,
    kind: row.kind === 'create' ? 'create' : 'link',
    playerId: row.player_id,
    playerName: row.player_name ?? null,
    name: row.name,
    username: row.username,
    email: row.email,
    note: row.note,
    requesterName: cleanText(row.requester_name) || 'Member',
    isYou: row.requester_sub === sub,
    createdAt: row.created_at,
    // The link rides with the request so an editor can see how someone was
    // invited; a request filed from inside the group has none.
    ...(joinedVia ? { joinedVia } : {}),
  }
}

type FiledRequest =
  // `request: null` means the claim is already satisfied: the email is linked
  // to that player, so there is nothing for an editor to review.
  | { ok: true; request: { id: string; statement: Statement } | null }
  | { ok: false; error: string; status: 400 | 404 | 409 }

/**
 * Validates one pending request and prepares its insert. The caller writes it
 * with its own batch, so joining a group and asking for a player happen
 * together.
 */
async function filePlayerRequest(
  db: Database,
  groupId: string,
  user: { sub: string; name?: string },
  draft: ClaimDraft,
  at: number,
  /** The invite the request arrived with; null when filed from inside the group. */
  inviteId: string | null = null,
): Promise<FiledRequest> {
  if (draft.claim.kind === 'link') {
    const player = await db
      .prepare(
        'SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
      )
      .bind(draft.claim.playerId, groupId)
      .first<{ id: string }>()
    if (!player)
      return {
        ok: false,
        error: 'That player is no longer on this roster.',
        status: 404,
      }
    const linked = await db
      .prepare(
        'SELECT 1 AS found FROM group_player_emails WHERE group_id = ? AND player_id = ? AND email = ?',
      )
      .bind(groupId, draft.claim.playerId, draft.email)
      .first<{ found: number }>()
    if (linked) return { ok: true, request: null }
  }
  const pending = await db
    .prepare(
      "SELECT id FROM group_player_requests WHERE group_id = ? AND requester_sub = ? AND status = 'pending'",
    )
    .bind(groupId, user.sub)
    .first<{ id: string }>()
  if (pending)
    return {
      ok: false,
      error: 'You already have a player request waiting for an editor.',
      status: 409,
    }
  const id = crypto.randomUUID()
  return {
    ok: true,
    request: {
      id,
      statement: db
        .prepare(
          `INSERT INTO group_player_requests (id, group_id, requester_sub, requester_name, email, kind, player_id, name, username, note, invite_id, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?)`,
        )
        .bind(
          id,
          groupId,
          user.sub,
          cleanText(user.name ?? ''),
          draft.email,
          draft.claim.kind,
          draft.claim.kind === 'link' ? draft.claim.playerId : null,
          draft.claim.kind === 'create' ? draft.claim.name : null,
          draft.claim.kind === 'create' ? draft.claim.username : null,
          draft.note,
          inviteId,
          at,
          at,
        ),
    },
  }
}

type AppliedRequest =
  | { ok: true; playerId: string; statements: Statement[] }
  | { ok: false; error: string; status: 400 | 409 }

/** Turns an approved request into roster changes; it never edits an existing elo. */
async function applyPlayerRequest(
  db: Database,
  groupId: string,
  row: RequestRow,
  at: number,
): Promise<AppliedRequest> {
  if (row.kind === 'link') {
    if (!row.player_id)
      return { ok: false, error: 'That request has no player.', status: 400 }
    const player = await db
      .prepare(
        'SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
      )
      .bind(row.player_id, groupId)
      .first<{ id: string }>()
    if (!player)
      return {
        ok: false,
        error:
          'That player is no longer on the roster, so the request cannot be applied.',
        status: 409,
      }
    return {
      ok: true,
      playerId: row.player_id,
      statements: [
        linkEmailStatement(
          db,
          groupId,
          row.player_id,
          row.email,
          row.requester_sub,
          at,
        ),
      ],
    }
  }
  const name = row.name
  const username = row.username
  if (!name || !username)
    return {
      ok: false,
      error: 'That request is missing a display name or username.',
      status: 400,
    }
  const existing = await db
    .prepare(
      'SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL',
    )
    .bind(groupId)
    .first<{ total: number }>()
  if ((existing?.total ?? 0) + 1 > ROSTER_LIMIT)
    return { ok: false, error: 'A roster holds up to 200 players.', status: 400 }
  const id = crypto.randomUUID()
  return {
    ok: true,
    playerId: id,
    statements: [
      db
        .prepare(
          'INSERT INTO players (id, owner_sub, group_id, name, username, skill, elo, base_elo, tags, sitting_out, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, 0, ?, 0, ?, ?)',
        )
        .bind(
          id,
          row.requester_sub,
          groupId,
          name,
          username,
          skillFromElo(0),
          '[]',
          at,
          at,
        ),
      linkEmailStatement(db, groupId, id, row.email, row.requester_sub, at),
    ],
  }
}

async function nextPosition(db: Database, groupId: string): Promise<number> {
  const row = await db
    .prepare(
      'SELECT COALESCE(MAX(position), -1) + 1 AS next FROM rating_events WHERE group_id = ?',
    )
    .bind(groupId)
    .first<{ next: number }>()
  return row?.next ?? 0
}

async function findEvent(
  db: Database,
  groupId: string,
  id: string,
): Promise<EventRow | null> {
  return db
    .prepare(
      'SELECT id, position, kind, payload, created_at, updated_at FROM rating_events WHERE id = ? AND group_id = ?',
    )
    .bind(id, groupId)
    .first<EventRow>()
}

function appendEvent(db: Database, groupId: string, actor: string, event: RatingEvent) {
  return db.prepare(
    'INSERT INTO rating_events (id, owner_sub, group_id, position, kind, payload, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
  ).bind(event.id, actor, groupId, event.position, event.kind,
    JSON.stringify(event.payload), event.createdAt, event.updatedAt)
}

const insertResultSql =
  'INSERT INTO rating_results (event_id, owner_sub, group_id, slot, player_id, name, elo_before, elo_after, delta) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'

/** The preview and commit share the same base ratings, K factors and historical formulas. */
async function replayRatings(
  db: Database,
  groupId: string,
  planned: RatingEvent[] | ((events: RatingEvent[]) => RatingEvent[]),
  changed?: PlayerRow,
) {
  const players = await db
    .prepare(
      'SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at, base_elo, deleted_at FROM players WHERE group_id = ? ORDER BY created_at ASC, id ASC',
    )
    .bind(groupId)
    .all<BaseRow>()
  // Read before staging. A conflicting write invalidates the entire plan at commit.
  if (changed) {
    const row = players.results.find((player) => player.id === changed.id)
    if (row) Object.assign(row, changed)
  }
  const events = Array.isArray(planned) ? planned : planned(await loadEvents(db, groupId, true))
  const kFactor = await getKFactor(db, groupId)
  const legacyK = await getLegacyK(db, groupId, kFactor)
  const roster: MatchRoster[] = players.results.map((player) => ({
    id: player.id,
    name: player.name,
    baseElo: player.base_elo,
  }))
  const { elos, outcomes }: ReplayResult = replay(events, roster, kFactor, legacyK)
  return { players, events, elos, outcomes }
}

async function previewRatings(c: Context<AppContext>, events: RatingEvent[], from: number) {
  const db = c.get('db')
  const groupId = c.get('groupId')
  const revision = c.get('access')!.rev
  const { players, elos } = await replayRatings(db, groupId, events)
  // Recheck after the last read. The eventual write still requires the same revision.
  const latest = await db.prepare('SELECT rev FROM groups WHERE id = ? AND deleted_at IS NULL')
    .bind(groupId).first<{ rev: number }>()
  if (latest?.rev !== revision)
    return c.json({ error: 'Group changed during preview. Refresh and review again.' }, 409)
  const changes: RatingPreview['changes'] = []
  for (const player of players.results) {
    const after = elos.get(player.id) ?? player.elo
    if (after !== player.elo)
      changes.push({ id: player.id, name: player.name, before: player.elo, after,
        archived: player.deleted_at != null })
  }
  changes.sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before))
  c.header('Cache-Control', 'no-store')
  return c.json({ revision, changes, replayed: events.filter(e => e.position >= from).length } satisfies RatingPreview)
}

/** Write bookkeeping from the earliest position whose outcome can have changed. */
async function recompute(
  db: Database,
  groupId: string,
  from: number,
  statements: Statement[],
  planned: RatingEvent[] | ((events: RatingEvent[]) => RatingEvent[]),
  changed?: PlayerRow,
): Promise<Player[]> {
  const { players, events, elos, outcomes } = await replayRatings(db, groupId, planned, changed)
  // `owner_sub` stays the group's creator for older readers and the existing
  // test queries; every route scopes by `group_id`.
  const owner = await db
    .prepare('SELECT owner_sub FROM groups WHERE id = ?')
    .bind(groupId)
    .first<{ owner_sub: string }>()
  const ownerSub = owner?.owner_sub ?? groupId

  for (const player of players.results) {
    const elo = elos.get(player.id) ?? player.elo
    const skill = skillFromElo(elo)
    if (elo !== player.elo || skill !== player.skill)
      statements.push(
        db
          .prepare('UPDATE players SET elo = ?, skill = ? WHERE id = ? AND group_id = ?')
          .bind(elo, skill, player.id, groupId),
      )
  }

  statements.push(
    db
      .prepare(
        'DELETE FROM rating_results WHERE group_id = ? AND event_id IN (SELECT id FROM rating_events WHERE group_id = ? AND position >= ?)',
      )
      .bind(groupId, groupId, from),
  )

  const names = new Map(players.results.map((player) => [player.id, player.name]))
  for (const event of events) {
    if (event.position < from) continue
    const outcome = outcomes.get(event.id)
    if (!outcome) continue
    if (outcome.kind === 'match') {
      outcome.result.teams.forEach((team, teamIndex) => {
        team.players.forEach((player, slot) => {
          statements.push(
            db
              .prepare(insertResultSql)
              .bind(
                event.id,
                ownerSub,
                groupId,
                `${teamIndex}:${slot}`,
                player.id,
                player.name,
                player.eloBefore,
                player.eloAfter,
                player.delta,
              ),
          )
        })
      })
      continue
    }
    const { playerId, eloBefore, eloAfter } = outcome.result
    statements.push(
      db
        .prepare(insertResultSql)
        .bind(
          event.id,
          ownerSub,
          groupId,
          '0',
          playerId,
          names.get(playerId) ?? '',
          eloBefore,
          eloAfter,
          eloAfter - eloBefore,
        ),
    )
  }

  const tags = await loadTags(db, groupId)
  const allowed = tags.map((tag) => tag.id)
  const emails = await loadEmailMap(db, groupId)
  return players.results
    .filter((player) => !player.deleted_at)
    .map((player) =>
      mapPlayer(
        {
          ...player,
          elo: elos.get(player.id) ?? player.elo,
          skill: skillFromElo(elos.get(player.id) ?? player.elo),
        },
        allowed,
        emails.get(player.id) ?? [],
      ),
    )
}

async function countEvents(db: Database, groupId: string): Promise<number> {
  const row = await db
    .prepare('SELECT COUNT(*) AS total FROM rating_events WHERE group_id = ?')
    .bind(groupId)
    .first<{ total: number }>()
  return row?.total ?? 0
}

/**
 * Folds the oldest events into each player's replay anchor, then deletes them.
 * `base_elo` becomes the elo at the cut, so the kept log replays forward to
 * exactly the ratings it produced before: no `elo` moves and every kept
 * `rating_results` row stays valid. Only the history is lost.
 */
export async function compactLog(
  db: Database,
  groupId: string,
  keep = SQUASH_KEEP,
  pending?: Statement[],
): Promise<{ removed: number; kept: number }> {
  const start = pending ? null : await db.prepare('SELECT rev FROM groups WHERE id = ?')
    .bind(groupId).first<{ rev: number }>()
  const events = await loadEvents(db, groupId, true)
  if (events.length <= keep) return { removed: 0, kept: events.length }

  // A pre-flat-K event reads its K from a player's match count inside the
  // window a replay starts from, and a cut resets that count. One whose players
  // are all past their provisional window replays exactly as it did; any other
  // must fall outside the window, so the cut moves just past the newest of them
  // and no further. Each move deletes more, which can only shrink a later
  // event's count, so the scan repeats until nothing in the window is unsafe.
  let cut = events.length - keep
  for (;;) {
    const priors = priorMatchCounts(events.slice(cut))
    let unsafe = -1
    for (let index = events.length - 1; index >= cut; index -= 1) {
      const event = events[index]!
      if (event.kind !== 'match') continue
      if (!usesProvisionalK(eventFormula(event.payload))) continue
      const before = priors.get(event.id)
      if (!before) continue
      let provisional = false
      for (const count of before.values())
        if (count < PROVISIONAL_MATCHES) provisional = true
      if (!provisional) continue
      unsafe = index
      break
    }
    if (unsafe < 0) break
    cut = unsafe + 1
  }
  // A window too short to replay anything is worse than an unsquashed log: the
  // caller reports the cap and the write is refused instead of applied.
  if (events.length - cut < Math.min(keep, PROVISIONAL_MATCHES))
    return { removed: 0, kept: events.length }

  const players = await db
    .prepare(
      'SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at, base_elo, deleted_at FROM players WHERE group_id = ? ORDER BY created_at ASC, id ASC',
    )
    .bind(groupId)
    .all<BaseRow>()
  const kFactor = await getKFactor(db, groupId)
  const legacyK = await getLegacyK(db, groupId, kFactor)
  const roster: MatchRoster[] = players.results.map((player) => ({
    id: player.id,
    name: player.name,
    baseElo: player.base_elo,
  }))
  // The cut is summarised into each player's profile baseline before the events
  // themselves go, so totals and rivalries outlive the log.
  const prefix = events.slice(0, cut)
  const { elos, outcomes } = replay(prefix, roster, kFactor, legacyK)

  const oldest = `(SELECT id FROM rating_events WHERE group_id = ? ORDER BY position ASC, created_at ASC, id ASC LIMIT ${cut})`
  const statements: Statement[] = []
  for (const player of players.results) {
    const anchor = elos.get(player.id) ?? player.base_elo
    if (anchor === player.base_elo) continue
    statements.push(
      db
        .prepare('UPDATE players SET base_elo = ? WHERE id = ? AND group_id = ?')
        .bind(anchor, player.id, groupId),
    )
  }
  statements.push(
    ...(await foldProfileBaselines(
      db,
      groupId,
      viewsFromOutcomes(prefix, outcomes),
      Date.now(),
    )),
    db
      .prepare(`DELETE FROM rating_results WHERE group_id = ? AND event_id IN ${oldest}`)
      .bind(groupId, groupId),
    db.prepare(`DELETE FROM rating_events WHERE id IN ${oldest}`).bind(groupId),
    db
      .prepare(
        'INSERT INTO group_squashes (group_id, removed, squashed_at) VALUES (?, ?, ?) ON CONFLICT(group_id) DO UPDATE SET removed = group_squashes.removed + excluded.removed, squashed_at = excluded.squashed_at',
      )
      .bind(groupId, cut, Date.now()),
  )
  if (pending) pending.push(...statements)
  else {
    if (!start) throw new Error('Group unavailable.')
    await db.batch([revisionGuard(db, groupId, start.rev), ...statements, bumpRev(db, groupId)])
  }
  return { removed: cut, kept: events.length - cut }
}

/**
 * Makes room for one more event, compacting a full log. `false` means the log is
 * at the cap and nothing could safely be cut.
 */
async function makeRoom(db: Database, groupId: string, pending: Statement[]): Promise<boolean> {
  if ((await countEvents(db, groupId)) < MAX_EVENTS) return true
  const { removed } = await compactLog(db, groupId, SQUASH_KEEP, pending)
  return removed > 0
}

async function matchViews(
  db: Database,
  groupId: string,
  page?: { log: RatingEvent[]; visible: RatingEvent[]; kFactor: number },
): Promise<RatingEventView[]> {
  // Profiles and sparklines need the stored outcomes across the whole log.
  // Only the match list displays the computed breakdown, on one page at a time.
  const events = page?.visible ?? await loadEvents(db, groupId)
  if (!events.length) return []
  const rows = await db
    .prepare(
      `SELECT event_id, slot, player_id, name, elo_before, elo_after, delta
       FROM rating_results WHERE group_id = ? AND event_id IN (
         SELECT id FROM rating_events WHERE group_id = ? AND position BETWEEN ? AND ?
       )`,
    )
    .bind(groupId, groupId, events[0]!.position, events[events.length - 1]!.position)
    .all<ResultRow>()
  const results = new Map(
    rows.results.map((row) => [`${row.event_id}|${row.slot}`, row]),
  )

  const legacyK = page && events.some((event) => event.kind === 'match' &&
    (eventFormula(event.payload) === 1 || !isKFactor(event.payload.k)))
    ? await getLegacyK(db, groupId, page.kFactor)
    : DEFAULT_K_FACTOR
  // Provisional K depends on appearances before the page as well. Count
  // those only when the visible events actually contain a v2 or v3 match.
  const priors = page && events.some((event) => event.kind === 'match' &&
    usesProvisionalK(eventFormula(event.payload)))
    ? priorMatchCounts(page.log)
    : undefined

  const breakdown = (event: Extract<RatingEvent, { kind: 'match' }>) => {
    const ratings = new Map<string, number>()
    event.payload.teams.forEach((team, teamIndex) =>
      team.players.forEach((player, slot) => {
        if (!player.tracked) return
        const row = results.get(`${event.id}|${teamIndex}:${slot}`)
        if (row) ratings.set(player.id, row.elo_before)
      }),
    )
    const formula = eventFormula(event.payload)
    const eventK =
      formula !== 1 && isKFactor(event.payload.k) ? event.payload.k : legacyK
    return rateMatch(event.payload, ratings, eventK, {
      formula,
      priorMatches: priors?.get(event.id),
    }).result
  }

  return events.map((event): RatingEventView => {
    if (event.kind === 'adjust') {
      const row = results.get(`${event.id}|0`)
      return {
        id: event.id,
        kind: 'adjust',
        position: event.position,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        playerId: event.payload.playerId,
        name: row?.name ?? '',
        reason: cleanText(event.payload.reason),
        eloBefore: row?.elo_before ?? event.payload.elo,
        eloAfter: row?.elo_after ?? event.payload.elo,
        delta: row?.delta ?? 0,
      }
    }
    const rated = page ? breakdown(event) : undefined
    const teams = event.payload.teams.map((team, teamIndex) => ({
      players: team.players.map((player, slot) => {
        const row = results.get(`${event.id}|${teamIndex}:${slot}`)
        return {
          id: player.tracked ? player.id : null,
          name: row?.name ?? player.name,
          damage: player.damage,
          tracked: player.tracked,
          elo: row?.elo_before ?? 0,
          eloBefore: row?.elo_before ?? 0,
          eloAfter: row?.elo_after ?? 0,
          delta: row?.delta ?? 0,
          breakdown: rated?.teams[teamIndex]?.players[slot]?.breakdown,
        }
      }),
    }))
    return {
      id: event.id,
      kind: 'match',
      position: event.position,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      label: event.payload.label,
      winner: event.payload.winner,
      ...(eventFormula(event.payload) === PLACEMENT_FORMULA ? {
        placement: true,
        places: isPlacement(event.payload.places, teams.length) ? event.payload.places : undefined,
      } : {}),
      teams,
    } satisfies MatchEventView
  })
}

/**
 * New matches may only name players on the group's roster. An edit passes
 * `includeArchived`, because a lineup logged before a removal must stay
 * editable and the archived row still has a real rating in the replay.
 */
async function trackedIdsExist(
  db: Database,
  groupId: string,
  ids: string[],
  includeArchived = false,
): Promise<boolean> {
  if (ids.length === 0) return true
  const rows = await db
    .prepare(
      `SELECT id FROM players WHERE group_id = ?${includeArchived ? '' : ' AND deleted_at IS NULL'} AND id IN (${ids.map(() => '?').join(', ')})`,
    )
    .bind(groupId, ...ids)
    .all<{ id: string }>()
  return rows.results.length === new Set(ids).size
}

/**
 * Tests inject identities and the Google token exchange; production uses the
 * real SDK session and the real Google endpoints.
 */
export function createApp(
  authenticate: Authenticate = currentUser,
  google: GoogleDeps = defaultGoogleDeps,
) {
  const app = new Hono<AppContext>()

  app.use('*', async (c, next) => {
    const headers = isLocalPreview(c.req.raw, c.env)
      ? DEV_SECURITY_HEADERS
      : SECURITY_HEADERS
    for (const [name, value] of Object.entries(headers)) c.header(name, value)
    await next()
  })

  app.use('/api/*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store')
    await next()
  })
  app.use(
    '/api/*',
    bodyLimit({
      maxSize: 64 * 1024,
      onError: (c) => c.json({ error: 'Request is too large.' }, 413),
    }),
  )

  app.use('/api/health', async (c, next) => {
    if (!allowRequest(`health:${clientKey(c.req.raw, hostPlatform(c.env))}`, 120, 60_000)) {
      c.header('Retry-After', '60')
      return c.json({ error: 'Too many requests. Please try again shortly.' }, 429)
    }
    await next()
  })

  // Reachability probe: one real round trip, no authentication, no rows written.
  app.get('/api/health', async (c) => {
    c.header('Cache-Control', 'private, no-store')
    const db = c.env.DB
    if (!db) return c.json({ ok: true, database: 'unconfigured' })
    try {
      await db.prepare('SELECT 1 AS ok').first<{ ok: number }>()
      const tables = await db
        .prepare(
          `SELECT name FROM sqlite_master WHERE type = 'table' AND name IN (${REQUIRED_TABLES.map(
            (table) => `'${table}'`,
          ).join(', ')})`,
        )
        .all<{ name: string }>()
      return c.json({
        ok: true,
        database: 'ok',
        schema: tables.results.length === REQUIRED_TABLES.length ? 'ready' : 'missing',
      })
    } catch (error) {
      console.error(
        'Teammaker: database health check failed',
        error instanceof Error ? error.message : error,
      )
      return c.json({ ok: false, database: 'unreachable' }, 503)
    }
  })

  // The gallery is the one anonymous read: names, counts and tags of groups
  // their owner chose to list. No member, player or email leaves it.
  app.use('/api/gallery', async (c, next) => {
    if (
      !allowRequest(
        `gallery:${clientKey(c.req.raw, hostPlatform(c.env))}`,
        60,
        60_000,
      )
    ) {
      c.header('Retry-After', '60')
      return c.json({ error: 'Too many requests. Please try again shortly.' }, 429)
    }
    await next()
  })

  app.get('/api/gallery', async (c) => {
    const db = c.env.DB
    if (!db) return c.json({ error: 'The gallery is still being set up.' }, 503)
    await ensureSchema(db)
    const raw = (c.req.query('q') ?? '').trim()
    const query = cleanText(raw).replace(/\s+/g, ' ').slice(0, 40)
    const offsetRaw = Number(c.req.query('offset') ?? 0)
    const offset =
      Number.isInteger(offsetRaw) && offsetRaw >= 0
        ? Math.min(offsetRaw, 500)
        : 0
    const pattern = `%${query.replace(/[\\%_]/g, (char) => `\\${char}`)}%`
    const rows = await db
      .prepare(
        `SELECT g.id, g.name, g.visibility, g.owner_name, g.updated_at,
                (SELECT COUNT(*) FROM players p
                  WHERE p.group_id = g.id AND p.deleted_at IS NULL) AS player_count,
                (SELECT COUNT(*) FROM group_members m
                  WHERE m.group_id = g.id) + 1 AS member_count
         FROM groups g
         WHERE g.deleted_at IS NULL AND g.visibility IN ('public', 'transparent')
           AND (? = '' OR g.name LIKE ? ESCAPE '\\'
                OR g.owner_name LIKE ? ESCAPE '\\'
                OR EXISTS (SELECT 1 FROM players p
                            WHERE p.group_id = g.id AND p.deleted_at IS NULL
                              AND p.name LIKE ? ESCAPE '\\')
                OR EXISTS (SELECT 1 FROM group_tags t
                            WHERE t.group_id = g.id AND t.label LIKE ? ESCAPE '\\'))
         ORDER BY g.updated_at DESC, g.id ASC
         LIMIT 24 OFFSET ?`,
      )
      .bind(query, pattern, pattern, pattern, pattern, offset)
      .all<{
        id: string
        name: string
        visibility: string
        owner_name: string
        updated_at: number
        player_count: number
        member_count: number
      }>()

    const ids = rows.results.map((row) => row.id)
    const labels = new Map<string, string[]>()
    if (ids.length > 0) {
      const tags = await db
        .prepare(
          `SELECT group_id, label FROM group_tags
           WHERE group_id IN (${ids.map(() => '?').join(', ')})
           ORDER BY sort ASC, id ASC`,
        )
        .bind(...ids)
        .all<{ group_id: string; label: string }>()
      for (const tag of tags.results) {
        const list = labels.get(tag.group_id) ?? []
        list.push(tag.label)
        labels.set(tag.group_id, list)
      }
    }

    return c.json({
      groups: rows.results.map((row) => ({
        id: row.id,
        name: row.name,
        ownerName: cleanText(row.owner_name || '') || 'Owner',
        visibility: row.visibility === 'public' ? 'public' : 'transparent',
        playerCount: row.player_count,
        memberCount: row.member_count,
        tags: labels.get(row.id) ?? [],
        updatedAt: row.updated_at,
      })),
      nextOffset: rows.results.length === 24 ? offset + 24 : null,
    })
  })

  app.get('/api/session', async (c) => {
    const user = await authenticate(c.req.raw, c.env)
    // A signed-out visitor holding an invite keeps a read-only seat at that
    // group; the app names it so the roster can open without an account.
    let guest: { groupId: string; name: string } | null = null
    const token = user ? null : readGuestToken(c.req.raw)
    if (token && c.env.DB) {
      await ensureSchema(c.env.DB)
      const invite = await loadInvite(c.env.DB, token)
      if (invite) guest = { groupId: invite.groupId, name: invite.name }
    }
    // Opening the app is where a day-old session is refreshed, so an active
    // visitor's 30-day cookie never lapses underneath them.
    const origin = appOrigin(c.req.raw, c.env) ?? ''
    const refreshed = await refreshSession(
      c.req.raw,
      c.env,
      origin.startsWith('https:'),
    )
    if (refreshed) c.header('Set-Cookie', refreshed)
    // The device remembers who has signed in here, so the account menu can
    // switch back without another trip through the provider. The cookie is
    // sealed, capped and rewritten only when the list actually changed.
    const remembered = await readAccounts(c.req.raw, c.env)
    const accounts = user ? rememberAccount(remembered, user) : remembered
    const secret = c.env.SESSION_SECRET
    if (secret && user && !sameAccounts(accounts, remembered))
      c.header(
        'Set-Cookie',
        await accountsCookie(accounts, secret, origin.startsWith('https:')),
        { append: true },
      )
    return c.json({
      user,
      mode: authMode(c.req.raw, c.env),
      database: Boolean(c.env.DB),
      realtime: Boolean(c.env.REALTIME),
      guest,
      accounts,
    })
  })

  /**
   * Remembered accounts are a sealed-cookie credential, so every route here is
   * same-origin and throttled, and only a sub already in the cookie is ever
   * accepted. Switching issues a new session for that identity; it never reads
   * or trusts a value supplied by the browser beyond the sub to look up.
   */
  app.use('/api/accounts/*', async (c, next) => {
    const origin = appOrigin(c.req.raw, c.env)
    if (!origin || !isSameOriginRequest(c.req.raw, origin))
      return c.json({ error: 'Cross-origin request refused.' }, 403)
    if (
      !allowRequest(
        `account:${clientKey(c.req.raw, hostPlatform(c.env))}`,
        30,
        60_000,
      )
    ) {
      c.header('Retry-After', '60')
      return c.json({ error: 'Too many requests. Please try again shortly.' }, 429)
    }
    await next()
  })

  app.post('/api/accounts/switch', async (c) => {
    const origin = appOrigin(c.req.raw, c.env)
    const secret = c.env.SESSION_SECRET
    if (!origin || !secret)
      return c.json({ error: 'Account switching is not available here.' }, 503)
    const form = await c.req.parseBody().catch(() => null)
    const sub = form && typeof form.sub === 'string' ? form.sub : ''
    const accounts = await readAccounts(c.req.raw, c.env)
    const account = accounts.find((entry) => entry.sub === sub)
    // A generic refusal: never confirm whether some other account exists.
    if (!account)
      return c.json({ error: 'That account is no longer remembered.' }, 400)
    const secure = origin.startsWith('https:')
    const next = rememberAccount(accounts, account)
    c.header('Set-Cookie', await issueSession(secret, account, secure), {
      append: true,
    })
    if (!sameAccounts(next, accounts))
      c.header('Set-Cookie', await accountsCookie(next, secret, secure), {
        append: true,
      })
    return c.redirect(new URL('/', origin).toString(), 303)
  })

  app.post('/api/accounts/forget', async (c) => {
    const origin = appOrigin(c.req.raw, c.env)
    const secret = c.env.SESSION_SECRET
    if (!origin || !secret)
      return c.json({ error: 'Account switching is not available here.' }, 503)
    const form = await c.req.parseBody().catch(() => null)
    const sub = form && typeof form.sub === 'string' ? form.sub : ''
    const accounts = await readAccounts(c.req.raw, c.env)
    const next = forgetAccount(accounts, sub)
    if (!sameAccounts(next, accounts))
      c.header(
        'Set-Cookie',
        await accountsCookie(next, secret, origin.startsWith('https:')),
        { append: true },
      )
    return c.redirect(new URL('/', origin).toString(), 303)
  })

  registerGoogleRoutes(app, google)

  /** The invite a guest presents, checked against the group being read. */
  const resolveGuest: GuestResolver = async (request, db, groupId) => {
    const token = readGuestToken(request)
    if (!token) return null
    const invite = await loadInvite(db, token)
    // A link is scoped to its group: holding one never opens another group,
    // and an editor link still only buys a viewer seat.
    return invite && invite.groupId === groupId
      ? { sub: `guest:${invite.id}`, role: 'viewer' }
      : null
  }

  const guard = groupGuard(authenticate, resolveGuest)

  // A token holder may see which group and role a link is for before signing
  // in: the 32-byte token is the credential. Accepting still needs an account.
  app.use('/api/invites/:token', async (c, next) => {
    if (!allowRequest(`invite:${clientKey(c.req.raw, hostPlatform(c.env))}`, 120, 60_000)) {
      c.header('Retry-After', '60')
      return c.json({ error: 'Too many requests. Please try again shortly.' }, 429)
    }
    await next()
  })

  app.get('/api/invites/:token', async (c) => {
    if (!c.env.DB)
      return c.json(
        { error: 'This app is still being set up. Please try again later.' },
        503,
      )
    await ensureSchema(c.env.DB)
    const invite = await loadInvite(c.env.DB, c.req.param('token'))
    if (!invite)
      return c.json({ error: 'That invite link is no longer valid.' }, 404)
    // The token is the credential, so the visitor may see enough of the roster
    // to say "that's me" before joining. Emails stay out of this preview.
    const roster = await c.env.DB.prepare(
      'SELECT id, name, username, elo FROM players WHERE group_id = ? AND deleted_at IS NULL ORDER BY created_at ASC, id ASC',
    )
      .bind(invite.groupId)
      .all<{ id: string; name: string; username: string | null; elo: number }>()
    return c.json({
      invite: {
        ...invite,
        players: roster.results.map((row) => ({
          id: row.id,
          name: row.name,
          username: row.username ?? '',
          elo: row.elo,
        })),
      },
    })
  })

  /**
   * Continue as a guest: the link holder takes a read-only seat at the group
   * without an account. Nothing is written — no membership, no request — so
   * signing in later starts from a clean slate and a revoked link revokes the
   * seat with it.
   */
  app.post('/api/invites/:token/guest', async (c) => {
    if (!c.env.DB)
      return c.json(
        { error: 'This app is still being set up. Please try again later.' },
        503,
      )
    await ensureSchema(c.env.DB)
    const invite = await loadInvite(c.env.DB, c.req.param('token'))
    if (!invite)
      return c.json({ error: 'That invite link is no longer valid.' }, 404)
    c.header(
      'Set-Cookie',
      guestCookie(
        c.req.param('token'),
        new URL(c.req.url).protocol === 'https:',
      ),
    )
    c.header('Cache-Control', 'no-store')
    return c.json({ guest: { groupId: invite.groupId, name: invite.name } })
  })

  // The group list and accepting an invite are account-level routes; everything
  // inside a group goes through `guard`, which decides read/editor/owner.
  app.use('/api/groups', sessionGuard(authenticate))
  app.use('/api/invites/:token/accept', sessionGuard(authenticate))
  app.use('/api/groups/:groupId', guard)
  app.use('/api/groups/:groupId/*', guard)
  // Cap reads that rebuild the rating window, including editor previews.
  app.use('/api/groups/:groupId/*', async (c, next) => {
    const path = c.req.path
    const replay =
      (c.req.method === 'POST' && path.endsWith('/preview')) ||
      (c.req.method === 'GET' &&
        (path.endsWith('/matches') || path.endsWith('/profile') || path.endsWith('/history')))
    if (replay && !allowRequest(`read:${c.get('user').sub}`, 120, 60_000)) {
      c.header('Retry-After', '60')
      return c.json({ error: 'Too many requests. Please try again shortly.' }, 429)
    }
    await next()
  })

  // A successful write is announced to the group's room, so other tabs refresh
  // at once. Best effort: the revision poll is the guarantee, and publishing
  // never delays or fails the write itself.
  app.use('/api/groups/:groupId/*', async (c, next) => {
    await next()
    if (!c.env.REALTIME || c.res.headers.has('Idempotency-Replayed')) return
    if (['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) return
    if (c.res.status < 200 || c.res.status >= 300) return
    const groupId = c.get('groupId')
    if (!groupId || c.req.path.endsWith('/realtime-ticket') ||
        (c.req.method === 'POST' && c.req.path.endsWith('/preview'))) return
    const work = (async () => {
      const row = await c
        .get('db')
        .prepare('SELECT rev FROM groups WHERE id = ?')
        .bind(groupId)
        .first<{ rev: number }>()
      if (!row) return
      await publishGroupRev(c.env, await realtimeRoom(groupId), row.rev)
    })().catch(() => {})
    try {
      c.executionCtx.waitUntil(work)
    } catch {
      // A host without an execution context (tests, Node) still publishes; the
      // response never waits for it.
      void work
    }
  })

  /**
   * The account's represented players: an approved claim still connected to a
   * live player, in a public or transparent group. Private groups never appear,
   * and disconnecting the claim's email removes the row.
   */
  app.get('/api/me/profile', sessionGuard(authenticate), async (c) => {
    const user = c.get('user')
    if (!allowRequest(`me:${user.sub}`, 120, 60_000)) {
      c.header('Retry-After', '60')
      return c.json({ error: 'Too many requests. Please try again shortly.' }, 429)
    }
    const db = c.get('db')
    const rows = await db
      .prepare(
        `SELECT DISTINCT g.id AS group_id, g.name AS group_name, g.visibility,
                p.id AS player_id, p.name, p.username, p.elo, p.tags
         FROM group_player_requests r
         JOIN groups g
           ON g.id = r.group_id AND g.deleted_at IS NULL
          AND g.visibility IN ('public', 'transparent')
         JOIN players p
           ON p.group_id = r.group_id AND p.deleted_at IS NULL
          AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
         JOIN group_player_emails e
           ON e.group_id = p.group_id AND e.player_id = p.id AND e.email = r.email
         WHERE r.requester_sub = ? AND r.status = 'approved'
         ORDER BY g.updated_at DESC, g.name ASC, p.name ASC
         LIMIT 200`,
      )
      .bind(user.sub)
      .all<{
        group_id: string
        group_name: string
        visibility: string
        player_id: string
        name: string
        username: string | null
        elo: number
        tags: string | null
      }>()

    const labels = new Map<string, Map<string, string>>()
    const players: RepresentedPlayer[] = []
    for (const row of rows.results) {
      let byId = labels.get(row.group_id)
      if (!byId) {
        byId = new Map(
          (await loadTags(db, row.group_id)).map((tag) => [tag.id, tag.label]),
        )
        labels.set(row.group_id, byId)
      }
      players.push({
        group: {
          id: row.group_id,
          name: row.group_name,
          visibility:
            row.visibility === 'transparent' ? 'transparent' : 'public',
        },
        player: {
          id: row.player_id,
          name: row.name,
          username: row.username ?? '',
          elo: row.elo,
          // The group's own tag ids decide what is valid here; a tag deleted
          // since the player was tagged simply is not shown.
          tags: parseTags(row.tags, [...byId.keys()]).flatMap(
            (id) => byId.get(id) ?? [],
          ),
        },
      })
    }
    return c.json({ players })
  })

  // ---- bookmarks ---------------------------------------------------------

  /**
   * A bookmark is an account-level shortcut, so these routes sit outside the
   * group guard: a removed member, a group turned private or an archived group
   * must still be able to read and clear the bookmark that points at it.
   */
  app.use('/api/bookmarks', sessionGuard(authenticate))
  app.use('/api/bookmarks/*', sessionGuard(authenticate))

  app.get('/api/bookmarks', async (c) =>
    c.json({ bookmarks: await loadBookmarks(c.get('db'), c.get('user').sub) }),
  )

  /** The lost-access notice was seen: it is not shown again. */
  app.post('/api/bookmarks/acknowledge', async (c) => {
    await c
      .get('db')
      .prepare(
        `UPDATE group_bookmarks SET noticed_at = ?
         WHERE user_sub = ? AND lost_at IS NOT NULL AND noticed_at IS NULL`,
      )
      .bind(Date.now(), c.get('user').sub)
      .run()
    return c.json({ ok: true })
  })

  app.put('/api/bookmarks/:groupId', async (c) => {
    const db = c.get('db')
    const user = c.get('user')
    const groupId = c.req.param('groupId')
    // Bookmarking names a group by id, so the answer must not confirm a private
    // group the caller cannot read. Owner, member and every listed group pass.
    const row = await db
      .prepare(
        `SELECT g.visibility, g.deleted_at, g.owner_sub,
                m.user_sub AS member_sub
         FROM groups g
         LEFT JOIN group_members m
           ON m.group_id = g.id AND m.user_sub = ?
         WHERE g.id = ?`,
      )
      .bind(user.sub, groupId)
      .first<{
        visibility: string
        deleted_at: number | null
        owner_sub: string
        member_sub: string | null
      }>()
    const live = Boolean(row && row.deleted_at === null)
    const listed =
      row !== null &&
      (row.visibility === 'public' || row.visibility === 'transparent')
    const member = Boolean(
      row && (row.owner_sub === user.sub || row.member_sub),
    )
    if (!live || (!member && !listed))
      return c.json({ error: 'Group not found.' }, 404)
    // Bookmarking twice is a no-op, so a double click cannot spend the quota.
    const existing = await db
      .prepare(
        'SELECT group_id FROM group_bookmarks WHERE user_sub = ? AND group_id = ?',
      )
      .bind(user.sub, groupId)
      .first()
    if (existing) return c.json({ bookmarked: true })
    const total = await db
      .prepare(
        'SELECT COUNT(*) AS total FROM group_bookmarks WHERE user_sub = ?',
      )
      .bind(user.sub)
      .first<{ total: number }>()
    if ((total?.total ?? 0) >= MAX_BOOKMARKS)
      return c.json(
        { error: `You can bookmark up to ${MAX_BOOKMARKS} groups.` },
        400,
      )
    await db
      .prepare(
        `INSERT INTO group_bookmarks (user_sub, group_id, created_at)
         VALUES (?, ?, ?)
         ON CONFLICT(user_sub, group_id) DO NOTHING`,
      )
      .bind(user.sub, groupId, Date.now())
      .run()
    return c.json({ bookmarked: true }, 201)
  })

  app.delete('/api/bookmarks/:groupId', async (c) => {
    // Always allowed: once access is gone this is the only way to clear the row.
    await c
      .get('db')
      .prepare(
        'DELETE FROM group_bookmarks WHERE user_sub = ? AND group_id = ?',
      )
      .bind(c.get('user').sub, c.req.param('groupId'))
      .run()
    return c.json({ bookmarked: false })
  })

  app.get('/api/groups', async (c) => {
    const db = c.get('db')
    const user = c.get('user')
    await ensureGroupForUser(db, {
      sub: user.sub,
      name: user.name,
      email: user.email,
    })
    if (user.name)
      await db
        .prepare(
          'UPDATE group_members SET display_name = ?, updated_at = ? WHERE user_sub = ? AND display_name <> ?',
        )
        .bind(cleanText(user.name ?? ''), Date.now(), user.sub, cleanText(user.name ?? ''))
        .run()
    // The share list shows account emails, so a member's own email is kept
    // current the same way their display name is: only they can refresh it.
    const email = readEmail(user.email)
    if (email)
      await db.batch([
        db
          .prepare(
            'UPDATE group_members SET email = ?, updated_at = ? WHERE user_sub = ? AND email <> ?',
          )
          .bind(email, Date.now(), user.sub, email),
        db
          .prepare(
            'UPDATE groups SET owner_email = ? WHERE owner_sub = ? AND owner_email <> ?',
          )
          .bind(email, user.sub, email),
      ])
    return c.json({ groups: await listGroups(db, user.sub) })
  })

  app.post('/api/groups', async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    const record =
      body && typeof body === 'object' && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : null
    const name = record ? readGroupName(record.name) : null
    // A new group defaults to private, so nothing becomes discoverable by
    // accident; the new-group dialog can ask for another level.
    const visibility =
      record?.visibility === undefined
        ? 'private'
        : isGroupVisibility(record.visibility)
          ? record.visibility
          : null
    if (!name) return c.json({ error: 'Group names are 1 to 40 characters.' }, 400)
    if (!visibility)
      return c.json({ error: 'Choose who can see this group.' }, 400)
    const db = c.get('db')
    const user = c.get('user')
    if ((await countOwnedGroups(db, user.sub)) >= MAX_GROUPS)
      return c.json({ error: `You can own up to ${MAX_GROUPS} groups.` }, 400)
    return c.json(
      {
        group: await createGroup(
          db,
          { sub: user.sub, name: user.name, email: user.email },
          name,
          visibility,
        ),
      },
      201,
    )
  })

  app.get('/api/groups/:groupId', async (c) => {
    // A guest holds a link, never a membership: like a visitor they read the
    // roster but not the people in it.
    const visitor = c.get('visitor') || c.get('guest')
    const detail = await loadGroupDetail(
      c.get('db'),
      c.get('groupId'),
      c.get('user').sub,
      appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin,
      visitor ? 'viewer' : undefined,
      visitor,
    )
    return detail ? c.json({ group: detail }) : c.json({ error: 'Group not found.' }, 404)
  })

  app.patch('/api/groups/:groupId', groupWrite, async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Nothing to update.' }, 400)
    const patch = body as Record<string, unknown>
    const visibilityKeys = [
      'visibility',
      'allowCreateRequests',
      'allowRepresentRequests',
    ]
    if (
      Object.keys(patch).some(
        (key) =>
          key !== 'name' && key !== 'kFactor' && !visibilityKeys.includes(key),
      ) ||
      Object.keys(patch).length === 0
    )
      return c.json({ error: 'Nothing to update.' }, 400)
    // Who can find, read and join a group is the owner's decision alone.
    if (
      visibilityKeys.some((key) => key in patch) &&
      c.get('role') !== 'owner'
    )
      return c.json(
        { error: 'Only the group owner can change who can see it.' },
        403,
      )
    const sets: string[] = []
    const values: unknown[] = []
    const updates: Partial<GroupDetail> = {}
    if ('name' in patch) {
      const name = readGroupName(patch.name)
      if (!name) return c.json({ error: 'Group names are 1 to 40 characters.' }, 400)
      sets.push('name = ?')
      values.push(name)
      updates.name = name
    }
    if ('kFactor' in patch) {
      if (!isKFactor(patch.kFactor))
        return c.json({ error: 'K must be a whole number from 8 to 64.' }, 400)
      sets.push('k_factor = ?')
      values.push(patch.kFactor)
      updates.kFactor = patch.kFactor
    }
    if ('visibility' in patch) {
      if (!isGroupVisibility(patch.visibility))
        return c.json(
          { error: 'Choose public, open to view or private.' },
          400,
        )
      sets.push('visibility = ?')
      values.push(patch.visibility)
      updates.visibility = patch.visibility
    }
    for (const key of ['allowCreateRequests', 'allowRepresentRequests'] as const) {
      if (!(key in patch)) continue
      if (typeof patch[key] !== 'boolean')
        return c.json({ error: 'That setting is on or off.' }, 400)
      sets.push(
        key === 'allowCreateRequests'
          ? 'allow_create_requests = ?'
          : 'allow_represent_requests = ?',
      )
      values.push(patch[key] ? 1 : 0)
      updates[key] = patch[key]
    }
    const db = c.get('db')
    const groupId = c.get('groupId')
    const detail = await loadGroupDetail(db, groupId, c.get('user').sub)
    if (!detail) return c.json({ error: 'Group not found.' }, 404)
    const changes = c.get('changes')
    if (updates.kFactor !== undefined && updates.kFactor !== detail.kFactor)
      changes.push(pinLegacyK(db, groupId, detail.kFactor))
    changes.push(db.prepare(`UPDATE groups SET ${sets.join(', ')} WHERE id = ?`)
      .bind(...values, groupId))
    return c.json({ group: {
      ...detail, ...updates, rev: detail.rev + 1, updatedAt: c.get('writeAt'),
    } })
  })

  app.delete('/api/groups/:groupId', async (c) => {
    const now = Date.now()
    await c
      .get('db')
      .prepare(
        'UPDATE groups SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
      )
      .bind(now, now, c.get('groupId'))
      .run()
    return c.json({ ok: true })
  })

  app.get('/api/groups/:groupId/rev', async (c) => {
    const row = await c
      .get('db')
      .prepare('SELECT rev FROM groups WHERE id = ? AND deleted_at IS NULL')
      .bind(c.get('groupId'))
      .first<{ rev: number }>()
    return row ? c.json({ rev: row.rev }) : c.json({ error: 'Group not found.' }, 404)
  })

  /**
   * A single-use ticket for the group's realtime room. Presence is membership
   * data: a guest holds a link and a visitor holds no seat, so both are refused.
   * The user id is this app's own session subject; the platform only requires a
   * stable, valid string, so Google and Freebuff accounts both work.
   */
  app.post('/api/groups/:groupId/realtime-ticket', async (c) => {
    if (c.get('guest') || c.get('visitor'))
      return c.json({ error: 'Join this group to see who is online.' }, 403)
    if (!c.env.REALTIME)
      return c.json({ error: 'Live presence is not available here.' }, 503)
    const origin = appOrigin(c.req.raw, c.env)
    if (!origin)
      return c.json({ error: 'Live presence is not available here.' }, 503)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const user = c.get('user')
    const row = await db
      .prepare(
        `SELECT CASE WHEN g.owner_sub = ? THEN g.owner_name ELSE m.display_name END AS name
         FROM groups g
         LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
         WHERE g.id = ? AND g.deleted_at IS NULL`,
      )
      .bind(user.sub, user.sub, groupId)
      .first<{ name: string | null }>()
    try {
      const ticket = await mintRealtimeTicket(c.env, {
        room: await realtimeRoom(groupId),
        userId: user.sub,
        origin,
      })
      c.header('Cache-Control', 'private, no-store')
      return c.json({
        ...ticket,
        name: (cleanText(row?.name ?? '') || 'Member').slice(0, 80),
      })
    } catch {
      return c.json({ error: 'Live presence is unavailable right now.' }, 503)
    }
  })

  // ---- tags ---------------------------------------------------------------

  app.post('/api/groups/:groupId/tags', groupWrite, async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'A tag needs a label.' }, 400)
    const record = body as Record<string, unknown>
    if (Object.keys(record).some((key) => key !== 'label' && key !== 'short'))
      return c.json({ error: 'A tag needs a label.' }, 400)
    const label = readTagLabel(record.label)
    const short = readTagShort(record.short)
    if (!label || short === null)
      return c.json({ error: 'Labels are 1 to 24 characters, short forms up to 3.' }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const tags = await loadTags(db, groupId)
    if (tags.length >= MAX_TAGS)
      return c.json({ error: `A group holds up to ${MAX_TAGS} tags.` }, 400)
    const id = crypto.randomUUID()
    const sort = tags.length
    const now = Date.now()
    c.get('changes').push(
      db
        .prepare(
          'INSERT INTO group_tags (group_id, id, label, short, sort, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(groupId, id, label, short, sort, now, now),
    )
    return c.json({ tag: { id, label, short, sort } }, 201)
  })

  app.patch('/api/groups/:groupId/tags/:tagId', groupWrite, async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Nothing to update.' }, 400)
    const patch = body as Record<string, unknown>
    if (
      Object.keys(patch).some(
        (key) => key !== 'label' && key !== 'short' && key !== 'sort',
      ) ||
      Object.keys(patch).length === 0
    )
      return c.json({ error: 'Nothing to update.' }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const tagId = c.req.param('tagId')
    const current = await db
      .prepare('SELECT id FROM group_tags WHERE group_id = ? AND id = ?')
      .bind(groupId, tagId)
      .first<{ id: string }>()
    if (!current) return c.json({ error: 'Tag not found.' }, 404)
    const sets: string[] = []
    const values: unknown[] = []
    if ('label' in patch) {
      const label = readTagLabel(patch.label)
      if (!label) return c.json({ error: 'Labels are 1 to 24 characters.' }, 400)
      sets.push('label = ?')
      values.push(label)
    }
    if ('short' in patch) {
      const short = readTagShort(patch.short)
      if (short === null)
        return c.json({ error: 'Short forms are up to 3 characters.' }, 400)
      sets.push('short = ?')
      values.push(short)
    }
    if ('sort' in patch) {
      if (
        typeof patch.sort !== 'number' ||
        !Number.isInteger(patch.sort) ||
        patch.sort < 0 ||
        patch.sort > MAX_TAGS
      )
        return c.json({ error: 'That order is not valid.' }, 400)
      sets.push('sort = ?')
      values.push(patch.sort)
    }
    sets.push('updated_at = ?')
    values.push(Date.now(), groupId, tagId)
    c.get('changes').push(
      db
        .prepare(
          `UPDATE group_tags SET ${sets.join(', ')} WHERE group_id = ? AND id = ?`,
        )
        .bind(...values),
    )
    return c.json({ ok: true })
  })

  app.delete('/api/groups/:groupId/tags/:tagId', groupWrite, async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const tagId = c.req.param('tagId')
    const current = await db
      .prepare('SELECT id FROM group_tags WHERE group_id = ? AND id = ?')
      .bind(groupId, tagId)
      .first<{ id: string }>()
    if (!current) return c.json({ error: 'Tag not found.' }, 404)
    const tags = await loadTags(db, groupId)
    const remaining = tags.filter((tag) => tag.id !== tagId).map((tag) => tag.id)
    const players = await db
      .prepare('SELECT id, tags FROM players WHERE group_id = ?')
      .bind(groupId)
      .all<{ id: string; tags: string }>()
    const statements: Statement[] = []
    for (const player of players.results) {
      let parsed: unknown
      try {
        parsed = JSON.parse(player.tags)
      } catch {
        continue
      }
      if (!Array.isArray(parsed) || !parsed.includes(tagId)) continue
      statements.push(
        db
          .prepare('UPDATE players SET tags = ?, updated_at = ? WHERE id = ? AND group_id = ?')
          .bind(JSON.stringify(normalizeTags(parsed, remaining)), Date.now(), player.id, groupId),
      )
    }
    statements.push(
      db
        .prepare('DELETE FROM group_tags WHERE group_id = ? AND id = ?')
        .bind(groupId, tagId),
    )
    c.get('changes').push(...statements)
    return c.json({ ok: true, tags: remaining })
  })

  // ---- sharing ------------------------------------------------------------

  app.post('/api/groups/:groupId/invites', async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    const role =
      body && typeof body === 'object' && !Array.isArray(body)
        ? readRole((body as Record<string, unknown>).role)
        : null
    if (!role)
      return c.json({ error: 'Pick editor or viewer for the invite.' }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const token = newInviteToken()
    const id = crypto.randomUUID()
    const now = Date.now()
    await db
      .prepare(
        'INSERT INTO group_invites (id, group_id, role, token_hash, token, created_by_sub, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        id,
        groupId,
        role,
        await hashInviteToken(token),
        token,
        c.get('user').sub,
        now,
      )
      .run()
    const origin = appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin
    return c.json(
      { invite: { id, role, createdAt: now, url: `${origin}/join/${token}` } },
      201,
    )
  })

  // An active link can be copied again from the kept token, so the owner does
  // not have to mint a new one per person. Every other member gets the metadata
  // only, which keeps creating (and handing out) invite links owner-only.
  app.get('/api/groups/:groupId/invites', async (c) => {
    const rows = await c
      .get('db')
      .prepare(
        'SELECT id, role, created_at, token FROM group_invites WHERE group_id = ? AND revoked_at IS NULL ORDER BY created_at DESC',
      )
      .bind(c.get('groupId'))
      .all<{ id: string; role: string; created_at: number; token: string | null }>()
    const origin =
      c.get('role') === 'owner'
        ? appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin
        : null
    return c.json({
      invites: rows.results.map((row) => ({
        id: row.id,
        role: row.role === 'editor' ? 'editor' : 'viewer',
        createdAt: row.created_at,
        // A link made before tokens were kept has none to show.
        ...(origin && row.token ? { url: `${origin}/join/${row.token}` } : {}),
      })),
    })
  })

  app.delete('/api/groups/:groupId/invites/:inviteId', async (c) => {
    const row = await c
      .get('db')
      .prepare(
        'UPDATE group_invites SET revoked_at = ? WHERE id = ? AND group_id = ? AND revoked_at IS NULL RETURNING id',
      )
      .bind(Date.now(), c.req.param('inviteId'), c.get('groupId'))
      .first()
    return row ? c.json({ ok: true }) : c.json({ error: 'Invite not found.' }, 404)
  })

  app.get('/api/groups/:groupId/members', async (c) => {
    // Who belongs to a group, and their account emails, is membership data.
    if (c.get('visitor'))
      return c.json(
        { error: 'Only members can see who belongs to this group.' },
        403,
      )
    const detail = await loadGroupDetail(
      c.get('db'),
      c.get('groupId'),
      c.get('user').sub,
      appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin,
    )
    return detail ? c.json({ members: detail.members }) : c.json({ error: 'Group not found.' }, 404)
  })

  app.patch('/api/groups/:groupId/members/:userId', async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    const role =
      body && typeof body === 'object' && !Array.isArray(body)
        ? readRole((body as Record<string, unknown>).role)
        : null
    if (!role) return c.json({ error: 'Pick editor or viewer.' }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const userId = c.req.param('userId')
    const owner = await db
      .prepare('SELECT owner_sub FROM groups WHERE id = ?')
      .bind(groupId)
      .first<{ owner_sub: string }>()
    if (owner?.owner_sub === userId)
      return c.json({ error: 'The owner keeps their role.' }, 400)
    const changed = await db
      .prepare(
        'UPDATE group_members SET role = ?, updated_at = ? WHERE group_id = ? AND user_sub = ? RETURNING user_sub',
      )
      .bind(role, Date.now(), groupId, userId)
      .first()
    if (!changed) return c.json({ error: 'Member not found.' }, 404)
    await bumpRev(db, groupId).run()
    return c.json({ ok: true })
  })

  app.delete('/api/groups/:groupId/members/:userId', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const userId = c.req.param('userId')
    const owner = await db
      .prepare('SELECT owner_sub FROM groups WHERE id = ?')
      .bind(groupId)
      .first<{ owner_sub: string }>()
    if (owner?.owner_sub === userId)
      return c.json({ error: 'The owner cannot be removed.' }, 400)
    const removed = await db
      .prepare(
        'DELETE FROM group_members WHERE group_id = ? AND user_sub = ? RETURNING user_sub',
      )
      .bind(groupId, userId)
      .first()
    if (!removed) return c.json({ error: 'Member not found.' }, 404)
    await bumpRev(db, groupId).run()
    return c.json({ ok: true })
  })

  /**
   * Connects one member's account to a roster player, or clears it. It writes
   * the same record an approved claim leaves — an approved request and its email
   * link — so "You", the represented-player page and the roster need no extra
   * state. The assignment replaces whatever that account held before; the player
   * itself is neither edited nor removed.
   */
  app.put('/api/groups/:groupId/player-assignments/:userId', async (c) => {
    if (c.get('role') === 'viewer')
      return c.json(
        { error: 'Only an editor can connect a member to a player.' },
        403,
      )
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Choose a player.' }, 400)
    const record = body as Record<string, unknown>
    if (Object.keys(record).some((key) => key !== 'playerId'))
      return c.json({ error: 'Choose a player.' }, 400)
    const raw = record.playerId
    const playerId =
      raw === null || raw === ''
        ? null
        : typeof raw === 'string'
          ? raw
          : undefined
    if (playerId === undefined) return c.json({ error: 'Choose a player.' }, 400)

    const db = c.get('db')
    const groupId = c.get('groupId')
    const user = c.get('user')
    const userId = c.req.param('userId')
    const target = await db
      .prepare(
        `SELECT g.owner_sub, g.owner_name, g.owner_email,
                m.role AS member_role, m.display_name, m.email AS member_email
         FROM groups g
         LEFT JOIN group_members m ON m.group_id = g.id AND m.user_sub = ?
         WHERE g.id = ? AND g.deleted_at IS NULL`,
      )
      .bind(userId, groupId)
      .first<{
        owner_sub: string
        owner_name: string
        owner_email: string
        member_role: string | null
        display_name: string | null
        member_email: string | null
      }>()
    if (!target) return c.json({ error: 'Group not found.' }, 404)
    const isOwner = target.owner_sub === userId
    if (!isOwner && !target.member_role)
      return c.json({ error: 'That person is not in this group.' }, 404)
    // The second pair of eyes stays in place: only the owner connects their own
    // account, exactly as they alone may approve their own claim.
    if (userId === user.sub && c.get('role') !== 'owner')
      return c.json(
        { error: 'Ask the group owner to connect you to a player.' },
        403,
      )

    let player: { id: string; name: string } | null = null
    if (playerId) {
      player = await db
        .prepare(
          'SELECT id, name FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
        )
        .bind(playerId, groupId)
        .first<{ id: string; name: string }>()
      if (!player)
        return c.json(
          { error: 'That player is no longer on this roster.' },
          404,
        )
    }

    const now = Date.now()
    const held = await db
      .prepare(
        `SELECT DISTINCT p.id AS player_id, r.email
         FROM group_player_requests r
         JOIN players p
           ON p.group_id = r.group_id AND p.deleted_at IS NULL
          AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
         WHERE r.group_id = ? AND r.requester_sub = ? AND r.status = 'approved'`,
      )
      .bind(groupId, userId)
      .all<{ player_id: string; email: string }>()
    const statements: Statement[] = [
      db
        .prepare(
          "DELETE FROM group_player_requests WHERE group_id = ? AND requester_sub = ? AND status = 'approved'",
        )
        .bind(groupId, userId),
    ]
    // An email can already connect another account to the same player; only the
    // link this member's claim owned goes.
    for (const link of held.results)
      statements.push(
        db
          .prepare(
            `DELETE FROM group_player_emails
             WHERE group_id = ? AND player_id = ? AND email = ?
               AND NOT EXISTS (
                 SELECT 1 FROM group_player_requests r
                 JOIN players p
                   ON p.group_id = r.group_id
                  AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
                 WHERE r.group_id = ? AND r.status = 'approved'
                   AND r.email = ? AND p.id = ?
               )`,
          )
          .bind(
            groupId,
            link.player_id,
            link.email,
            groupId,
            link.email,
            link.player_id,
          ),
      )
    if (player) {
      const email = readEmail(isOwner ? target.owner_email : target.member_email)
      if (!email)
        return c.json(
          {
            error:
              'That account has no email on record yet, so no player can be connected to it.',
          },
          400,
        )
      statements.push(
        linkEmailStatement(db, groupId, player.id, email, user.sub, now),
        db
          .prepare(
            `INSERT INTO group_player_requests (id, group_id, requester_sub, requester_name, email, kind, player_id, name, username, note, invite_id, status, decided_by_sub, decided_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'link', ?, NULL, NULL, '', NULL, 'approved', ?, ?, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            groupId,
            userId,
            cleanText(
              (isOwner ? target.owner_name : target.display_name) ?? '',
            ) || 'Member',
            email,
            player.id,
            user.sub,
            now,
            now,
            now,
          ),
      )
    }
    statements.push(bumpRev(db, groupId, now))
    await db.batch(statements)
    return c.json({ ok: true, player })
  })

  app.post('/api/invites/:token/accept', async (c) => {
    const db = c.get('db')
    const user = c.get('user')
    const invite = await loadInvite(db, c.req.param('token'))
    if (!invite) return c.json({ error: 'That invite link is no longer valid.' }, 404)

    // An optional claim rides along with the join: membership is granted at
    // once, and only the player connection waits for an editor.
    const body: unknown = await c.req.json().catch(() => null)
    let draft: ClaimDraft | null = null
    if (body !== null) {
      if (typeof body !== 'object' || Array.isArray(body))
        return c.json({ error: 'Choose a player to connect.' }, 400)
      const record = body as Record<string, unknown>
      if (record.claim !== undefined) {
        const parsed = readClaimDraft(record, user)
        if (!parsed.draft) return c.json({ error: parsed.error }, 400)
        draft = parsed.draft
      } else if ('note' in record || 'email' in record) {
        return c.json({ error: 'Choose a player to connect.' }, 400)
      }
    }

    const now = Date.now()
    const statements: Statement[] = []
    const owner = await db
      .prepare('SELECT owner_sub FROM groups WHERE id = ?')
      .bind(invite.groupId)
      .first<{ owner_sub: string }>()
    if (owner?.owner_sub !== user.sub) {
      const members = await db
        .prepare('SELECT COUNT(*) AS total FROM group_members WHERE group_id = ?')
        .bind(invite.groupId)
        .first<{ total: number }>()
      // The owner is not a group_members row, and still counts toward the cap.
      if ((members?.total ?? 0) + 1 >= MAX_MEMBERS)
        return c.json({ error: 'That group is full.' }, 400)
      statements.push(
        db
          .prepare(
            `INSERT INTO group_members (group_id, user_sub, role, display_name, email, invite_id, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(group_id, user_sub) DO NOTHING`,
          )
          .bind(
            invite.groupId,
            user.sub,
            invite.role,
            cleanText(user.name ?? ''),
            readEmail(user.email) ?? '',
            invite.id,
            now,
            now,
          ),
      )
    }
    let requestId: string | null = null
    if (draft) {
      const filed = await filePlayerRequest(
        db,
        invite.groupId,
        user,
        draft,
        now,
        invite.id,
      )
      if (!filed.ok) return c.json({ error: filed.error }, filed.status)
      if (filed.request) {
        requestId = filed.request.id
        statements.push(filed.request.statement)
      }
    }
    statements.push(bumpRev(db, invite.groupId, now))
    await db.batch(statements)
    return c.json({
      group: { id: invite.groupId, name: invite.name, role: invite.role },
      request: requestId ? { id: requestId } : null,
    })
  })

  /**
   * Joining a public group: one click grants a viewer seat, and the same call
   * may attach the joiner's own player (at the group average, no approval) or
   * file a claim on an existing one (which still waits for an editor).
   */
  app.post('/api/groups/:groupId/join', async (c) => {
    if (c.get('anonymous'))
      return c.json({ error: 'Sign in to join a group.' }, 401)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const user = c.get('user')
    if (!c.get('visitor')) {
      const detail = await loadGroupDetail(db, groupId, user.sub)
      return c.json({ group: detail, role: c.get('role'), joined: false })
    }
    // The guard already resolved this group and refused a private one.
    const access = c.get('access')!
    if (access.visibility !== 'public')
      return c.json(
        { error: 'This group is open to view, not to join.' },
        403,
      )

    const body: unknown = await c.req.json().catch(() => null)
    const record =
      body && typeof body === 'object' && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : null
    if (!record) return c.json({ error: 'Nothing to join with.' }, 400)
    if (
      Object.keys(record).some(
        (key) => !['player', 'claim', 'note', 'email'].includes(key),
      ) ||
      (record.player !== undefined && record.claim !== undefined)
    )
      return c.json({ error: 'Choose one way to join.' }, 400)

    let draft: Draft | null = null
    if (record.player !== undefined) {
      const allowed = (await loadTags(db, groupId)).map((tag) => tag.id)
      const entry = record.player
      if (!entry || typeof entry !== 'object' || Array.isArray(entry))
        return c.json({ error: 'That player could not be read.' }, 400)
      const player = entry as Record<string, unknown>
      if (
        Object.keys(player).some(
          (key) => key !== 'name' && key !== 'username' && key !== 'tags',
        )
      )
        return c.json({ error: 'That player could not be read.' }, 400)
      const name = readName(player.name)
      const username = readUsername(player.username)
      const tags = readTags(player.tags, allowed)
      if (!name || !username || !tags)
        return c.json(
          {
            error:
              'Your player needs a display name, a username and known tags.',
          },
          400,
        )
      draft = { name, username, skill: 5, tags }
    }

    let claim: ClaimDraft | null = null
    if (record.claim !== undefined) {
      const parsed = readClaimDraft(
        { claim: record.claim, note: record.note, email: record.email },
        user,
      )
      if (!parsed.draft) return c.json({ error: parsed.error }, 400)
      claim = parsed.draft
    }

    const members = await db
      .prepare('SELECT COUNT(*) AS total FROM group_members WHERE group_id = ?')
      .bind(groupId)
      .first<{ total: number }>()
    // The owner is not a group_members row, and still counts toward the cap.
    if ((members?.total ?? 0) + 1 >= MAX_MEMBERS)
      return c.json({ error: 'That group is full.' }, 400)
    // Joining with a player is the one self-service roster write, so it has the
    // same cap as the roster route and an approved create claim. Checked before
    // the batch, so a refusal writes no membership either.
    if (draft) {
      const roster = await db
        .prepare(
          'SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL',
        )
        .bind(groupId)
        .first<{ total: number }>()
      if ((roster?.total ?? 0) + 1 > ROSTER_LIMIT)
        return c.json({ error: 'A roster holds up to 200 players.' }, 400)
    }

    const now = Date.now()
    const statements: Statement[] = [
      viewerMemberStatement(db, groupId, user, now),
    ]
    let player: Player | null = null
    let requestId: string | null = null

    if (draft) {
      const accountEmail =
        typeof user.email === 'string' && user.email.trim() ? user.email : null
      const supplied =
        typeof record.email === 'string' ? record.email.trim() : ''
      const email = readEmail(accountEmail ?? record.email)
      if (!email)
        return c.json(
          {
            error: accountEmail
              ? 'Your account email cannot be used for this join.'
              : supplied
                ? 'That does not look like an email address.'
                : 'Enter the email to connect your player.',
          },
          400,
        )
      const average = await db
        .prepare(
          'SELECT AVG(elo) AS average FROM players WHERE group_id = ? AND deleted_at IS NULL',
        )
        .bind(groupId)
        .first<{ average: number | null }>()
      // The group's average at the time of joining; an empty roster seeds 500.
      const seed =
        average?.average == null ? 500 : Math.round(average.average)
      const built = playerStatements(
        db,
        groupId,
        user.sub,
        [draft],
        now,
        () => seed,
      )
      player = built.players[0]!
      statements.push(...built.statements)
      statements.push(
        linkEmailStatement(db, groupId, player.id, email, user.sub, now),
        // An approved create claim is the same record an editor-made connection
        // leaves, so "You" and the represented-player page read it unchanged.
        db
          .prepare(
            `INSERT INTO group_player_requests (id, group_id, requester_sub, requester_name, email, kind, player_id, name, username, note, invite_id, status, decided_by_sub, decided_at, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, 'create', NULL, ?, ?, '', NULL, 'approved', ?, ?, ?, ?)`,
          )
          .bind(
            crypto.randomUUID(),
            groupId,
            user.sub,
            cleanText(user.name ?? ''),
            email,
            player.name,
            player.username ?? '',
            user.sub,
            now,
            now,
            now,
          ),
      )
    } else if (claim) {
      const filed = await filePlayerRequest(db, groupId, user, claim, now, null)
      if (!filed.ok) return c.json({ error: filed.error }, filed.status)
      if (filed.request) {
        requestId = filed.request.id
        statements.push(filed.request.statement)
      }
    }

    statements.push(bumpRev(db, groupId, now))
    await db.batch(statements)
    const detail = await loadGroupDetail(db, groupId, user.sub)
    return c.json(
      {
        group: detail,
        role: 'viewer',
        joined: true,
        player,
        request: requestId ? { id: requestId } : null,
      },
      201,
    )
  })

  // ---- player connections -------------------------------------------------

  /**
   * Pending claims: editors see them all, everyone else only theirs. `playerIds`
   * names the live players this account's approved claim still holds (the claim's
   * email must remain linked), so the connection follows the account rather than
   * the browser — or the address typed on the form.
   */
  app.get('/api/groups/:groupId/player-requests', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const user = c.get('user')
    const editor = c.get('role') !== 'viewer'
    const [rows, mine] = await Promise.all([
      db
        .prepare(
          `SELECT r.id, r.requester_sub, r.requester_name, r.email, r.kind,
                  r.player_id, r.name, r.username, r.note, r.created_at,
                  p.name AS player_name,
                  i.id AS invite_id, i.role AS invite_role,
                  i.created_at AS invite_created_at, i.token AS invite_token,
                  i.revoked_at AS invite_revoked_at
           FROM group_player_requests r
           LEFT JOIN players p ON p.id = r.player_id AND p.group_id = r.group_id
           LEFT JOIN group_invites i ON i.id = r.invite_id
           WHERE r.group_id = ? AND r.status = 'pending'${
             editor ? '' : ' AND r.requester_sub = ?'
           }
           ORDER BY r.created_at ASC, r.id ASC`,
        )
        .bind(...(editor ? [groupId] : [groupId, user.sub]))
        .all<RequestRow>(),
      db
        .prepare(
          // A create request has no player id of its own; the player it made
          // carries the requester as owner, so that anchors those rows too.
          `SELECT DISTINCT p.id AS player_id
           FROM group_player_requests r
           JOIN players p
             ON p.group_id = r.group_id
            AND p.deleted_at IS NULL
            AND (p.id = r.player_id OR (r.player_id IS NULL AND p.owner_sub = r.requester_sub))
           JOIN group_player_emails e
             ON e.group_id = p.group_id AND e.player_id = p.id AND e.email = r.email
           WHERE r.group_id = ? AND r.requester_sub = ? AND r.status = 'approved'`,
        )
        .bind(groupId, user.sub)
        .all<{ player_id: string }>(),
    ])
    const origin = appOrigin(c.req.raw, c.env) ?? new URL(c.req.url).origin
    return c.json({
      requests: rows.results.map((row) =>
        mapRequest(
          row,
          user.sub,
          c.get('role') === 'owner' ? origin : undefined,
        ),
      ),
      connected: mine.results.length > 0,
      playerIds: mine.results.map((row) => row.player_id),
    })
  })

  /** Any member, viewers included, may ask to be connected to a player. */
  app.post('/api/groups/:groupId/player-requests', async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Choose a player to connect.' }, 400)
    const parsed = readClaimDraft(body as Record<string, unknown>, c.get('user'))
    if (!parsed.draft) return c.json({ error: parsed.error }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    // A non-member of a transparent group may ask for a player when the owner
    // left that kind of request on. Filing it also grants a viewer seat, so the
    // group and its request are visible to the person who asked.
    const visitor = c.get('visitor')
    if (visitor) {
      const access = c.get('access')!
      if (access.visibility !== 'transparent')
        return c.json({ error: 'Join this group to ask for a player.' }, 403)
      const allowed =
        parsed.draft.claim.kind === 'create'
          ? access.allowCreateRequests
          : access.allowRepresentRequests
      if (!allowed)
        return c.json(
          { error: 'This group is not accepting player requests.' },
          403,
        )
    }
    const now = Date.now()
    const filed = await filePlayerRequest(
      db,
      groupId,
      c.get('user'),
      parsed.draft,
      now,
      null,
    )
    if (!filed.ok) return c.json({ error: filed.error }, filed.status)
    const membership = visitor
      ? viewerMemberStatement(db, groupId, c.get('user'), now)
      : null
    if (!filed.request) {
      if (!membership) return c.json({ request: null })
      await db.batch([membership, bumpRev(db, groupId, now)])
      return c.json({ request: null, role: 'viewer' }, 201)
    }
    await db.batch([
      ...(membership ? [membership] : []),
      filed.request.statement,
      bumpRev(db, groupId, now),
    ])
    return c.json(
      { request: { id: filed.request.id }, role: visitor ? 'viewer' : c.get('role') },
      201,
    )
  })

  app.post('/api/groups/:groupId/player-requests/:requestId/approve', async (c) => {
    if (c.get('role') === 'viewer')
      return c.json({ error: 'Only an editor can review player requests.' }, 403)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('requestId')
    const row = await db
      .prepare(
        "SELECT id, requester_sub, requester_name, email, kind, player_id, name, username, note, created_at FROM group_player_requests WHERE id = ? AND group_id = ? AND status = 'pending'",
      )
      .bind(id, groupId)
      .first<RequestRow>()
    if (!row) return c.json({ error: 'Request not found.' }, 404)
    const now = Date.now()
    // An editor cannot approve their own claim; the owner is the second pair
    // of eyes, so a connection is never just self-asserted.
    if (row.requester_sub === c.get('user').sub && c.get('role') !== 'owner')
      return c.json(
        { error: 'Ask the group owner to approve your own claim.' },
        403,
      )

    // Claim the row first, so two editors cannot both apply it.
    const claimed = await db
      .prepare(
        `UPDATE group_player_requests SET status = 'approved', decided_by_sub = ?, decided_at = ?, updated_at = ?
         WHERE id = ? AND group_id = ? AND status = 'pending' RETURNING id`,
      )
      .bind(c.get('user').sub, now, now, id, groupId)
      .first<{ id: string }>()
    if (!claimed)
      return c.json({ error: 'That request was already handled.' }, 409)
    const applied = await applyPlayerRequest(db, groupId, row, now)
    if (!applied.ok) {
      // Nothing was written: hand the request back so it stays reviewable.
      await db
        .prepare(
          "UPDATE group_player_requests SET status = 'pending', decided_by_sub = NULL, decided_at = NULL, updated_at = ? WHERE id = ? AND group_id = ?",
        )
        .bind(Date.now(), id, groupId)
        .run()
      return c.json({ error: applied.error }, applied.status)
    }
    await db.batch([
      // An approval always materialises viewer access, even if the request was
      // filed before joining existed or the membership was removed since.
      viewerMemberStatement(
        db,
        groupId,
        { sub: row.requester_sub, name: row.requester_name, email: row.email },
        now,
      ),
      ...applied.statements,
      bumpRev(db, groupId, now),
    ])
    return c.json({ ok: true, playerId: applied.playerId })
  })

  /** An editor dismisses any pending request; a member may cancel their own. */
  app.delete('/api/groups/:groupId/player-requests/:requestId', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('requestId')
    const row = await db
      .prepare(
        'SELECT requester_sub, status FROM group_player_requests WHERE id = ? AND group_id = ?',
      )
      .bind(id, groupId)
      .first<{ requester_sub: string; status: string }>()
    if (!row) return c.json({ error: 'Request not found.' }, 404)
    if (c.get('role') === 'viewer' && row.requester_sub !== c.get('user').sub)
      return c.json({ error: 'Only an editor can review player requests.' }, 403)
    // Only a pending request can be withdrawn or dismissed. Deleting an
    // approved row would drop the member's connection while its email link
    // stays, and a later claim would see the email already linked.
    if (row.status !== 'pending')
      return c.json({ error: 'That request was already handled.' }, 409)
    await db.batch([
      db
        .prepare(
          "DELETE FROM group_player_requests WHERE id = ? AND group_id = ? AND status = 'pending'",
        )
        .bind(id, groupId),
      bumpRev(db, groupId),
    ])
    return c.json({ ok: true })
  })

  // ---- players ------------------------------------------------------------

  app.post('/api/groups/:groupId/players/:playerId/emails', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const playerId = c.req.param('playerId')
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Enter an email address.' }, 400)
    const record = body as Record<string, unknown>
    if (Object.keys(record).some((key) => key !== 'email'))
      return c.json({ error: 'Enter an email address.' }, 400)
    const email = readEmail(record.email)
    if (!email)
      return c.json({ error: 'That does not look like an email address.' }, 400)
    const player = await db
      .prepare(
        'SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
      )
      .bind(playerId, groupId)
      .first<{ id: string }>()
    if (!player) return c.json({ error: 'Player not found.' }, 404)
    const emails = await loadPlayerEmailList(db, groupId, playerId)
    if (emails.includes(email)) return c.json({ ok: true, emails })
    if (emails.length >= MAX_EMAILS_PER_PLAYER)
      return c.json(
        { error: `A player holds up to ${MAX_EMAILS_PER_PLAYER} emails.` },
        400,
      )
    const now = Date.now()
    await db.batch([
      linkEmailStatement(db, groupId, playerId, email, c.get('user').sub, now),
      bumpRev(db, groupId, now),
    ])
    return c.json(
      { ok: true, emails: await loadPlayerEmailList(db, groupId, playerId) },
      201,
    )
  })

  app.delete('/api/groups/:groupId/players/:playerId/emails/:email', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const playerId = c.req.param('playerId')
    const email = readEmail(c.req.param('email'))
    if (!email) return c.json({ error: 'That email is not connected.' }, 404)
    const player = await db
      .prepare(
        'SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
      )
      .bind(playerId, groupId)
      .first<{ id: string }>()
    if (!player) return c.json({ error: 'Player not found.' }, 404)
    const removed = await db
      .prepare(
        'DELETE FROM group_player_emails WHERE group_id = ? AND player_id = ? AND email = ? RETURNING email',
      )
      .bind(groupId, playerId, email)
      .first<{ email: string }>()
    if (!removed) return c.json({ error: 'That email is not connected.' }, 404)
    await bumpRev(db, groupId).run()
    return c.json({
      ok: true,
      emails: await loadPlayerEmailList(db, groupId, playerId),
    })
  })

  app.get('/api/groups/:groupId/players', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const tags = (await loadTags(db, groupId)).map((tag) => tag.id)
    return c.json({
      players: await loadPlayers(db, groupId, tags, c.get('role') !== 'viewer'),
    })
  })

  // Archive membership is editorial information, even in a listed group.
  app.get('/api/groups/:groupId/players/archived', async (c) => {
    if (c.get('role') === 'viewer')
      return c.json({ error: 'Only editors can browse removed players.' }, 403)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const before = c.req.query('before')
    const cursor = before && await db.prepare(
      'SELECT deleted_at FROM players WHERE group_id = ? AND id = ? AND deleted_at IS NOT NULL',
    ).bind(groupId, before).first<{ deleted_at: number }>()
    if (before && !cursor)
      return c.json({ error: 'The archive changed. Refresh the group.' }, 409)
    const size = 40
    const page = await db.prepare(
      `SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at, deleted_at
       FROM players WHERE group_id = ? AND deleted_at IS NOT NULL
       ${cursor ? 'AND (deleted_at < ? OR (deleted_at = ? AND id < ?))' : ''}
       ORDER BY deleted_at DESC, id DESC LIMIT ?`,
    ).bind(groupId, ...(cursor ? [cursor.deleted_at, cursor.deleted_at, before] : []), size + 1)
      .all<PlayerRow & { deleted_at: number }>()
    const total = await db.prepare(
      'SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NOT NULL',
    ).bind(groupId).first<{ total: number }>()
    const tags = await loadTags(db, groupId)
    const allowed = tags.map(tag => tag.id)
    const items = page.results.slice(0, size).map(row => {
      const player = mapPlayer(row, allowed)
      return {
        id: player.id, name: player.name, username: player.username, elo: player.elo,
        archivedAt: row.deleted_at,
        tags: tags.filter(tag => player.tags.includes(tag.id)).map(tag => tag.label),
      }
    })
    return c.json({ items, total: total?.total ?? 0,
      next: page.results.length > size ? items[size - 1]!.id : null })
  })

  app.post('/api/groups/:groupId/players/:playerId/restore', groupWrite, async (c) => {
    if (!c.req.header('X-Group-Revision'))
      return c.json({ error: 'Refresh the group before restoring a player.' }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('playerId')
    const archived = await db.prepare(
      `SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at
       FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NOT NULL`,
    ).bind(id, groupId).first<PlayerRow>()
    if (!archived) return c.json({ error: 'Player is no longer in this archive.' }, 404)
    const active = await db.prepare(
      'SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL',
    ).bind(groupId).first<{ total: number }>()
    if ((active?.total ?? 0) >= ROSTER_LIMIT)
      return c.json({ error: 'A roster holds up to 200 players.' }, 400)
    const allowed = (await loadTags(db, groupId)).map(tag => tag.id)
    const player = mapPlayer({ ...archived, updated_at: c.get('writeAt') }, allowed)
    // Reuse the existing identity, base rating and replayed Elo. A legacy
    // orphaned email must never reconnect a previously removed account.
    c.get('changes').push(
      db.prepare('DELETE FROM group_player_emails WHERE group_id = ? AND player_id = ?')
        .bind(groupId, id),
      db.prepare(`UPDATE players SET deleted_at = NULL, updated_at = ?, tags = ?
                  WHERE group_id = ? AND id = ? AND deleted_at IS NOT NULL`)
        .bind(player.updatedAt, JSON.stringify(player.tags), groupId, id),
    )
    return c.json({ player })
  })

  app.post('/api/groups/:groupId/players', groupWrite, async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const allowed = (await loadTags(db, groupId)).map((tag) => tag.id)
    const body: unknown = await c.req.json().catch(() => null)
    const drafts = readDrafts(body, allowed)
    if (!drafts)
      return c.json(
        { error: 'Each player needs a name, a skill from 1 to 10 and known tags.' },
        400,
      )
    const existing = await db
      .prepare(
        'SELECT COUNT(*) AS total FROM players WHERE group_id = ? AND deleted_at IS NULL',
      )
      .bind(groupId)
      .first<{ total: number }>()
    if ((existing?.total ?? 0) + drafts.length > ROSTER_LIMIT)
      return c.json({ error: 'A roster holds up to 200 players.' }, 400)
    const { players, statements } = playerStatements(
      db,
      groupId,
      c.get('user').sub,
      drafts,
      Date.now(),
    )
    c.get('changes').push(...statements)
    return c.json({ players }, 201)
  })

  app.patch('/api/groups/:groupId/players/:playerId', groupWrite, async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Nothing to update.' }, 400)
    const patch = body as Record<string, unknown>
    if (
      Object.keys(patch).some(
        (key) => !['name', 'username', 'skill', 'elo', 'tags'].includes(key),
      )
    )
      return c.json(
        {
          error:
            'Nothing to update. Availability is saved on each device, not in the group.',
        },
        400,
      )
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('playerId')
    const current = await db
      .prepare(
        'SELECT id, name, username, skill, elo, tags, sitting_out, created_at, updated_at FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
      )
      .bind(id, groupId)
      .first<PlayerRow>()
    if (!current) return c.json({ error: 'Player not found.' }, 404)
    const allowed = (await loadTags(db, groupId)).map((tag) => tag.id)

    const updated = { ...current, updated_at: Date.now() }
    const sets: string[] = []
    const values: unknown[] = []
    let targetElo: number | null = null
    let reason = 'Manual rating'
    if ('name' in patch) {
      const name = readName(patch.name)
      if (!name) return c.json({ error: 'Names are 1 to 40 characters.' }, 400)
      sets.push('name = ?')
      updated.name = name
      values.push(name)
    }
    if ('username' in patch) {
      const username = readUsername(patch.username)
      if (username === null)
        return c.json({ error: 'Usernames are up to 32 characters.' }, 400)
      sets.push('username = ?')
      updated.username = username
      values.push(username)
    }
    if ('skill' in patch && 'elo' in patch)
      return c.json({ error: 'Set either the 1-10 rating or elo, not both.' }, 400)
    if ('skill' in patch) {
      const skill = readSkill(patch.skill)
      if (skill === null)
        return c.json({ error: 'Skills are whole numbers from 1 to 10.' }, 400)
      targetElo = skill * 100
      reason = '1-10 rating'
    }
    if ('elo' in patch) {
      const elo = readElo(patch.elo)
      if (elo === null)
        return c.json({ error: 'Elo is a whole number from 100 to 1000.' }, 400)
      targetElo = elo
      reason = 'Advanced elo edit'
    }
    let logAdjustment = false
    if (targetElo !== null) {
      sets.push('elo = ?', 'skill = ?')
      updated.elo = targetElo
      updated.skill = skillFromElo(targetElo)
      values.push(targetElo, updated.skill)
      const history = await db
        .prepare(
          'SELECT COUNT(*) AS total FROM rating_results WHERE group_id = ? AND player_id = ?',
        )
        .bind(groupId, id)
        .first<{ total: number }>()
      logAdjustment = (history?.total ?? 0) > 0
      if (!logAdjustment) {
        sets.push('base_elo = ?')
        values.push(targetElo)
      }
    }
    if ('tags' in patch) {
      const tags = readTags(patch.tags, allowed)
      if (!tags) return c.json({ error: 'Those tags are not in this group.' }, 400)
      sets.push('tags = ?')
      updated.tags = JSON.stringify(tags)
      values.push(updated.tags)
    }
    if (sets.length === 0) return c.json({ error: 'Nothing to update.' }, 400)
    // A rating edit is logged after the row update, so a full log has to refuse
    // before the batch: a rename must not land without its adjustment.
    const adjusting = targetElo !== null && logAdjustment && targetElo !== current.elo
    if (adjusting && !(await makeRoom(db, groupId, c.get('changes'))))
      return c.json({ error: LOG_FULL_ERROR }, 400)
    sets.push('updated_at = ?')
    values.push(updated.updated_at, id, groupId)
    const changes = c.get('changes')
    changes.push(db
      .prepare(`UPDATE players SET ${sets.join(', ')} WHERE id = ? AND group_id = ?`)
      .bind(...values))

    if (adjusting) {
      // Room was made before the row update above.
      const position = await nextPosition(db, groupId)
      const now = Date.now()
      const eventId = crypto.randomUUID()
      const to = targetElo!
      const event: RatingEvent = {
        id: eventId, position, kind: 'adjust', createdAt: now, updatedAt: now,
        payload: { playerId: id, elo: to, reason },
      }
      changes.push(appendEvent(db, groupId, c.get('user').sub, event))
      const players = await recompute(db, groupId, position, changes, (log) => [...log, event], updated)
      // The client appends this instead of refetching the whole log: an
      // adjustment changes one player and nothing else.
      const adjustment: RatingEventView = {
        id: eventId,
        kind: 'adjust',
        position,
        createdAt: now,
        updatedAt: now,
        playerId: id,
        name: updated.name,
        reason,
        eloBefore: current.elo,
        eloAfter: to,
        delta: to - current.elo,
      }
      return c.json({
        player: players.find((entry) => entry.id === id) ?? null,
        adjustment,
      })
    }

    return c.json({
      player: mapPlayer(updated, allowed, await loadPlayerEmailList(db, groupId, id)),
    })
  })

  app.delete('/api/groups/:groupId/players/:playerId', groupWrite, async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('playerId')
    const player = await db
      .prepare(
        'SELECT id FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
      )
      .bind(id, groupId)
      .first<{ id: string }>()
    if (!player) return c.json({ error: 'Player not found.' }, 404)
    // Archive, do not erase: the row keeps its creation elo, so every replay
    // seeds this player exactly as before and nobody else's rating moves.
    const now = Date.now()
    c.get('changes').push(
      db
        .prepare(
          'UPDATE players SET deleted_at = ?, updated_at = ? WHERE id = ? AND group_id = ?',
        )
        .bind(now, now, id, groupId),
      // An archived player has no one left to sign in as them.
      db
        .prepare('DELETE FROM group_player_emails WHERE group_id = ? AND player_id = ?')
        .bind(groupId, id),
    )
    return c.json({ ok: true })
  })

  /**
   * Any member may read any player's profile: it derives from the log they
   * already receive, plus the summaries a squash folded away. Archived players
   * stay reachable, because a rival from last month may since be gone.
   */
  app.get('/api/groups/:groupId/players/:playerId/profile', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const squash = await db
      .prepare('SELECT removed FROM group_squashes WHERE group_id = ?')
      .bind(groupId)
      .first<{ removed: number }>()
    const profile = await loadPlayerProfile(
      db,
      groupId,
      c.req.param('playerId'),
      await matchViews(db, groupId),
      squash ? { removed: squash.removed } : null,
    )
    return profile
      ? c.json({ profile })
      : c.json({ error: 'Player not found.' }, 404)
  })

  /**
   * One player's slice of the kept log, oldest first. The roster asked the
   * server for it when a history panel opens, so the sparkline does not depend
   * on how many pages of the match list happen to be loaded.
   */
  app.get('/api/groups/:groupId/players/:playerId/history', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('playerId')
    const player = await db
      .prepare('SELECT id FROM players WHERE id = ? AND group_id = ?')
      .bind(id, groupId)
      .first<{ id: string }>()
    if (!player) return c.json({ error: 'Player not found.' }, 404)
    return c.json({ history: playerHistory(await matchViews(db, groupId), id) })
  })

  app.post('/api/groups/:groupId/players/:playerId/elo', groupWrite, async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Nothing to update.' }, 400)
    const record = body as Record<string, unknown>
    if (Object.keys(record).some((key) => key !== 'elo' && key !== 'reason'))
      return c.json({ error: 'Nothing to update.' }, 400)
    const elo = readElo(record.elo)
    if (elo === null)
      return c.json({ error: 'Elo is a whole number from 100 to 1000.' }, 400)
    if (
      record.reason !== undefined &&
      (typeof record.reason !== 'string' || cleanText(record.reason.trim()).length > MAX_REASON)
    )
      return c.json({ error: 'That reason is too long.' }, 400)
    const reason =
      typeof record.reason === 'string' && cleanText(record.reason.trim())
        ? cleanText(record.reason.trim())
        : 'Manual elo edit'
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('playerId')
    const player = await db
      .prepare(
        'SELECT id, elo FROM players WHERE id = ? AND group_id = ? AND deleted_at IS NULL',
      )
      .bind(id, groupId)
      .first<{ id: string; elo: number }>()
    if (!player) return c.json({ error: 'Player not found.' }, 404)

    if (!(await makeRoom(db, groupId, c.get('changes'))))
      return c.json({ error: LOG_FULL_ERROR }, 400)
    const position = await nextPosition(db, groupId)
    const now = Date.now()
    const event: RatingEvent = {
      id: crypto.randomUUID(), position, kind: 'adjust', createdAt: now, updatedAt: now,
      payload: { playerId: id, elo, reason },
    }
    const changes = c.get('changes')
    changes.push(appendEvent(db, groupId, c.get('user').sub, event))
    const players = await recompute(db, groupId, position, changes, (log) => [...log, event])
    return c.json({
      player: players.find((entry) => entry.id === id) ?? null,
      players,
    })
  })

  // ---- matches ------------------------------------------------------------

  app.get('/api/groups/:groupId/matches', async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const squash = await db
      .prepare('SELECT removed, squashed_at FROM group_squashes WHERE group_id = ?')
      .bind(groupId)
      .first<{ removed: number; squashed_at: number }>()
    // The log is returned newest-first by page: `before` is the oldest position
    // already held, and the payload no longer grows with total history. The
    // bench aggregate is still computed over everything, because who sits out
    // next must not depend on how far the reader scrolled.
    const limitRaw = Number(c.req.query('limit') ?? 100)
    const limit = Number.isInteger(limitRaw)
      ? Math.min(1000, Math.max(1, limitRaw))
      : 100
    const beforeRaw = c.req.query('before')
    const before = beforeRaw === undefined ? null : Number(beforeRaw)
    const log = await loadEvents(db, groupId)
    const older =
      before !== null && Number.isInteger(before)
        ? log.filter((event) => event.position < before)
        : log
    const visible = older.slice(-limit)
    const kFactor = await getKFactor(db, groupId)
    const events = await matchViews(db, groupId, { log, visible, kFactor })
    const players = await loadPlayers(db, groupId, [], false)
    return c.json({
      kFactor,
      squashed: squash
        ? { removed: squash.removed, at: squash.squashed_at }
        : null,
      events,
      total: log.length,
      bench: {
        counts: matchSitOutCounts(log, players),
        matchCount: log.filter((event) => event.kind === 'match').length,
      },
    })
  })

  app.post('/api/groups/:groupId/matches', groupWrite, async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    const input = readMatchInput(body)
    if (!input) return c.json({ error: MATCH_ERROR }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    const tracked = input.teams.flatMap((team) =>
      team.players.filter((player) => player.tracked).map((player) => player.id),
    )
    if (!(await trackedIdsExist(db, groupId, tracked)))
      return c.json({ error: "Those players are no longer on this group's roster." }, 400)
    if (!(await makeRoom(db, groupId, c.get('changes'))))
      return c.json(
        { error: LOG_FULL_ERROR },
        400,
      )
    const position = await nextPosition(db, groupId)
    const id = crypto.randomUUID()
    const now = Date.now()
    const kFactor = await getKFactor(db, groupId)
    const changes = c.get('changes')
    changes.push(pinLegacyK(db, groupId, kFactor))
    const payload: MatchInput = {
      ...input,
      formula: CONSERVED_FORMULA,
      k: kFactor,
    }
    const event: RatingEvent = {
      id, position, kind: 'match', createdAt: now, updatedAt: now, payload,
    }
    changes.push(appendEvent(db, groupId, c.get('user').sub, event))
    const players = await recompute(db, groupId, position, changes, (log) => [...log, event])
    return c.json({ match: { id, position }, players }, 201)
  })

  const changeMatch: Handler<AppContext> = async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('matchId')!
    const preview = c.req.method === 'POST'
    if (preview && c.req.header('X-Group-Revision') !== String(c.get('access')!.rev))
      return c.json({ error: 'Refresh the group before previewing this change.' }, 409)
    const row = await findEvent(db, groupId, id)
    if (!row || row.kind !== 'match')
      return c.json({ error: 'Match not found.' }, 404)
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Nothing to update.' }, 400)
    const patch = body as Record<string, unknown>
    if (preview && patch.remove === true && Object.keys(patch).length === 1) {
      const log = await loadEvents(db, groupId, true)
      return previewRatings(c, log.filter(event => event.id !== id), row.position)
    }
    if (
      Object.keys(patch).some((key) => key !== 'input' && key !== 'position') ||
      Object.keys(patch).length === 0
    )
      return c.json({ error: 'Nothing to update.' }, 400)
    if (
      'position' in patch &&
      (typeof patch.position !== 'number' || !Number.isInteger(patch.position))
    )
      return c.json({ error: 'That position is not valid.' }, 400)

    const changes = preview ? [] : c.get('changes')
    let from = row.position
    let edited: MatchInput | undefined
    if ('input' in patch) {
      const input = readMatchInput(patch.input)
      if (!input) return c.json({ error: MATCH_ERROR }, 400)
      const tracked = input.teams.flatMap((team) =>
        team.players.filter((player) => player.tracked).map((player) => player.id),
      )
      if (!(await trackedIdsExist(db, groupId, tracked, true)))
        return c.json({ error: "Those players are no longer on this group's roster." }, 400)
      let marker: Pick<MatchInput, 'formula' | 'k' | 'places'> = {}
      try {
        const existing = JSON.parse(row.payload) as MatchInput
        const version = eventFormula(existing)
        if (version !== 1) {
          marker = { formula: version }
          if (isKFactor(existing.k)) marker.k = existing.k
          // A placement event rates by its finishing order, so an edit keeps
          // it. Changing the field size would leave the old places describing
          // a different match, so that edit is refused instead.
          if (version === PLACEMENT_FORMULA) {
            if (
              !isPlacement(existing.places, existing.teams.length) ||
              input.teams.length !== existing.teams.length
            )
              return c.json(
                {
                  error:
                    'Editing a placement match cannot change the number of teams.',
                },
                400,
              )
            marker.places = existing.places
          }
        }
      } catch {
        // A malformed legacy payload is left unmarked, as it was.
      }
      edited = { ...input, ...marker }
      if (!preview) changes.push(db.prepare(
        'UPDATE rating_events SET payload = ?, updated_at = ? WHERE id = ? AND group_id = ?',
      ).bind(JSON.stringify(edited), Date.now(), id, groupId))
    }

    const move = patch.position
    const log = await loadEvents(db, groupId, true)
    const current = log.findIndex((entry) => entry.id === id)
    const event = log[current]
    if (!event || event.kind !== 'match') return c.json({ error: 'Match not found.' }, 404)
    if (edited) event.payload = edited
    if (typeof move === 'number') {
      const target = Math.max(0, Math.min(log.length - 1, move))
      if (target !== current) {
        log.splice(current, 1)
        log.splice(target, 0, event)
        log.forEach((entry, position) => {
          if (entry.position === position) return
          from = Math.min(from, entry.position, position)
          entry.position = position
          if (!preview) changes.push(db.prepare(
            'UPDATE rating_events SET position = ? WHERE id = ? AND group_id = ?',
          ).bind(position, entry.id, groupId))
        })
      }
    }
    if (preview) return previewRatings(c, log, from)
    const players = await recompute(db, groupId, from, changes, log)
    return c.json({ ok: true, players })
  }

  app.patch('/api/groups/:groupId/matches/:matchId', groupWrite, changeMatch)
  app.post('/api/groups/:groupId/matches/:matchId/preview', changeMatch)

  app.delete('/api/groups/:groupId/matches/:matchId', groupWrite, async (c) => {
    const db = c.get('db')
    const groupId = c.get('groupId')
    const id = c.req.param('matchId')
    const row = await findEvent(db, groupId, id)
    if (!row) return c.json({ error: 'Match not found.' }, 404)
    const changes = c.get('changes')
    changes.push(
      db
        .prepare('DELETE FROM rating_results WHERE event_id = ? AND group_id = ?')
        .bind(id, groupId),
      db
        .prepare('DELETE FROM rating_events WHERE id = ? AND group_id = ?')
        .bind(id, groupId),
    )
    const players = await recompute(db, groupId, row.position, changes,
      (log) => log.filter((event) => event.id !== id))
    return c.json({ ok: true, players })
  })

  // ---- settings -----------------------------------------------------------

  app.get('/api/groups/:groupId/settings', async (c) =>
    c.json({ kFactor: await getKFactor(c.get('db'), c.get('groupId')) }),
  )

  app.put('/api/groups/:groupId/settings', groupWrite, async (c) => {
    const body: unknown = await c.req.json().catch(() => null)
    if (!body || typeof body !== 'object' || Array.isArray(body))
      return c.json({ error: 'Nothing to update.' }, 400)
    const kFactor = (body as Record<string, unknown>).kFactor
    if (!isKFactor(kFactor))
      return c.json({ error: 'K must be a whole number from 8 to 64.' }, 400)
    const db = c.get('db')
    const groupId = c.get('groupId')
    c.get('changes').push(
      pinLegacyK(db, groupId, await getKFactor(db, groupId)),
      db
        .prepare('UPDATE groups SET k_factor = ?, updated_at = ? WHERE id = ?')
        .bind(kFactor, Date.now(), groupId),
    )
    const tags = (await loadTags(db, groupId)).map((tag) => tag.id)
    return c.json({
      kFactor,
      players: await loadPlayers(db, groupId, tags),
    })
  })

  // ---- legacy saved rounds ------------------------------------------------

  /**
   * Saved rounds are per-device now. This read-only route exists so the owner
   * can import the snapshots that used to live in the account; nothing writes
   * rounds on the server any more.
   */
  app.get('/api/groups/:groupId/rounds', async (c) => {
    const result = await c
      .get('db')
      .prepare(
        'SELECT id, config, created_at FROM rounds WHERE group_id = ? ORDER BY created_at DESC, id DESC LIMIT 60',
      )
      .bind(c.get('groupId'))
      .all<RoundRow>()
    return c.json({
      rounds: result.results
        .map((row) => mapRound(row))
        .filter((round): round is NonNullable<typeof round> => round !== null),
    })
  })

  app.notFound((c) =>
    c.req.path === '/api' || c.req.path.startsWith('/api/')
      ? c.json({ error: 'Endpoint not found.' }, 404)
      : c.env.ASSETS
        ? c.env.ASSETS.fetch(c.req.raw)
        : c.text('Not found', 404),
  )
  app.onError((_error, c) =>
    c.json({ error: 'Something went wrong. Please try again.' }, 500),
  )
  return app
}

type InviteRow = { id: string; group_id: string; role: string; name: string }

/** Looks up a live invite by the hash of its token. */
async function loadInvite(
  db: Database,
  token: string,
): Promise<{
  id: string
  groupId: string
  name: string
  role: 'editor' | 'viewer'
} | null> {
  if (!token || token.length > 128) return null
  const row = await db
    .prepare(
      `SELECT i.id, i.group_id, i.role, g.name FROM group_invites i
       JOIN groups g ON g.id = i.group_id
       WHERE i.token_hash = ? AND i.revoked_at IS NULL AND g.deleted_at IS NULL
         AND (i.expires_at IS NULL OR i.expires_at > ?)`,
    )
    .bind(await hashInviteToken(token), Date.now())
    .first<InviteRow>()
  if (!row) return null
  return {
    id: row.id,
    groupId: row.group_id,
    name: row.name,
    role: row.role === 'editor' ? 'editor' : 'viewer',
  }
}

export type { MemberRow, GroupRole }
