import { expect, test } from 'bun:test'
import type { GroupTag, Player } from '../src/shared/types'
import {
  EMPTY_FILTER,
  filterPlayers,
  orderPlayers,
  readRosterView,
  reconcileOrder,
  writeRosterSort,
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

const tag = (id: string, label: string): GroupTag => ({
  id,
  label,
  short: label.slice(0, 2),
  sort: 0,
})

const tags = [tag('tank', 'Tank'), tag('heal', 'Healer')]
const tagged = [
  { ...player('a', 'Ada', 700), username: 'ada', tags: ['tank'] },
  { ...player('b', 'Bo', 900), tags: ['heal'] },
  { ...player('c', 'Cy', 500), tags: [] },
]
const context = { tags, sitOutIds: ['c'] }

test('filterPlayers narrows by words, tags and sit-outs', () => {
  const ids = (ids: Player[]) => ids.map((entry) => entry.id)
  expect(ids(filterPlayers(tagged, EMPTY_FILTER, context))).toEqual([
    'a',
    'b',
    'c',
  ])
  // A query reads names, usernames, emails and tag labels, ignoring case.
  expect(ids(filterPlayers(tagged, { ...EMPTY_FILTER, query: ' ADA ' }, context))).toEqual(['a'])
  expect(ids(filterPlayers(tagged, { ...EMPTY_FILTER, query: 'healer' }, context))).toEqual(['b'])
  // Every word has to match the same player, so two words narrow rather than widen.
  expect(ids(filterPlayers(tagged, { ...EMPTY_FILTER, query: 'ada tank' }, context))).toEqual(['a'])
  expect(ids(filterPlayers(tagged, { ...EMPTY_FILTER, query: 'ada bo' }, context))).toEqual([])
  // Selected tags are ORed, and combine with sit-out.
  expect(
    ids(filterPlayers(tagged, { ...EMPTY_FILTER, tagIds: ['tank', 'heal'] }, context)),
  ).toEqual(['a', 'b'])
  expect(
    ids(filterPlayers(tagged, { ...EMPTY_FILTER, tagIds: ['tank'], sittingOnly: true }, context)),
  ).toEqual([])
  expect(
    ids(filterPlayers(tagged, { ...EMPTY_FILTER, sittingOnly: true }, context)),
  ).toEqual(['c'])
})

test('a sidebar sort write leaves the full roster choices alone', () => {
  const store = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
  })

  writeRosterView('second', {
    fields: ['rank', 'tags'],
    density: 'compact',
    sort: 'rank',
    order: [],
  })
  writeRosterSort('second', 'custom', ['c', 'b', 'a'])

  expect(readRosterView('second')).toMatchObject({
    fields: ['rank', 'tags'],
    density: 'compact',
    sort: 'custom',
    order: ['c', 'b', 'a'],
  })
})
