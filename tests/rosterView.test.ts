import { expect, test } from 'bun:test'
import type { Player } from '../src/shared/types'
import {
  orderPlayers,
  readRosterView,
  reconcileOrder,
  writeRosterView,
} from '../src/client/rosterView'

const player = (id: string, name: string, elo: number): Player => ({
  id,
  name,
  elo,
  skill: Math.round(elo / 100),
  tags: [],
  createdAt: 0,
  updatedAt: 0,
})

const roster = [
  player('a', 'Ada', 700),
  player('b', 'Bo', 900),
  player('c', 'Cy', 500),
]

const ranks = new Map([
  ['b', 1],
  ['a', 2],
  ['c', 3],
])

test('reconcileOrder keeps the saved order, drops leavers and appends newcomers', () => {
  expect(reconcileOrder(['c', 'gone', 'a'], ['a', 'b', 'c'])).toEqual([
    'c',
    'a',
    'b',
  ])
  expect(reconcileOrder([], ['a', 'b'])).toEqual(['a', 'b'])
  expect(reconcileOrder(['b', 'b'], ['a', 'b'])).toEqual(['b', 'a'])
})

test('orderPlayers follows each sort without mutating the roster', () => {
  const base = {
    fields: ['elo' as const],
    density: 'comfortable' as const,
    order: [],
  }
  expect(
    orderPlayers(roster, { ...base, sort: 'elo' }, ranks).map((p) => p.id),
  ).toEqual(['b', 'a', 'c'])
  expect(
    orderPlayers(roster, { ...base, sort: 'name' }, ranks).map((p) => p.id),
  ).toEqual(['a', 'b', 'c'])
  expect(
    orderPlayers(roster, { ...base, sort: 'rank' }, ranks).map((p) => p.id),
  ).toEqual(['b', 'a', 'c'])
  expect(
    orderPlayers(
      roster,
      { ...base, sort: 'custom', order: ['c', 'a'] },
      ranks,
    ).map((p) => p.id),
  ).toEqual(['c', 'a', 'b'])
  expect(roster.map((p) => p.id)).toEqual(['a', 'b', 'c'])
})

test('view preferences round-trip and malformed values fall back', () => {
  const store = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
  })

  const empty = readRosterView('first')
  expect(empty.sort).toBe('rank')
  expect(empty.fields).toContain('emails')

  writeRosterView('first', {
    fields: ['elo', 'tags'],
    density: 'compact',
    sort: 'name',
    order: ['b', 'a'],
  })
  expect(readRosterView('first')).toMatchObject({
    fields: ['elo', 'tags'],
    density: 'compact',
    sort: 'name',
    order: ['b', 'a'],
  })

  store.set('teammaker.rosterView.v1', '{"first":{"fields":["bogus"]}}')
  const malformed = readRosterView('first')
  expect(malformed.fields).toEqual([])
  expect(malformed.density).toBe('comfortable')
  expect(malformed.sort).toBe('rank')
  expect(malformed.order).toEqual([])
})
