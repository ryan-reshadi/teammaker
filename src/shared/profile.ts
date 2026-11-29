import type {
  MatchEventView,
  MatchPlayerResult,
  RatingEvent,
  RatingEventView,
  RatingOutcome,
} from './elo'
import type { GroupTag } from './types'

/**
 * Pure profile maths, like `elo.ts` and `history.ts`: no React, no DOM, no
 * database. A player's profile is one walk of the ordered match log on top of a
 * compact summary of whatever the log no longer holds. A squash produces that
 * summary with the same walk, so there is only one set of rules to keep right.
 */

/** Recent matches the panel lists. */
const RECENT_LIMIT = 25
/** Results kept for the form strip. */
const FORM_LIMIT = 10
/** A duo needs this many matches together before it can be "best". */
const DUO_MIN_MATCHES = 3
const MOST_TEAMMATES = 3
const MOST_RIVALS = 3

const PROFILE_BASELINE_VERSION = 1

export type ProfileForm = 'W' | 'L'

/** The biggest rating swing a player has taken, kept across a squash. */
export type ProfileMark = {
  eventId: string
  at: number
  label: string
  delta: number
}

export type ProfileTeammate = {
  playerId: string
  name: string
  /** The handle to show beside the name, or '' when they have none. */
  username: string
  matches: number
  wins: number
  winRate: number
  lastAt: number
  /** True while the player is still on the live roster. */
  active: boolean
}

export type ProfileRival = {
  playerId: string
  name: string
  username: string
  /** Matches where the two were on different teams. */
  matches: number
  /** Those matches the player's team won, and lost. */
  winsFor: number
  winsAgainst: number
  /** Two-team matches only, where "1v1" is literal. */
  duels: number
  duelWins: number
  damageFor: number
  damageAgainst: number
  lastAt: number
  active: boolean
}

type TeammateTally = { name: string; matches: number; wins: number; lastAt: number }

type RivalTally = {
  name: string
  matches: number
  winsFor: number
  winsAgainst: number
  duels: number
  duelWins: number
  damageFor: number
  damageAgainst: number
  lastAt: number
}

/**
 * Everything a profile needs from matches that a squash folded away. Stored as
 * JSON per player per group, and continued by the next cut.
 */
export type ProfileBaseline = {
  version: typeof PROFILE_BASELINE_VERSION
  /** Rated matches only; adjustments never count here. */
  matches: number
  wins: number
  /**
   * Sum of each match's share of the player's own team's damage; divide by
   * `teamShareMatches`. A match where the player was alone on their team is
   * left out, because 100% of one player says nothing about contribution.
   */
  teamShare: number
  /** Matches that contributed a team-damage share. */
  teamShareMatches: number
  peak: number | null
  low: number | null
  lastElo: number | null
  lastAt: number | null
  /** Signed run at the end of the summary: positive is a win streak. */
  streak: number
  longestWin: number
  longestLoss: number
  bestWin: ProfileMark | null
  worstLoss: ProfileMark | null
  form: ProfileForm[]
  teammates: Record<string, TeammateTally>
  rivals: Record<string, RivalTally>
  /** Events this summary has folded in, so the panel can explain coverage. */
  foldedEvents: number
}

export type ProfileStats = {
  matches: number
  wins: number
  losses: number
  winRate: number
  streak: number
  longestWin: number
  longestLoss: number
  form: ProfileForm[]
  currentElo: number
  peakElo: number
  lowElo: number
  /** Mean share of the player's own team's damage, teammate matches only. */
  avgTeamShare: number
  /** Matches that contributed a team-damage share; 0 means none did. */
  teamShareMatches: number
  bestWin: ProfileMark | null
  worstLoss: ProfileMark | null
}

export type ProfileMatchEntry = {
  id: string
  at: number
  kind: 'match' | 'adjust'
  label: string
  won?: boolean
  damage?: number
  delta: number
  eloBefore: number
  eloAfter: number
}

export type ProfileEloPoint = { at: number; elo: number }

export type ProfileCoverage = {
  /** Matches still in the log. */
  logMatches: number
  /** Events folded into the stored summary. */
  foldedEvents: number
  /** Everything the group's squash record says has gone. */
  squashedRemoved: number
}

export type PlayerProfile = {
  stats: ProfileStats
  eloSeries: ProfileEloPoint[]
  recent: ProfileMatchEntry[]
  teammates: {
    mostCommon: ProfileTeammate[]
    leastCommon: ProfileTeammate | null
    bestDuo: ProfileTeammate | null
  }
  rivals: {
    /** Strongest rivalries first; `[0]` is the biggest. */
    top: ProfileRival[]
    toughest: ProfileRival | null
    favourite: ProfileRival | null
  }
  coverage: ProfileCoverage
}

export type ProfilePlayer = {
  id: string
  name: string
  username: string
  elo: number
  skill: number
  tags: string[]
  archived: boolean
  joinedAt: number
}

/** Everything the profile panel draws. */
export type PlayerProfileResponse = PlayerProfile & {
  player: ProfilePlayer
  /** The group's tag catalogue, for labels. */
  tags: GroupTag[]
}

export type ProfileInput = {
  playerId: string
  /** The kept log, in any order; it is sorted here. */
  events: RatingEventView[]
  /** The folded past, when a squash has happened. */
  baseline?: ProfileBaseline | null
  currentElo: number
  /** Live roster, so a removed teammate is not called "least common". */
  rosterIds?: readonly string[]
  /** Handles by player id, archived players included. */
  usernames?: Readonly<Record<string, string>>
  squashed?: { removed: number } | null
}

function emptyBaseline(): ProfileBaseline {
  return {
    version: PROFILE_BASELINE_VERSION,
    matches: 0,
    wins: 0,
    teamShare: 0,
    teamShareMatches: 0,
    peak: null,
    low: null,
    lastElo: null,
    lastAt: null,
    streak: 0,
    longestWin: 0,
    longestLoss: 0,
    bestWin: null,
    worstLoss: null,
    form: [],
    teammates: {},
    rivals: {},
    foldedEvents: 0,
  }
}

const finite = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback

const count = (value: unknown): number => Math.max(0, finite(value))

const readMark = (value: unknown): ProfileMark | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (
    typeof record.eventId !== 'string' ||
    typeof record.label !== 'string' ||
    typeof record.delta !== 'number'
  )
    return null
  return {
    eventId: record.eventId,
    at: count(record.at),
    label: record.label,
    delta: finite(record.delta),
  }
}

const readTallies = <T>(
  value: unknown,
  read: (record: Record<string, unknown>) => T | null,
): Record<string, T> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: Record<string, T> = {}
  for (const [id, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue
    const tally = read(entry as Record<string, unknown>)
    if (tally) out[id] = tally
  }
  return out
}

const readTeammate = (record: Record<string, unknown>): TeammateTally | null => {
  if (typeof record.name !== 'string') return null
  return {
    name: record.name,
    matches: count(record.matches),
    wins: count(record.wins),
    lastAt: count(record.lastAt),
  }
}

const readRival = (record: Record<string, unknown>): RivalTally | null => {
  if (typeof record.name !== 'string') return null
  return {
    name: record.name,
    matches: count(record.matches),
    winsFor: count(record.winsFor),
    winsAgainst: count(record.winsAgainst),
    duels: count(record.duels),
    duelWins: count(record.duelWins),
    damageFor: count(record.damageFor),
    damageAgainst: count(record.damageAgainst),
    lastAt: count(record.lastAt),
  }
}

/**
 * A baseline read back from storage. Anything written before profiles existed,
 * or by a newer version, is treated as absent rather than trusted.
 */
export function normalizeBaseline(value: unknown): ProfileBaseline | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (record.version !== PROFILE_BASELINE_VERSION) return null
  const optionalElo = (elo: unknown): number | null =>
    typeof elo === 'number' && Number.isFinite(elo) ? elo : null
  return {
    version: PROFILE_BASELINE_VERSION,
    matches: count(record.matches),
    wins: count(record.wins),
    // A summary written before team shares existed has neither field, so the
    // average starts from whatever matches the log still holds.
    teamShare: count(record.teamShare),
    teamShareMatches: count(record.teamShareMatches),
    peak: optionalElo(record.peak),
    low: optionalElo(record.low),
    lastElo: optionalElo(record.lastElo),
    lastAt: optionalElo(record.lastAt),
    streak: finite(record.streak),
    longestWin: count(record.longestWin),
    longestLoss: count(record.longestLoss),
    bestWin: readMark(record.bestWin),
    worstLoss: readMark(record.worstLoss),
    form: Array.isArray(record.form)
      ? record.form
          .filter((entry): entry is ProfileForm => entry === 'W' || entry === 'L')
          .slice(-FORM_LIMIT)
      : [],
    teammates: readTallies(record.teammates, readTeammate),
    rivals: readTallies(record.rivals, readRival),
    foldedEvents: count(record.foldedEvents),
  }
}

const copyBaseline = (baseline: ProfileBaseline): ProfileBaseline => ({
  ...baseline,
  form: [...baseline.form],
  teammates: Object.fromEntries(
    Object.entries(baseline.teammates).map(([id, tally]) => [id, { ...tally }]),
  ),
  rivals: Object.fromEntries(
    Object.entries(baseline.rivals).map(([id, tally]) => [id, { ...tally }]),
  ),
})

const findPlayer = (
  event: MatchEventView,
  playerId: string,
): { teamIndex: number; player: MatchPlayerResult } | null => {
  for (let teamIndex = 0; teamIndex < event.teams.length; teamIndex += 1) {
    const team = event.teams[teamIndex]
    if (!team) continue
    for (const player of team.players)
      if (player.tracked && player.id === playerId) return { teamIndex, player }
  }
  return null
}

type Accumulated = {
  baseline: ProfileBaseline
  series: ProfileEloPoint[]
  recent: ProfileMatchEntry[]
}

/** Walks the log once, on top of a seed, updating every tally in place. */
function accumulate(
  playerId: string,
  events: RatingEventView[],
  seed: ProfileBaseline | null,
): Accumulated {
  const baseline = seed ? copyBaseline(seed) : emptyBaseline()
  const series: ProfileEloPoint[] = []
  const recent: ProfileMatchEntry[] = []
  let started = baseline.lastElo !== null
  if (started) series.push({ at: baseline.lastAt ?? 0, elo: baseline.lastElo! })

  const recordElo = (at: number, before: number, after: number) => {
    if (!started) {
      series.push({ at, elo: before })
      started = true
    }
    baseline.peak =
      baseline.peak === null ? before : Math.max(baseline.peak, before, after)
    baseline.low =
      baseline.low === null ? before : Math.min(baseline.low, before, after)
    baseline.lastElo = after
    baseline.lastAt = at
    series.push({ at, elo: after })
  }

  const ordered = [...events].sort(
    (a, b) =>
      a.position - b.position ||
      a.createdAt - b.createdAt ||
      a.id.localeCompare(b.id),
  )

  for (const event of ordered) {
    if (event.kind === 'adjust') {
      if (event.playerId !== playerId) continue
      recordElo(event.createdAt, event.eloBefore, event.eloAfter)
      recent.push({
        id: event.id,
        at: event.createdAt,
        kind: 'adjust',
        label: event.reason || 'Manual rating',
        delta: event.delta,
        eloBefore: event.eloBefore,
        eloAfter: event.eloAfter,
      })
      continue
    }

    const found = findPlayer(event, playerId)
    if (!found) continue
    const { teamIndex, player } = found
    const won = teamIndex === event.winner
    const team = event.teams[teamIndex]
    const teamDamage = team
      ? team.players.reduce((sum, entry) => sum + entry.damage, 0)
      : 0

    baseline.matches += 1
    if (won) baseline.wins += 1
    // A lone player always holds 100% of their team's damage, which says
    // nothing about how much they contributed, so that match is not counted.
    if (team && team.players.length > 1 && teamDamage > 0) {
      baseline.teamShare += player.damage / teamDamage
      baseline.teamShareMatches += 1
    }
    baseline.streak = won
      ? Math.max(1, baseline.streak + 1)
      : Math.min(-1, baseline.streak - 1)
    if (baseline.streak > 0)
      baseline.longestWin = Math.max(baseline.longestWin, baseline.streak)
    else baseline.longestLoss = Math.max(baseline.longestLoss, -baseline.streak)
    baseline.form.push(won ? 'W' : 'L')
    if (baseline.form.length > FORM_LIMIT)
      baseline.form.splice(0, baseline.form.length - FORM_LIMIT)

    const mark: ProfileMark = {
      eventId: event.id,
      at: event.createdAt,
      label: event.label || 'Match',
      delta: player.delta,
    }
    if (won && (!baseline.bestWin || mark.delta > baseline.bestWin.delta))
      baseline.bestWin = mark
    if (!won && (!baseline.worstLoss || mark.delta < baseline.worstLoss.delta))
      baseline.worstLoss = mark

    event.teams.forEach((team, index) => {
      for (const other of team.players) {
        // A random has no stable identity, so it can never be a teammate or a
        // rival in the record.
        if (!other.tracked || !other.id || other.id === playerId) continue
        if (index === teamIndex) {
          const tally = (baseline.teammates[other.id] ??= {
            name: other.name,
            matches: 0,
            wins: 0,
            lastAt: 0,
          })
          tally.name = other.name
          tally.matches += 1
          if (won) tally.wins += 1
          tally.lastAt = Math.max(tally.lastAt, event.createdAt)
          continue
        }
        const tally = (baseline.rivals[other.id] ??= {
          name: other.name,
          matches: 0,
          winsFor: 0,
          winsAgainst: 0,
          duels: 0,
          duelWins: 0,
          damageFor: 0,
          damageAgainst: 0,
          lastAt: 0,
        })
        tally.name = other.name
        tally.matches += 1
        if (won) tally.winsFor += 1
        else tally.winsAgainst += 1
        if (event.teams.length === 2) {
          tally.duels += 1
          if (won) tally.duelWins += 1
        }
        tally.damageFor += player.damage
        tally.damageAgainst += other.damage
        tally.lastAt = Math.max(tally.lastAt, event.createdAt)
      }
    })

    recordElo(event.createdAt, player.eloBefore, player.eloAfter)
    recent.push({
      id: event.id,
      at: event.createdAt,
      kind: 'match',
      label: event.label || 'Match',
      won,
      damage: player.damage,
      delta: player.delta,
      eloBefore: player.eloBefore,
      eloAfter: player.eloAfter,
    })
  }

  return { baseline, series, recent }
}

/**
 * Folds a removed prefix into a player's stored summary: the same walk a profile
 * makes, seeded with what earlier cuts left behind. A streak spanning the cut
 * keeps growing, and every total simply adds up.
 */
export function foldProfile(
  events: RatingEventView[],
  playerId: string,
  existing: ProfileBaseline | null,
): ProfileBaseline {
  const baseline = accumulate(playerId, events, existing).baseline
  baseline.foldedEvents += events.length
  return baseline
}

const percent = (wins: number, matches: number): number =>
  matches > 0 ? wins / matches : 0

/** Ranks by each key in turn, highest first, then alphabetically. */
const rank = <T extends { name: string }>(
  a: T,
  b: T,
  ...keys: ((entry: T) => number)[]
): number => {
  for (const key of keys) {
    const gap = key(b) - key(a)
    if (gap !== 0) return gap
  }
  return a.name.localeCompare(b.name)
}

/**
 * What the profile panel shows for one player: the folded summary plus the kept
 * log, selected into the handful of rankings a profile needs.
 */
export function deriveProfile(input: ProfileInput): PlayerProfile {
  const { baseline, series, recent } = accumulate(
    input.playerId,
    input.events,
    normalizeBaseline(input.baseline ?? null),
  )
  const { matches, wins } = baseline
  const currentElo = input.currentElo
  const peakElo =
    baseline.peak === null ? currentElo : Math.max(baseline.peak, currentElo)
  const lowElo =
    baseline.low === null ? currentElo : Math.min(baseline.low, currentElo)

  const last = series[series.length - 1]
  if (!last) series.push({ at: baseline.lastAt ?? 0, elo: currentElo })
  else if (last.elo !== currentElo)
    series.push({ at: Math.max(last.at, baseline.lastAt ?? 0), elo: currentElo })

  const roster = input.rosterIds ? new Set(input.rosterIds) : null
  const isActive = (id: string) => (roster ? roster.has(id) : true)

  /** Most matches first, then more wins, then by name: the "least" is last. */
  const teammates: ProfileTeammate[] = Object.entries(baseline.teammates)
    .map(([playerId, tally]) => ({
      playerId,
      name: tally.name,
      username: input.usernames?.[playerId] ?? '',
      matches: tally.matches,
      wins: tally.wins,
      winRate: percent(tally.wins, tally.matches),
      lastAt: tally.lastAt,
      active: isActive(playerId),
    }))
    .sort((a, b) => rank(a, b, (entry) => entry.matches, (entry) => entry.wins))
  const teammatePool = teammates.filter((entry) => entry.active)
  // With a single teammate there is no "least common" worth naming.
  const leastCommon =
    teammatePool.length > 1 ? teammatePool[teammatePool.length - 1]! : null
  const bestDuo =
    teammatePool
      .filter((entry) => entry.matches >= DUO_MIN_MATCHES)
      .sort((a, b) =>
        rank(a, b, (entry) => entry.winRate, (entry) => entry.matches),
      )[0] ?? null

  const rivals: ProfileRival[] = Object.entries(baseline.rivals)
    .map(([playerId, tally]) => ({
      playerId,
      name: tally.name,
      username: input.usernames?.[playerId] ?? '',
      matches: tally.matches,
      winsFor: tally.winsFor,
      winsAgainst: tally.winsAgainst,
      duels: tally.duels,
      duelWins: tally.duelWins,
      damageFor: tally.damageFor,
      damageAgainst: tally.damageAgainst,
      lastAt: tally.lastAt,
      active: isActive(playerId),
    }))
    .sort((a, b) =>
      rank(a, b, (entry) => entry.matches, (entry) => entry.winsAgainst),
    )
  const rivalPool = rivals.filter((entry) => entry.active)
  // The pool is already a copy, so sorting it leaves `top` in its own order.
  const toughest =
    rivalPool.sort((a, b) =>
      rank(a, b, (entry) => entry.winsAgainst, (entry) => entry.matches),
    )[0] ?? null
  const favourite =
    rivalPool.sort((a, b) =>
      rank(a, b, (entry) => entry.winsFor, (entry) => entry.matches),
    )[0] ?? null

  return {
    stats: {
      matches,
      wins,
      losses: Math.max(0, matches - wins),
      winRate: percent(wins, matches),
      streak: baseline.streak,
      longestWin: baseline.longestWin,
      longestLoss: baseline.longestLoss,
      form: baseline.form.slice(-FORM_LIMIT),
      currentElo,
      peakElo,
      lowElo,
      avgTeamShare:
        baseline.teamShareMatches > 0
          ? baseline.teamShare / baseline.teamShareMatches
          : 0,
      teamShareMatches: baseline.teamShareMatches,
      bestWin: baseline.bestWin,
      worstLoss: baseline.worstLoss,
    },
    eloSeries: series,
    recent: recent.slice(-RECENT_LIMIT).reverse(),
    teammates: {
      mostCommon: teammates.slice(0, MOST_TEAMMATES),
      leastCommon,
      bestDuo,
    },
    rivals: {
      top: rivals.slice(0, MOST_RIVALS),
      toughest,
      favourite,
    },
    coverage: {
      logMatches: input.events.filter((event) => event.kind === 'match').length,
      foldedEvents: baseline.foldedEvents,
      squashedRemoved: input.squashed?.removed ?? 0,
    },
  }
}

/**
 * The match log as the client sees it, rebuilt from a replay instead of the
 * stored `rating_results` rows. A squash uses it to summarise the events it is
 * about to delete, using the very outcomes it already computed for the anchors.
 */
export function viewsFromOutcomes(
  events: RatingEvent[],
  outcomes: ReadonlyMap<string, RatingOutcome>,
): RatingEventView[] {
  return events.map((event): RatingEventView => {
    const outcome = outcomes.get(event.id)
    if (event.kind === 'adjust') {
      const result = outcome?.kind === 'adjust' ? outcome.result : null
      return {
        id: event.id,
        kind: 'adjust',
        position: event.position,
        createdAt: event.createdAt,
        updatedAt: event.updatedAt,
        playerId: event.payload.playerId,
        name: '',
        reason: event.payload.reason,
        eloBefore: result?.eloBefore ?? event.payload.elo,
        eloAfter: result?.eloAfter ?? event.payload.elo,
        delta: result === null ? 0 : result.eloAfter - result.eloBefore,
      }
    }
    const match = outcome?.kind === 'match' ? outcome.result : null
    return {
      id: event.id,
      kind: 'match',
      position: event.position,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
      label: event.payload.label,
      winner: event.payload.winner,
      teams: event.payload.teams.map((team, teamIndex) => ({
        players: team.players.map((player, slot) => {
          const result = match?.teams[teamIndex]?.players[slot]
          return {
            id: player.tracked ? player.id : null,
            name: result?.name ?? player.name,
            damage: player.damage,
            tracked: player.tracked,
            elo: result?.elo ?? 0,
            eloBefore: result?.eloBefore ?? 0,
            eloAfter: result?.eloAfter ?? 0,
            delta: result?.delta ?? 0,
            breakdown: result?.breakdown,
          }
        }),
      })),
    }
  })
}
