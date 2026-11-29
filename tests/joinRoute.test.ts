import { expect, test } from 'bun:test'
import { parseJoinToken } from '../src/client/joinRoute'

const token = 'a'.repeat(43)

test('a join path only accepts an invite token', () => {
  expect(parseJoinToken(token)).toBe(token)
  // Path traversal used to be decoded and sent to the invite API.
  expect(parseJoinToken(encodeURIComponent('../../api/groups'))).toBeNull()
  expect(parseJoinToken('%E0%A4%A')).toBeNull()
  expect(parseJoinToken('short')).toBeNull()
  expect(parseJoinToken('')).toBeNull()
  expect(parseJoinToken(undefined)).toBeNull()
})
