import { expect, test } from 'bun:test'
import { cleanText } from '../src/shared/text'

test('control, bidi and invisible characters are stripped from labels', () => {
  expect(cleanText('Ada\u202e\u2066Admin')).toBe('AdaAdmin')
  expect(cleanText('Ada\u0000\n\u009fAdmin')).toBe('AdaAdmin')
  expect(cleanText('Ada\u00ad\u200b\u2060\ufeff')).toBe('Ada')
  expect(cleanText('Ada\u2028Admin')).toBe('AdaAdmin')
  // Script and emoji joiners are meaningful, so they stay.
  expect(cleanText('مریم\u200c')).toBe('مریم\u200c')
  expect(cleanText('\u200d')).toBe('\u200d')
})
