import { expect, test } from 'bun:test'
import { allowRequest, clientKey } from '../src/worker/limit'

test('a fixed window allows the limit and then refuses', () => {
  const now = 1_000
  for (let index = 0; index < 3; index += 1)
    expect(allowRequest('limit-test:a', 3, 60_000, now)).toBe(true)
  expect(allowRequest('limit-test:a', 3, 60_000, now)).toBe(false)
  // Another key has its own window, and the first one resets.
  expect(allowRequest('limit-test:b', 3, 60_000, now)).toBe(true)
  expect(allowRequest('limit-test:a', 3, 60_000, now + 60_000)).toBe(true)
})

test('an unauthenticated request is keyed by the host-reported address', () => {
  // The chain appends the nearest hop, so a prepended value is not the key.
  expect(
    clientKey(
      new Request('https://app.test/api/health', {
        headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
      }),
    ),
  ).toBe('10.0.0.1')
  // A host-set address header wins over the chain.
  expect(
    clientKey(
      new Request('https://app.test/', {
        headers: {
          'x-forwarded-for': '203.0.113.9, 10.0.0.1',
          'x-real-ip': '198.51.100.7',
        },
      }),
    ),
  ).toBe('198.51.100.7')
  expect(
    clientKey(
      new Request('https://app.test/', {
        headers: {
          'cf-connecting-ip': '192.0.2.4',
          'x-vercel-forwarded-for': '198.51.100.7',
        },
      }),
    ),
  ).toBe('192.0.2.4')
  expect(clientKey(new Request('https://app.test/'))).toBe('local')
})
