import { tagLabel } from '../shared/roles'
import type { GroupTag, Player } from '../shared/types'

const VIEW_KEY = 'teammaker.rosterView.v1'

export const ROSTER_FIELDS = [
  'username',
  'emails',
  'elo',
  'rank',
  'tags',
  'team',
  'sitOut',
] as const

export type RosterField = (typeof ROSTER_FIELDS)[number]

export const FIELD_LABELS: Record<RosterField, string> = {
  username: 'Username',
  emails: 'Emails',
  elo: 'Elo',
  rank: 'Rank',
  tags: 'Tags',
  team: 'Team',
  sitOut: 'Sit out',
}

export type RosterDensity = 'compact' | 'comfortable'
export type RosterSort = 'rank' | 'elo' | 'name' | 'custom'

export const SORT_LABELS: Record<RosterSort, string> = {
  rank: 'Rank',
  elo: 'Elo',
  name: 'Name',
  custom: 'Custom order',
}

/** The sidebar's session-only narrowing: it never hides players on reload. */
export type RosterFilter = {
  /** Free text matched against name, username, emails and tag labels. */
  query: string
  /** Tag ids; a player matches when they carry any selected tag. */
  tagIds: string[]
  /** Only players sitting out of this round on this device. */
  sittingOnly: boolean
}

export const EMPTY_FILTER: RosterFilter = {
  query: '',
  tagIds: [],
  sittingOnly: false,
}

export const filterActive = (filter: RosterFilter) =>
  Boolean(filter.query.trim()) ||
  filter.tagIds.length > 0 ||
  filter.sittingOnly

/** How many filters are on, for the clear button and the result count. */
export const activeFilterCount = (filter: RosterFilter) =>
  (filter.query.trim() ? 1 : 0) +
  filter.tagIds.length +
  (filter.sittingOnly ? 1 : 0)

export type RosterView = {
  fields: RosterField[]
  density: RosterDensity
  sort: RosterSort
  /** Player ids in the user's own order; reconciled whenever the roster moves. */
  order: string[]
}

const DEFAULT_VIEW: RosterView = {
  fields: [...ROSTER_FIELDS],
  density: 'comfortable',
  sort: 'rank',
  order: [],
}

function readAll(): Record<string, RosterView> {
  try {
    const raw = localStorage.getItem(VIEW_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : null
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, RosterView>)
      : {}
  } catch {
    return {}
  }
}

function writeAll(all: Record<string, RosterView>) {
  try {
    localStorage.setItem(VIEW_KEY, JSON.stringify(all))
  } catch {
    // Private browsing with no storage: the view still works this session.
  }
}

const isField = (value: unknown): value is RosterField =>
  typeof value === 'string' &&
  (ROSTER_FIELDS as readonly string[]).includes(value)

/** One group's grid preferences, with anything malformed falling back. */
export function readRosterView(groupId: string): RosterView {
  const stored = readAll()[groupId]
  if (!stored || typeof stored !== 'object') return { ...DEFAULT_VIEW }
  const fields = Array.isArray(stored.fields)
    ? ROSTER_FIELDS.filter((field) => stored.fields.includes(field))
    : [...ROSTER_FIELDS]
  return {
    fields,
    density: stored.density === 'compact' ? 'compact' : 'comfortable',
    sort:
      stored.sort === 'elo' ||
      stored.sort === 'name' ||
      stored.sort === 'custom'
        ? stored.sort
        : 'rank',
    order: Array.isArray(stored.order)
      ? [...new Set(stored.order.filter((id) => typeof id === 'string'))]
      : [],
  }
}

export function writeRosterView(groupId: string, view: RosterView) {
  const all = readAll()
  all[groupId] = {
    ...view,
    fields: ROSTER_FIELDS.filter((field) => view.fields.includes(field)),
  }
  writeAll(all)
}

/**
 * The sidebar only owns sort and the custom order; the full roster owns which
 * details and density a group shows. Writing just these two keeps a reorder
 * from wiping field choices made in the other view.
 */
export function writeRosterSort(
  groupId: string,
  sort: RosterSort,
  order: string[],
) {
  writeRosterView(groupId, { ...readRosterView(groupId), sort, order })
}

/**
 * Keep the user's order for players still on the roster and append anyone new
 * in the order the roster gave them, so a saved grid never loses a card.
 */
export function reconcileOrder(order: string[], playerIds: string[]): string[] {
  const present = new Set(playerIds)
  const next: string[] = []
  const seen = new Set<string>()
  for (const id of order)
    if (present.has(id) && !seen.has(id)) {
      next.push(id)
      seen.add(id)
    }
  for (const id of playerIds)
    if (!seen.has(id)) {
      next.push(id)
      seen.add(id)
    }
  return next
}

/** Resolve a group's saved order into players, appending anyone new. */
export function orderPlayers(
  players: Player[],
  view: RosterView,
  rankById: Map<string, number>,
): Player[] {
  if (view.sort === 'custom') {
    const byId = new Map(players.map((player) => [player.id, player]))
    return reconcileOrder(
      view.order,
      players.map((player) => player.id),
    )
      .map((id) => byId.get(id))
      .filter((player): player is Player => Boolean(player))
  }
  const next = [...players]
  if (view.sort === 'name')
    next.sort((a, b) =>
      a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }),
    )
  else if (view.sort === 'elo')
    next.sort((a, b) => b.elo - a.elo || a.name.localeCompare(b.name))
  else
    next.sort(
      (a, b) =>
        (rankById.get(a.id) ?? 0) - (rankById.get(b.id) ?? 0) ||
        a.name.localeCompare(b.name),
    )
  return next
}

/**
 * Narrow an already-ordered roster. Every word of the query has to match
 * somewhere on the player, so "ada healer" finds one person rather than every
 * person with either word; selected tags are ORed so two mains can be shown
 * together.
 */
export function filterPlayers(
  players: Player[],
  filter: RosterFilter,
  context: { tags: GroupTag[]; sitOutIds: string[] },
): Player[] {
  const terms = filter.query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const wanted = new Set(filter.tagIds)
  if (terms.length === 0 && wanted.size === 0 && !filter.sittingOnly)
    return players
  const sitting = new Set(context.sitOutIds)
  return players.filter((player) => {
    if (filter.sittingOnly && !sitting.has(player.id)) return false
    if (wanted.size > 0 && !player.tags.some((tag) => wanted.has(tag)))
      return false
    if (terms.length === 0) return true
    const haystack = [
      player.name,
      player.username ?? '',
      ...(player.emails ?? []),
      ...player.tags.map((tag) => tagLabel(context.tags, tag)),
    ]
      .join(' ')
      .toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}
