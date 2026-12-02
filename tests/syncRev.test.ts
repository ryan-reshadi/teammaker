import { expect, test } from 'bun:test'
import { claimOwnRevision } from '../src/client/syncRev'

test('a single own write is claimed, so the poll stays quiet', () => {
  expect(claimOwnRevision({ seen: 10, ownWrites: 1, rev: 11 })).toBe(11)
})

test('a teammate write racing an own write is not claimed', () => {
  // Two revisions landed, but only one was this tab's: the poll must reload and
  // say a teammate changed something.
  expect(claimOwnRevision({ seen: 10, ownWrites: 1, rev: 12 })).toBeNull()
})

test('batched own writes are all claimed', () => {
  expect(claimOwnRevision({ seen: 4, ownWrites: 3, rev: 7 })).toBe(7)
})

test('nothing is claimed before the first load', () => {
  expect(claimOwnRevision({ seen: null, ownWrites: 3, rev: 5 })).toBeNull()
})
