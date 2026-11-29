import { skillFromElo, type RatingEventView } from '../shared/elo'
import {
  deriveProfile,
  foldProfile,
  normalizeBaseline,
  type PlayerProfileResponse,
  type ProfileBaseline,
} from '../shared/profile'
import { parseTags, type Database, type Statement } from './db'
import { loadTags } from './groups'

type ProfilePlayerRow = {
  id: string
  name: string
  username: string
  elo: number
  tags: string
  created_at: number
  deleted_at: number | null
}

const readStats = (value: string): ProfileBaseline | null => {
  try {
    return normalizeBaseline(JSON.parse(value))
  } catch {
    // A corrupt summary is ignored rather than failing the whole profile.
    return null
  }
}

async function loadProfileBaseline(
  db: Database,
  groupId: string,
  playerId: string,
): Promise<ProfileBaseline | null> {
  const row = await db
    .prepare(
      'SELECT stats FROM group_player_profiles WHERE group_id = ? AND player_id = ?',
    )
    .bind(groupId, playerId)
    .first<{ stats: string }>()
  return row ? readStats(row.stats) : null
}

/**
 * One player's profile for the group: the live row, the group's tags, and the
 * derivation over the folded summary plus the kept log. Archived players are
 * still reachable, because a rival from last month may since have been removed.
 */
export async function loadPlayerProfile(
  db: Database,
  groupId: string,
  playerId: string,
  events: RatingEventView[],
  squashed: { removed: number } | null,
): Promise<PlayerProfileResponse | null> {
  const player = await db
    .prepare(
      'SELECT id, name, username, elo, tags, created_at, deleted_at FROM players WHERE id = ? AND group_id = ?',
    )
    .bind(playerId, groupId)
    .first<ProfilePlayerRow>()
  if (!player) return null

  const [tags, roster, baseline] = await Promise.all([
    loadTags(db, groupId),
    db
      .prepare(
        'SELECT id FROM players WHERE group_id = ? AND deleted_at IS NULL',
      )
      .bind(groupId)
      .all<{ id: string }>(),
    loadProfileBaseline(db, groupId, playerId),
  ])

  return {
    player: {
      id: player.id,
      name: player.name,
      username: player.username ?? '',
      elo: player.elo,
      skill: skillFromElo(player.elo),
      tags: parseTags(player.tags, tags.map((tag) => tag.id)),
      archived: Boolean(player.deleted_at),
      joinedAt: player.created_at,
    },
    tags,
    ...deriveProfile({
      playerId,
      events,
      baseline,
      currentElo: player.elo,
      rosterIds: roster.results.map((row) => row.id),
      squashed,
    }),
  }
}

/**
 * Summarises the events a squash is about to delete, continuing each player's
 * summary. The statements join the squash's own batch, so a cut and its
 * summaries land together (or not at all) and no rating ever moves.
 */
export async function foldProfileBaselines(
  db: Database,
  groupId: string,
  events: RatingEventView[],
  at: number,
): Promise<Statement[]> {
  if (events.length === 0) return []

  const existing = await db
    .prepare(
      'SELECT player_id, stats FROM group_player_profiles WHERE group_id = ?',
    )
    .bind(groupId)
    .all<{ player_id: string; stats: string }>()
  const known = new Map(
    existing.results.map((row) => [row.player_id, readStats(row.stats)]),
  )

  // Every player the removed prefix touched, including archived rows and
  // players who only adjusted their rating.
  const ids = new Set<string>()
  for (const event of events) {
    if (event.kind === 'adjust') {
      ids.add(event.playerId)
      continue
    }
    for (const team of event.teams)
      for (const player of team.players)
        if (player.tracked && player.id) ids.add(player.id)
  }

  return [...ids].map((id) =>
    db
      .prepare(
        `INSERT INTO group_player_profiles (group_id, player_id, stats, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(group_id, player_id)
         DO UPDATE SET stats = excluded.stats, updated_at = excluded.updated_at`,
      )
      .bind(
        groupId,
        id,
        JSON.stringify(foldProfile(events, id, known.get(id) ?? null)),
        at,
      ),
  )
}
