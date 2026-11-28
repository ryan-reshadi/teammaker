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
 * database. A player's profile is derived from the ordered match log they
 * already receive, on top of a compact summary of whatever the log no longer
 * holds (see `mergeBaseline` and the worker's squash fold).
 */

/** Recent matches the panel lists. */
const RECENT_LIMIT = 25
/** Results kept for the form strip. */
const FORM_LIMIT = 10
/** A duo needs this many matches together before it can be "best". */
const DUO_MIN_MATCHES = 3
const MOST_TEAMMATES = 3
const MOST_RIVALS = 3

export const PROFILE_BASELINE_VERSION = 1

export type ProfileForm = 'W' | 'L'

/** The biggest rating swing a player has taken, kept across a squash. */
export type ProfileMark = {
  eventId: string
  at: number
  label: string
  delta: number
  eloBefore: number
  eloAfter: number
}

export type ProfileTeammate = {
  playerId: string
  name: string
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
 * JSON per player per group; merged forward on every cut.
 */
export type ProfileBaseline = {
  version: 1
  /** Rated matches only; adjustments never count here. */
  matches: number
  wins: number
  damage: number
  /** Sum of each match's share of the lobby damage; divide by `matches`. */
  share: number
  peak: number | null
  low: number | null
  lastElo: number | null
  lastAt: number | null
  /** Signed run at the end of the summary: positive is a win streak. */
  streak: number
  /** Signed run at the very beginning of the summary, used when merging. */
  openingStreak: number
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
  avgDamage: number
  avgShare: number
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
  teams?: number
  teamSize?: number
}

export type ProfileEloPoint = { at: number; elo: number }

export type ProfileCoverage = {
  /** Matches still in the log. */
  logMatches: number
  /** Events folded into the stored summary. */
  foldedEvents: number
  /** Everything the group's squash record says has gone. */
  squashedRemoved: number
  squashedAt: number | null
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
    biggest: ProfileRival | null
    toughest: ProfileRival | null
    favourite: ProfileRival | null
    top: ProfileRival[]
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
  emails: string[]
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
  squashed?: { removed: number; at: number } | null
  recentLimit?: number
}

export function emptyProfileBaseline(): ProfileBaseline {
  return {
    version: PROFILE_BASELINE_VERSION,
    matches: 0,
    wins: 0,
    damage: 0,
    share: 0,
    peak: null,
    low: null,
    lastElo: null,
    lastAt: null,
    streak: 0,
    openingStreak: 0,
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

const readMark = (value: unknown): ProfileMark | null => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const record = value as Record<string, unknown>
  if (
    typeof record.eventId !== 'string' ||
    typeof record.label !== 'string' ||
    typeof record.delta !== 'number' ||
    typeof record.at !== 'number'
  )
    return null
  return {
    eventId: record.eventId,
    at: finite(record.at),
    label: record.label,
    delta: finite(record.delta),
    eloBefore: finite(record.eloBefore),
    eloAfter: finite(record.eloAfter),
  }
}

const readTallies = <T extends { name: string }>(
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
    matches: Math.max(0, finite(record.matches)),
    wins: Math.max(0, finite(record.wins)),
    lastAt: Math.max(0, finite(record.lastAt)),
  }
}

const readRival = (record: Record<string, unknown>): RivalTally | null => {
  if (typeof record.name !== 'string') return null
  return {
    name: record.name,
    matches: Math.max(0, finite(record.matches)),
    winsFor: Math.max(0, finite(record.winsFor)),
    winsAgainst: Math.max(0, finite(record.winsAgainst)),
    duels: Math.max(0, finite(record.duels)),
    duelWins: Math.max(0, finite(record.duelWins)),
    damageFor: Math.max(0, finite(record.damageFor)),
    damageAgainst: Math.max(0, finite(record.damageAgainst)),
    lastAt: Math.max(0, finite(record.lastAt)),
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
  const form = Array.isArray(record.form)
    ? record.form.filter((entry): entry is ProfileForm => entry === 'W' || entry === 'L')
    : []
  return {
    version: PROFILE_BASELINE_VERSION,
    matches: Math.max(0, finite(record.matches)),
    wins: Math.max(0, finite(record.wins)),
    damage: Math.max(0, finite(record.damage)),
    share: Math.max(0, finite(record.share)),
    peak: typeof record.peak === 'number' ? record.peak : null,
    low: typeof record.low === 'number' ? record.low : null,
    lastElo: typeof record.lastElo === 'number' ? record.lastElo : null,
    lastAt: typeof record.lastAt === 'number' ? record.lastAt : null,
    streak: finite(record.streak),
    openingStreak: finite(record.openingStreak),
    longestWin: Math.max(0, finite(record.longestWin)),
    longestLoss: Math.max(0, finite(record.longestLoss)),
    bestWin: readMark(record.bestWin),
    worstLoss: readMark(record.worstLoss),
    form: form.slice(-FORM_LIMIT),
    teammates: readTallies(record.teammates, readTeammate),
    rivals: readTallies(record.rivals, readRival),
    foldedEvents: Math.max(0, finite(record.foldedEvents)),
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

const maxOrNull = (a: number | null, b: number | null): number | null =>
  a === null ? b : b === null ? a : Math.max(a, b)

const minOrNull = (a: number | null, b: number | null): number | null =>
  a === null ? b : b === null ? a : Math.min(a, b)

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
  const baseline = seed ? copyBaseline(seed) : emptyProfileBaseline()
  const series: ProfileEloPoint[] = []
  const recent: ProfileMatchEntry[] = []
  if (baseline.lastElo !== null)
    series.push({ at: baseline.lastAt ?? 0, elo: baseline.lastElo })
  let started = baseline.lastElo !== null

  const recordElo = (at: number, before: number, after: number) => {
    if (!started) {
      series.push({ at, elo: before })
      baseline.peak = baseline.peak === null ? before : Math.max(baseline.peak, before)
      baseline.low = baseline.low === null ? before : Math.min(baseline.low, before)
      started = true
    }
    baseline.peak = baseline.peak === null ? before : Math.max(baseline.peak, before, after)
    baseline.low = baseline.low === null ? before : Math.min(baseline.low, before, after)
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
    const lobbyDamage = event.teams.reduce(
      (sum, team) =>
        sum + team.players.reduce((teamSum, entry) => teamSum + entry.damage, 0),
      0,
    )

    baseline.matches += 1
    if (won) baseline.wins += 1
    baseline.damage += player.damage
    if (lobbyDamage > 0) baseline.share += player.damage / lobbyDamage
    baseline.streak = won
      ? baseline.streak > 0
        ? baseline.streak + 1
        : 1
      : baseline.streak < 0
        ? baseline.streak - 1
        : -1
    if (baseline.matches === 1) baseline.openingStreak = baseline.streak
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
      eloBefore: player.eloBefore,
      eloAfter: player.eloAfter,
    }
    if (
      won &&
      (!baseline.bestWin || mark.delta > baseline.bestWin.delta)
    )
      baseline.bestWin = mark
    if (
      !won &&
      (!baseline.worstLoss || mark.delta < baseline.worstLoss.delta)
    )
      baseline.worstLoss = mark

    event.teams.forEach((team, index) => {
      for (const other of team.players) {
        // A random has no stable identity, so it can never be a teammate or a
        // rival in the record.
        if (!other.tracked || !other.id || other.id === playerId) continue
        if (index === teamIndex) {
          const tally = baseline.teammates[other.id] ?? {
            name: other.name,
            matches: 0,
            wins: 0,
            lastAt: 0,
          }
          tally.name = other.name
          tally.matches += 1
          if (won) tally.wins += 1
          tally.lastAt = Math.max(tally.lastAt, event.createdAt)
          baseline.teammates[other.id] = tally
          continue
        }
        const tally = baseline.rivals[other.id] ?? {
          name: other.name,
          matches: 0,
          winsFor: 0,
          winsAgainst: 0,
          duels: 0,
          duelWins: 0,
          damageFor: 0,
          damageAgainst: 0,
          lastAt: 0,
        }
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
        baseline.rivals[other.id] = tally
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
      teams: event.teams.length,
      teamSize: event.teams[teamIndex]?.players.length ?? 0,
    })
  }

  return { baseline, series, recent }
}

/**
 * The summary of one run of events on its own. The squash fold uses this, then
 * merges the result forward; `foldedEvents` is added by the caller.
 */
export function sliceProfile(
  events: RatingEventView[],
  playerId: string,
): ProfileBaseline {
  return accumulate(playerId, events, null).baseline
}

const mergeTallies = <T extends { name: string; matches: number; lastAt: number }>(
  before: Record<string, T>,
  after: Record<string, T>,
  merge: (previous: T, next: T) => T,
): Record<string, T> => {
  const merged: Record<string, T> = {}
  for (const [id, tally] of Object.entries(before)) merged[id] = { ...tally }
  for (const [id, tally] of Object.entries(after)) {
    const previous = merged[id]
    merged[id] = previous ? merge(previous, tally) : { ...tally }
  }
  return merged
}

const laterName = (previous: string, next: string): string =>
  next.trim() ? next : previous

/**
 * Folds a removed prefix into a player's stored summary.
 *
 * Counts and tallies add. The two runs of results join only where they actually
 * touch: the prefix's *opening* run meets the summary's *current* run, so a
 * streak that spans the cut keeps growing while any other run starts over.
 */
export function mergeBaseline(
  existing: ProfileBaseline | null,
  slice: ProfileBaseline,
): ProfileBaseline {
  const before = existing ? copyBaseline(existing) : emptyProfileBaseline()
  const next = copyBaseline(slice)
  const continuingWin =
    before.streak > 0 && next.openingStreak > 0
      ? before.streak + next.openingStreak
      : 0
  const continuingLoss =
    before.streak < 0 && next.openingStreak < 0
      ? -before.streak - next.openingStreak
      : 0
  const streak =
    next.matches === 0
      ? before.streak
      : before.matches === 0
        ? next.streak
        : continuingWin > 0 || continuingLoss > 0
          ? (continuingWin > 0 ? continuingWin : -continuingLoss)
          : next.streak

  return {
    version: PROFILE_BASELINE_VERSION,
    matches: before.matches + next.matches,
    wins: before.wins + next.wins,
    damage: before.damage + next.damage,
    share: before.share + next.share,
    peak: maxOrNull(before.peak, next.peak),
    low: minOrNull(before.low, next.low),
    lastElo: next.lastElo ?? before.lastElo,
    lastAt: next.lastAt ?? before.lastAt,
    streak,
    openingStreak:
      before.matches === 0 ? next.openingStreak : before.openingStreak,
    longestWin: Math.max(before.longestWin, next.longestWin, continuingWin),
    longestLoss: Math.max(before.longestLoss, next.longestLoss, continuingLoss),
    bestWin:
      !before.bestWin
        ? next.bestWin
        : !next.bestWin || before.bestWin.delta >= next.bestWin.delta
          ? before.bestWin
          : next.bestWin,
    worstLoss:
      !before.worstLoss
        ? next.worstLoss
        : !next.worstLoss || before.worstLoss.delta <= next.worstLoss.delta
          ? before.worstLoss
          : next.worstLoss,
    form: [...before.form, ...next.form].slice(-FORM_LIMIT),
    teammates: mergeTallies(before.teammates, next.teammates, (previous, entry) => ({
      name: laterName(previous.name, entry.name),
      matches: previous.matches + entry.matches,
      wins: previous.wins + entry.wins,
      lastAt: Math.max(previous.lastAt, entry.lastAt),
    })),
    rivals: mergeTallies(before.rivals, next.rivals, (previous, entry) => ({
      name: laterName(previous.name, entry.name),
      matches: previous.matches + entry.matches,
      winsFor: previous.winsFor + entry.winsFor,
      winsAgainst: previous.winsAgainst + entry.winsAgainst,
      duels: previous.duels + entry.duels,
      duelWins: previous.duelWins + entry.duelWins,
      damageFor: previous.damageFor + entry.damageFor,
      damageAgainst: previous.damageAgainst + entry.damageAgainst,
      lastAt: Math.max(previous.lastAt, entry.lastAt),
    })),
    foldedEvents: before.foldedEvents + next.foldedEvents,
  }
}

const percent = (wins: number, matches: number): number =>
  matches > 0 ? wins / matches : 0

/**
 * What the profile panel shows for one player: the folded summary plus the kept
 * log, selected into the handful of rankings a profile needs.
 */
export function deriveProfile(input: ProfileInput): PlayerProfile {
  const accumulated = accumulate(
    input.playerId,
    input.events,
    normalizeBaseline(input.baseline ?? null),
  )
  const baseline = accumulated.baseline
  const matches = baseline.matches
  const wins = baseline.wins
  const currentElo = input.currentElo
  const peakElo =
    baseline.peak === null ? currentElo : Math.max(baseline.peak, currentElo)
  const lowElo =
    baseline.low === null ? currentElo : Math.min(baseline.low, currentElo)

  const series = accumulated.series
  const last = series[series.length - 1]
  if (!last) series.push({ at: baseline.lastAt ?? 0, elo: currentElo })
  else if (last.elo !== currentElo)
    series.push({ at: Math.max(last.at, baseline.lastAt ?? 0), elo: currentElo })

  const roster = input.rosterIds ? new Set(input.rosterIds) : null
  const active = (id: string) => (roster ? roster.has(id) : true)

  const teammates: ProfileTeammate[] = Object.entries(baseline.teammates)
    .map(([playerId, tally]) => ({
      playerId,
      name: tally.name,
      matches: tally.matches,
      wins: tally.wins,
      winRate: percent(tally.wins, tally.matches),
      lastAt: tally.lastAt,
      active: active(playerId),
    }))
    .sort(
      (a, b) =>
        b.matches - a.matches ||
        b.wins - a.wins ||
        a.name.localeCompare(b.name),
    )
  const teammatePool = roster
    ? teammates.filter((entry) => entry.active)
    : teammates
  // With a single teammate there is no "least common" worth naming.
  const leastCommon =
    teammatePool.length > 1
      ? ([...teammatePool].sort(
          (a, b) =>
            a.matches - b.matches ||
            a.wins - b.wins ||
            a.name.localeCompare(b.name),
        )[0] ?? null)
      : null
  const bestDuo =
    teammatePool
      .filter((entry) => entry.matches >= DUO_MIN_MATCHES)
      .sort(
        (a, b) =>
          b.winRate - a.winRate ||
          b.matches - a.matches ||
          a.name.localeCompare(b.name),
      )[0] ?? null

  const rivals: ProfileRival[] = Object.entries(baseline.rivals)
    .map(([playerId, tally]) => ({
      playerId,
      name: tally.name,
      matches: tally.matches,
      winsFor: tally.winsFor,
      winsAgainst: tally.winsAgainst,
      duels: tally.duels,
      duelWins: tally.duelWins,
      damageFor: tally.damageFor,
      damageAgainst: tally.damageAgainst,
      lastAt: tally.lastAt,
      active: active(playerId),
    }))
    .sort(
      (a, b) =>
        b.matches - a.matches ||
        b.winsAgainst - a.winsAgainst ||
        a.name.localeCompare(b.name),
    )
  const rivalPool = roster ? rivals.filter((entry) => entry.active) : rivals
  const toughest =
    [...rivalPool].sort(
      (a, b) =>
        b.winsAgainst - a.winsAgainst ||
        b.matches - a.matches ||
        a.name.localeCompare(b.name),
    )[0] ?? null
  const favourite =
    [...rivalPool].sort(
      (a, b) =>
        b.winsFor - a.winsFor ||
        b.matches - a.matches ||
        a.name.localeCompare(b.name),
    )[0] ?? null

  const recent = [...accumulated.recent]
    .sort((a, b) => b.at - a.at || b.id.localeCompare(a.id))
    .slice(0, input.recentLimit ?? RECENT_LIMIT)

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
      avgDamage: matches > 0 ? baseline.damage / matches : 0,
      avgShare: matches > 0 ? baseline.share / matches : 0,
      bestWin: baseline.bestWin,
      worstLoss: baseline.worstLoss,
    },
    eloSeries: series,
    recent,
    teammates: {
      mostCommon: teammates.slice(0, MOST_TEAMMATES),
      leastCommon,
      bestDuo,
    },
    rivals: {
      biggest: rivals[0] ?? null,
      toughest,
      favourite,
      top: rivals.slice(0, MOST_RIVALS),
    },
    coverage: {
      logMatches: input.events.reduce(
        (total, event) => (event.kind === 'match' ? total + 1 : total),
        0,
      ),
      foldedEvents: baseline.foldedEvents,
      squashedRemoved: input.squashed?.removed ?? 0,
      squashedAt: input.squashed?.at ?? null,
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
        delta:
          result === null
            ? 0
            : result.eloAfter - result.eloBefore,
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
          }
        }),
      })),
    }
  })
}
