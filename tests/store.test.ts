import { beforeEach, describe, expect, test } from 'bun:test'
import { createStore } from '../src/client/store'
import {
  importLegacyRounds,
  readAddFormFolded,
  readGuestTags,
  readLocalRounds,
  readSitOuts,
  removeLocalRound,
  restoreLocalRound,
  saveLocalRound,
  saveSession,
  wereLegacyRoundsImported,
  writeSitOuts,
} from '../src/client/localState'
import { DEFAULT_K_FACTOR } from '../src/shared/elo'

/**
 * The local store is what every signed-out visitor gets, so it has to behave
 * like a complete store rather than a remote one with holes.
 */

const memory = new Map<string, string>()

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value)
    },
    removeItem: (key: string) => {
      memory.delete(key)
    },
    clear: () => {
      memory.clear()
    },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() {
      return memory.size
    },
  },
})

beforeEach(() => {
  memory.clear()
})

async function seeded() {
  const store = createStore(false)
  const [player] = await store.addPlayers([{ name: 'Ada', skill: 5 }])
  return { store, player: player! }
}

describe('the device-only store', () => {
  const snapshot = {
    id: 'legacy', createdAt: 1,
    config: { version: 2 as const, teamCount: 2, tolerance: 100, spread: 0, teams: [], benchedIds: [] },
  }

  test('deleting the last imported snapshot sticks and undo preserves chronology', () => {
    memory.set('teammaker.rounds.v1', JSON.stringify([snapshot]))
    expect(readLocalRounds('local')).toEqual([snapshot])
    removeLocalRound('local', snapshot.id)
    expect(readLocalRounds('local')).toEqual([])
    saveLocalRound('local', { ...snapshot, id: 'new', createdAt: 2 })
    restoreLocalRound('local', snapshot)
    restoreLocalRound('local', snapshot)
    expect(readLocalRounds('local').map((r) => r.id)).toEqual(['new', 'legacy'])
    expect(readLocalRounds('other')).toEqual([])
  })

  test('a whole plan saves once in preview order and refuses to evict earlier rounds', () => {
    const plan = Array.from({ length: 3 }, (_, i) => ({
      ...snapshot, id: String(i), session: { number: i + 1, count: 3 },
    }))
    saveLocalRound('g', snapshot)
    saveSession('g', plan)
    expect(readLocalRounds('g')).toEqual([...plan, snapshot])
    expect(() => saveSession('g', plan)).toThrow('could not be saved')
    expect(readLocalRounds('other')).toEqual([])
    for (let i = 0; i < 55; i++) saveLocalRound('g', { ...snapshot, id: 'saved' + i })
    const before = memory.get('teammaker.rounds.v2')
    expect(() => saveSession('g', plan)).toThrow('slots')
    expect(memory.get('teammaker.rounds.v2')).toBe(before)
  })

  test('blocked writes report failure and leave the import retryable', () => {
    const write = localStorage.setItem
    saveLocalRound('local', snapshot)
    try {
      localStorage.setItem = () => { throw new Error('quota') }
      expect(() => saveLocalRound('local', snapshot)).toThrow('storage')
      expect(() => removeLocalRound('local', snapshot.id)).toThrow('storage')
      expect(() => importLegacyRounds('shared', [snapshot])).toThrow('storage')
      expect(wereLegacyRoundsImported('shared')).toBe(false)
      expect(readLocalRounds('local')).toEqual([snapshot])
    } finally {
      localStorage.setItem = write
    }
    expect(importLegacyRounds('shared', [snapshot])).toEqual([snapshot])
  })

  test('guest roster writes report failures and never replace unreadable data', async () => {
    const { store, player } = await seeded()
    const write = localStorage.setItem
    try {
      localStorage.setItem = () => { throw new Error('quota') }
      await expect(store.addPlayers([{ name: 'Bo', skill: 6 }])).rejects.toThrow('storage')
      await expect(store.updatePlayer(player.id, { skill: 9 })).rejects.toThrow('storage')
      await expect(store.removePlayer(player.id)).rejects.toThrow('storage')
      expect(await store.players()).toEqual([player])
    } finally {
      localStorage.setItem = write
    }
    for (const raw of ['{', 'null', '[{}]', '[null]']) {
      memory.set('teammaker.players.v1', raw)
      await expect(store.addPlayers([{ name: 'Cy', skill: 4 }])).rejects.toThrow('roster')
      expect(memory.get('teammaker.players.v1')).toBe(raw)
    }
  })

  test('a broken snapshot cannot be overwritten by a new save', () => {
    for (const raw of ['{', 'null', '{"local":[{"config":{}}]}']) {
      memory.set('teammaker.rounds.v2', raw)
      expect(() => saveLocalRound('local', snapshot)).toThrow()
      expect(memory.get('teammaker.rounds.v2')).toBe(raw)
    }
  })

  test('broken preferences or legacy players cannot crash guest startup', () => {
    memory.set('teammaker.sitouts.v1', 'null')
    memory.set('teammaker.addFormFolded.v1', 'null')
    expect(readSitOuts('local')).toEqual([])
    expect(readAddFormFolded('local')).toBe(false)
    for (const raw of ['{', 'null', '{}', '[null]', '[{"tags":{}}]']) {
      memory.set('teammaker.players.v1', raw)
      expect(readGuestTags()).toEqual([])
      expect(memory.has('teammaker.guestTags.v1')).toBe(false)
      expect(memory.get('teammaker.players.v1')).toBe(raw)
    }
    memory.set('teammaker.guestTags.v1', '[null]')
    expect(readGuestTags()).toEqual([])
    expect(memory.get('teammaker.guestTags.v1')).toBe('[null]')
  })

  test('bad legacy JSON and nonnumeric team totals cannot displace saved rounds', () => {
    memory.set('teammaker.rounds.v1', '{')
    expect(() => saveLocalRound('local', snapshot)).toThrow()
    expect(memory.has('teammaker.rounds.v2')).toBe(false)
    const bad = { ...snapshot, config: { ...snapshot.config, teams: [{ players: [], sum: {} }] } }
    const raw = JSON.stringify({ local: [bad] })
    memory.set('teammaker.rounds.v2', raw)
    expect(() => readLocalRounds('local')).toThrow()
    expect(memory.get('teammaker.rounds.v2')).toBe(raw)
    expect(saveLocalRound('another', snapshot)).toEqual([snapshot])
  })

  test('a full history retains the newest 60 and undo never displaces a round', () => {
    for (let i = 1; i <= 61; i++)
      saveLocalRound('local', { ...snapshot, id: String(i), createdAt: i })
    expect(() => restoreLocalRound('local', snapshot)).toThrow('60')
    const rounds = readLocalRounds('local')
    expect(rounds.length).toBe(60)
    expect(rounds[59]?.id).toBe('2')
  })

  test('answers the match log with an empty log instead of an error', async () => {
    const store = createStore(false)
    expect(await store.matches()).toEqual({
      kFactor: DEFAULT_K_FACTOR,
      events: [],
      squashed: null,
    })
  })

  test('a skill patch sets the elo band, and a reload keeps it', async () => {
    const { store, player } = await seeded()
    expect(player.elo).toBe(500)
    const { player: next } = await store.updatePlayer(player.id, { skill: 9 })
    expect(next.skill).toBe(9)
    expect(next.elo).toBe(900)
    const [reloaded] = await createStore(false).players()
    expect(reloaded?.skill).toBe(9)
    expect(reloaded?.elo).toBe(900)
  })

  test('an elo patch snaps the skill mirror to the band', async () => {
    const { store, player } = await seeded()
    const { player: next } = await store.updatePlayer(player.id, { elo: 600 })
    expect(next.elo).toBe(600)
    expect(next.skill).toBe(6)
  })

  test('an elo patch wins when a patch carries both', async () => {
    const { store, player } = await seeded()
    const { player: next } = await store.updatePlayer(player.id, { skill: 9, elo: 600 })
    expect(next.elo).toBe(600)
    expect(next.skill).toBe(6)
  })

  test('a name patch leaves the rating alone', async () => {
    const { store, player } = await seeded()
    await store.updatePlayer(player.id, { elo: 512 })
    const { player: renamed } = await store.updatePlayer(player.id, {
      name: 'Ada Lovelace',
    })
    expect(renamed.elo).toBe(512)
    expect(renamed.skill).toBe(5)
  })

  test('sit-outs are device-local and scoped to their group', () => {
    writeSitOuts('local', ['a', 'b'])
    writeSitOuts('other', ['c'])
    expect(readSitOuts('local')).toEqual(['a', 'b'])
    expect(readSitOuts('other')).toEqual(['c'])
    expect(readSitOuts('missing')).toEqual([])

    // Writing again replaces the set rather than appending forever.
    writeSitOuts('local', ['a', 'a'])
    expect(readSitOuts('local')).toEqual(['a'])
  })

  test('saved rounds are local, newest first, and capped per group', () => {
    const config = {
      version: 2 as const,
      teamCount: 2,
      tolerance: 100,
      spread: 0,
      teams: [],
      benchedIds: [],
    }
    saveLocalRound('local', { id: 'one', createdAt: 1, config })
    const next = saveLocalRound('local', { id: 'two', createdAt: 2, config })
    expect(next.map((round) => round.id)).toEqual(['two', 'one'])
    expect(readLocalRounds('other')).toEqual([])
  })

  test('legacy server rounds are imported once and merged newest first', () => {
    const config = {
      version: 2 as const,
      teamCount: 2,
      tolerance: 100,
      spread: 0,
      teams: [],
      benchedIds: [],
    }
    saveLocalRound('g1', { id: 'local-one', createdAt: 5, config })
    const merged = importLegacyRounds('g1', [
      { id: 'server-one', createdAt: 9, config },
      { id: 'local-one', createdAt: 5, config },
    ])
    expect(merged?.map((round) => round.id)).toEqual(['server-one', 'local-one'])
    expect(wereLegacyRoundsImported('g1')).toBe(true)

    // A second load never duplicates or re-imports.
    expect(
      importLegacyRounds('g1', [{ id: 'server-two', createdAt: 10, config }]),
    ).toBeNull()
    expect(readLocalRounds('g1').map((round) => round.id)).toEqual([
      'server-one',
      'local-one',
    ])

    // An empty check still counts, so a fresh group is not queried every load.
    expect(importLegacyRounds('g2', [])).toBeNull()
    expect(wereLegacyRoundsImported('g2')).toBe(true)
  })

  test('device-local rosters are keyed by group', async () => {
    const first = createStore(false, 'group-a')
    const second = createStore(false, 'group-b')
    await first.addPlayers([{ name: 'Only A', skill: 5 }])
    expect((await first.players()).map((player) => player.name)).toEqual(['Only A'])
    expect(await second.players()).toEqual([])
  })
})
