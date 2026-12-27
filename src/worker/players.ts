import { clampElo, skillFromElo } from '../shared/elo'
import { normalizeTags } from '../shared/roles'
import { cleanText } from '../shared/text'
import type { Player } from '../shared/types'
import { MAX_TAGS } from './groups'
import type { Database, Statement } from './db'

export const ROSTER_LIMIT = 200
export const MAX_BATCH = 50
const MAX_USERNAME = 32

export const readName = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const name = cleanText(value.trim())
  return name.length >= 1 && name.length <= 40 ? name : null
}

/** An optional handle: empty clears it, absent leaves it as it is. */
export const readUsername = (value: unknown): string | null => {
  if (typeof value !== 'string') return null
  const username = cleanText(value.trim())
  return username.length <= MAX_USERNAME && !/[\u0000-\u001f\u007f]/.test(username)
    ? username
    : null
}

export const readSkill = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 10
    ? value
    : null

export const readElo = (value: unknown): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 100 && value <= 1000
    ? value
    : null

/** Absent tags mean none; unknown ids are rejected rather than dropped. */
export const readTags = (
  value: unknown,
  allowed: readonly string[],
): string[] | null => {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > MAX_TAGS) return null
  for (const item of value)
    if (typeof item !== 'string' || !allowed.includes(item)) return null
  return normalizeTags(value, allowed)
}

export type Draft = {
  name: string
  username: string
  skill: number
  startingElo?: number
  tags: string[]
}

export function readDrafts(
  body: unknown,
  allowedTags: readonly string[],
): Draft[] | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const record = body as Record<string, unknown>
  const list = 'players' in record ? record.players : [record]
  if (!Array.isArray(list) || list.length === 0 || list.length > MAX_BATCH)
    return null
  const drafts: Draft[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null
    const entry = item as Record<string, unknown>
    if (
      Object.keys(entry).some(
        (key) =>
          key !== 'name' && key !== 'username' && key !== 'skill' &&
          key !== 'tags' && key !== 'startingElo',
      )
    )
      return null
    const name = readName(entry.name)
    const username =
      entry.username === undefined ? '' : readUsername(entry.username)
    const skill = readSkill(entry.skill)
    const tags = readTags(entry.tags, allowedTags)
    if (!name || username === null || skill === null || !tags) return null
    const startingElo = entry.startingElo === undefined ? skill * 100 : readElo(entry.startingElo)
    if (startingElo === null || skillFromElo(startingElo) !== skill) return null
    drafts.push({ name, username, skill, tags, startingElo })
  }
  return drafts
}

/**
 * The one insert shared by the roster route and public joining, so a new player
 * is validated and stored the same way everywhere. `eloFor` chooses the starting
 * rating. A device import can carry exact Elo, public joins use the group average.
 */
export function playerStatements(
  db: Database,
  groupId: string,
  sub: string,
  drafts: Draft[],
  at: number,
  eloFor: (draft: Draft, index: number) => number = (draft) =>
    draft.startingElo ?? clampElo(draft.skill * 100),
): { players: Player[]; statements: Statement[] } {
  const players: Player[] = drafts.map((draft, index) => {
    const elo = clampElo(eloFor(draft, index))
    return {
      id: crypto.randomUUID(),
      name: draft.name,
      username: draft.username,
      skill: skillFromElo(elo),
      elo,
      tags: draft.tags,
      createdAt: at + index,
      updatedAt: at + index,
    }
  })
  const statements = players.map((player) =>
    db
      .prepare(
        'INSERT INTO players (id, owner_sub, group_id, name, username, skill, elo, base_elo, tags, sitting_out, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)',
      )
      .bind(
        player.id,
        sub,
        groupId,
        player.name,
        player.username ?? '',
        player.skill,
        player.elo,
        player.elo,
        JSON.stringify(player.tags),
        player.createdAt,
        player.updatedAt,
      ),
  )
  return { players, statements }
}
