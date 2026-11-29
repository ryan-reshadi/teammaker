import { expect, test } from 'bun:test'
import { allowRequest, clientKey, hostPlatform } from '../src/worker/limit'

test('a fixed window allows the limit and then refuses', () => {
  const now = 1_000
  for (let index = 0; index < 3; index += 1)
    expect(allowRequest('limit-test:a', 3, 60_000, now)).toBe(true)
  expect(allowRequest('limit-test:a', 3, 60_000, now)).toBe(false)
  // Another key has its own window, and the first one resets.
  expect(allowRequest('limit-test:b', 3, 60_000, now)).toBe(true)
  expect(allowRequest('limit-test:a', 3, 60_000, now + 60_000)).toBe(true)
})

test('the limiter reads only the address header of the host it runs on', () => {
  expect(hostPlatform({ ASSETS: {} })).toBe('cloudflare')
  expect(hostPlatform({})).toBe('vercel')

  // The chain appends the nearest hop, so a prepended value is not the key.
  expect(
    clientKey(
      new Request('https://app.test/api/health', {
        headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' },
      }),
      'vercel',
    ),
  ).toBe('10.0.0.1')
  // Vercel's own header wins over the chain.
  expect(
    clientKey(
      new Request('https://app.test/', {
        headers: {
          'x-forwarded-for': '203.0.113.9, 10.0.0.1',
          'x-real-ip': '198.51.100.7',
        },
      }),
      'vercel',
    ),
  ).toBe('198.51.100.7')
  // A Vercel request can forge cf-connecting-ip; it must not pick its bucket.
  expect(
    clientKey(
      new Request('https://app.test/', {
        headers: {
          'cf-connecting-ip': '192.0.2.4',
          'x-vercel-forwarded-for': '198.51.100.7',
        },
      }),
      'vercel',
    ),
  ).toBe('198.51.100.7')
  // A Worker reads Cloudflare's overwritten header, not a forged Vercel one.
  expect(
    clientKey(
      new Request('https://app.test/', {
        headers: {
          'cf-connecting-ip': '192.0.2.4',
          'x-vercel-forwarded-for': '198.51.100.7',
        },
      }),
      'cloudflare',
    ),
  ).toBe('192.0.2.4')
  expect(clientKey(new Request('https://app.test/'), 'cloudflare')).toBe('local')
})
