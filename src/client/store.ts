import { GroupWrites, groupRevision } from './groupWrites'
import {
  DEFAULT_K_FACTOR,
  clampElo,
  eloFromSkill,
  ratingFromPatch,
  skillFromElo,
  type MatchInput,
  type MatchesResponse,
  type RatingEventView,
} from '../shared/elo'
import type { RivalsScan } from '../shared/rivals'
import type { PlayerHistoryEntry } from '../shared/history'
import type { Player } from '../shared/types'

export type PlayerDraft = {
  name: string
  username?: string
  skill: number
  startingElo?: number
  tags?: string[]
}
export type PlayerPatch = Partial<
  Pick<Player, 'name' | 'username' | 'skill' | 'elo' | 'tags'>
>

/**
 * A player edit, plus the adjustment it logged when the rating moved. The
 * adjustment is what the match log appends, so a rating edit no longer
 * downloads the whole log again.
 */
export type PlayerUpdate = { player: Player; adjustment?: RatingEventView }

export type Store = {
  players: (readRevision?: (rev: number | undefined) => void) => Promise<Player[]>
  addPlayers: (drafts: PlayerDraft[]) => Promise<Player[]>
  updatePlayer: (id: string, patch: PlayerPatch) => Promise<PlayerUpdate>
  removePlayer: (id: string) => Promise<void>
  /** Newest page of the log; `before` walks older by position. */
  matches: (options?: { before?: number; limit?: number }) => Promise<MatchesResponse & { revision?: number }>
  /** One player's whole kept history, for the open panel. */
  history: (playerId: string) => Promise<PlayerHistoryEntry[]>
  addMatch: (input: MatchInput, revision?: number) => Promise<Player[]>
  updateMatch: (id: string, input: MatchInput, revision?: number) => Promise<Player[]>
  moveMatch: (id: string, position: number, revision?: number) => Promise<Player[]>
  removeMatch: (id: string, revision?: number) => Promise<Player[]>
  setKFactor: (kFactor: number) => Promise<{ kFactor: number; players: Player[] }>
  /**
   * Reads a scoreboard screenshot on this device. `onProgress` carries the
   * engine's loading and reading messages straight to the panel.
   */
  scanRivals: (
    file: File,
    onProgress?: (message: string) => void,
    signal?: AbortSignal,
  ) => Promise<RivalsScan>
}

const LEGACY_PLAYERS_KEY = 'teammaker.players.v1'

const localKey = (groupId: string) =>
  groupId === 'local' ? LEGACY_PLAYERS_KEY : `teammaker.players.v2:${groupId}`

function readLocal(key: string): Player[] {
  let value: unknown
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return []
    value = JSON.parse(raw)
  } catch {
    throw new Error('Could not read this device’s roster. Check your browser storage and retry.')
  }
  if (!Array.isArray(value) || value.some((player) =>
    !player || typeof player.id !== 'string' || typeof player.name !== 'string' ||
    (!Number.isInteger(player.skill) && !Number.isFinite(player.elo)) ||
    (player.tags != null && !Array.isArray(player.tags))
  )) throw new Error('This device’s roster is damaged. The original data was kept.')
  return value
}

function writeLocal(key: string, value: Player[]) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    throw new Error('Could not save the roster. Check your browser storage and try again.')
  }
}

/** Guests who rated players before elo existed start at skill x 100. */
function withElo(player: Player): Player {
  const elo = clampElo(
    Number.isFinite(player.elo) ? player.elo : (player.skill ?? 5) * 100,
  )
  return { ...player, tags: cleanTags(player.tags ?? []), elo, skill: skillFromElo(elo) }
}

const cleanTags = (value?: string[]): string[] =>
  [...new Set((value ?? []).filter((tag) => typeof tag === 'string'))]

/** Used by the import prompt when a guest signs in on a device with a roster. */
export function readLocalPlayers(): Player[] {
  // A failed guest import prompt must not block a signed-in group.
  try {
    return readLocal(LEGACY_PLAYERS_KEY).map((player) => ({
      ...withElo(player),
      username:
        typeof player.username === 'string' ? player.username.slice(0, 32) : '',
    }))
  } catch {
    return []
  }
}

/**
 * The scan runs in this tab for every store, guest or signed in: the screenshot
 * never leaves the device, so there is no service to keep running and no
 * per-import cost.
 */
const scanRivals: Store['scanRivals'] = async (file, onProgress, signal) => {
  // Imported on demand: the engine plus its WASM is tens of megabytes, and a
  // user who never imports a screenshot should never download any of it.
  const { scanScreenshot } = await import('./ocr')
  return scanScreenshot(file, onProgress, { signal })
}

function localStore(groupId: string): Store {
  const key = localKey(groupId)
  const unsupported = async (): Promise<never> => {
    throw new Error('Sign in to track matches and tune elo.')
  }
  return {
    async players() {
      return readLocal(key).map(withElo)
    },
    async addPlayers(drafts) {
      const players = readLocal(key).map(withElo)
      const now = Date.now()
      const created = drafts.map((draft, index) => {
        const elo = draft.startingElo === undefined
          ? eloFromSkill(Math.min(10, Math.max(1, Math.round(draft.skill))))
          : clampElo(draft.startingElo)
        return {
          id: crypto.randomUUID(),
          name: draft.name.trim().slice(0, 40),
          username: (draft.username ?? '').trim().slice(0, 32),
          skill: skillFromElo(elo),
          elo,
          tags: cleanTags(draft.tags),
          createdAt: now + index,
          updatedAt: now + index,
        }
      })
      writeLocal(key, [...players, ...created])
      return created
    },
    async updatePlayer(id, patch) {
      const players = readLocal(key).map(withElo)
      const current = players.find((player) => player.id === id)
      if (!current) throw new Error('That player is no longer on the roster.')
      const next: Player = {
        ...current,
        ...patch,
        ...ratingFromPatch(current, patch),
        updatedAt: Date.now(),
      }
      writeLocal(
        key,
        players.map((player) => (player.id === id ? next : player)),
      )
      return { player: next }
    },
    async removePlayer(id) {
      writeLocal(
        key,
        readLocal(key).filter((player) => player.id !== id),
      )
    },
    async matches() {
      // Device-only mode has no match log by design: guests rate by hand and
      // nothing is replayed.
      return { kFactor: DEFAULT_K_FACTOR, events: [], squashed: null }
    },
    async history() {
      return []
    },
    addMatch: unsupported,
    updateMatch: unsupported,
    moveMatch: unsupported,
    removeMatch: unsupported,
    setKFactor: unsupported,
    scanRivals,
  }
}

async function request<T>(url: string, readRevision?: (rev: number | undefined) => void): Promise<T> {
  const response = await fetch(url, { method: 'GET' })
  readRevision?.(groupRevision(response))
  const body = (await response.json().catch(() => {
    throw new Error('Could not reach your workspace. Please try again.')
  })) as T & { error?: string }
  if (!response.ok)
    throw new Error(body.error || 'The request failed. Please try again.')
  return body
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

function remoteStore(groupId: string, writes = new GroupWrites(groupId, '')): Store {
  const base = `/api/groups/${encodeURIComponent(groupId)}`
  const playerList = async (url: string, init: RequestInit, revision?: number) =>
    (await writes.send<{ players: Player[] }>(url, init, revision)).players
  return {
    async players(readRevision) {
      return (await request<{ players: Player[] }>(`${base}/players`, readRevision)).players
    },
    async addPlayers(drafts) {
      return playerList(`${base}/players`, json('POST', { players: drafts }))
    },
    async updatePlayer(id, patch) {
      return writes.send<PlayerUpdate>(
        `${base}/players/${encodeURIComponent(id)}`,
        json('PATCH', patch),
      )
    },
    async removePlayer(id) {
      await writes.send(`${base}/players/${encodeURIComponent(id)}`, { method: 'DELETE' })
    },
    async matches(options) {
      const query = new URLSearchParams()
      if (options?.before !== undefined) query.set('before', String(options.before))
      if (options?.limit !== undefined) query.set('limit', String(options.limit))
      const suffix = query.toString()
      let revision: number | undefined
      const result = await request<MatchesResponse>(
        `${base}/matches${suffix ? `?${suffix}` : ''}`,
        (rev) => { revision = rev },
      )
      return { ...result, revision }
    },
    async history(playerId) {
      const body = await request<{ history: PlayerHistoryEntry[] }>(
        `${base}/players/${encodeURIComponent(playerId)}/history`,
      )
      return body.history
    },
    async addMatch(input, revision) {
      return playerList(`${base}/matches`, json('POST', input), revision)
    },
    async updateMatch(id, input, revision) {
      return playerList(`${base}/matches/${encodeURIComponent(id)}`, json('PATCH', { input }), revision)
    },
    async moveMatch(id, position, revision) {
      return playerList(`${base}/matches/${encodeURIComponent(id)}`, json('PATCH', { position }), revision)
    },
    async removeMatch(id, revision) {
      return playerList(`${base}/matches/${encodeURIComponent(id)}`, { method: 'DELETE' }, revision)
    },
    async setKFactor(kFactor) {
      return writes.send<{ kFactor: number; players: Player[] }>(
        `${base}/settings`,
        json('PUT', { kFactor }),
      )
    },
    scanRivals,
  }
}

export { DEFAULT_K_FACTOR }
export function createStore(remote: boolean, groupId = 'local', writes?: GroupWrites): Store {
  return remote ? remoteStore(groupId, writes) : localStore(groupId)
}

/**
 * A guest reads the group through the invite cookie and changes nothing: the
 * server refuses every write, so the store refuses first and says why.
 */
export function createGuestStore(groupId: string): Store {
  const readable = remoteStore(groupId)
  const signedOut = () => {
    throw new Error('Sign in to change this group.')
  }
  return {
    ...readable,
    addPlayers: signedOut,
    updatePlayer: signedOut,
    removePlayer: signedOut,
    addMatch: signedOut,
    updateMatch: signedOut,
    moveMatch: signedOut,
    removeMatch: signedOut,
    setKFactor: signedOut,
    scanRivals: signedOut,
  }
}
