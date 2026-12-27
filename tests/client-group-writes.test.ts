import { afterEach, beforeEach, expect, test } from 'bun:test'
import { GroupWrites, UncertainWrite, WriteConflict } from '../src/client/groupWrites'

const originalFetch = globalThis.fetch
const previous = Object.getOwnPropertyDescriptor(globalThis, 'window')
const memory = new Map<string, string>()
const deliveries: { key: string | null; base: string | null }[] = []
const post = { method: 'POST', body: JSON.stringify({ label: 'Private test label' }) }
const path = '/api/groups/demo/matches'
let reply: () => Response

beforeEach(() => {
  memory.clear()
  deliveries.length = 0
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { sessionStorage: {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, value: string) => memory.set(k, value),
    removeItem: (k: string) => memory.delete(k),
  } } })
  globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const headers = new Headers(init?.headers)
    deliveries.push({ key: headers.get('Idempotency-Key'), base: headers.get('X-Group-Revision') })
    return reply()
  }) as typeof fetch
})

afterEach(() => {
  globalThis.fetch = originalFetch
  if (previous) Object.defineProperty(globalThis, 'window', previous)
  else Reflect.deleteProperty(globalThis, 'window')
})

test('a new tab session object recovers only the interrupted action for the same account', async () => {
  const first = new GroupWrites('demo', 'author')
  first.revision = 3
  reply = () => { throw new Error('lost') }
  await expect(first.send(path, post)).rejects.toBeInstanceOf(UncertainWrite)
  expect(deliveries).toHaveLength(1)
  expect(deliveries[0]?.key).toBeTruthy()
  expect(JSON.stringify([...memory.values()])).not.toContain('Private test label')
  await expect(new GroupWrites('demo', 'another').send(path, post, 4)).rejects.toBeInstanceOf(UncertainWrite)
  expect(deliveries[1]?.key).not.toBe(deliveries[0]?.key)
  const restored = new GroupWrites('demo', 'author')
  restored.revision = 7
  reply = () => Response.json({ players: [] }, { headers: {
    'X-Group-Revision': '4', 'Idempotency-Replayed': 'true',
  } })
  await restored.send(path, post)
  expect(deliveries[2]).toEqual(deliveries[0]!)
  expect(restored.replayed).toBe(true)
  expect(restored.revision).toBe(7)
  reply = () => Response.json({ players: [] }, { headers: { 'X-Group-Revision': '8' } })
  await restored.send(path, post)
  expect(deliveries[3]?.key).not.toBe(deliveries[0]?.key)
  expect(deliveries[3]?.base).toBe('7')
})

test('an ambiguous reply retains the ID until the server definitively rejects the request', async () => {
  const client = new GroupWrites('demo', 'author')
  reply = () => Response.json({ error: 'Try again' }, { status: 503 })
  await expect(client.send(path, post, 1)).rejects.toBeInstanceOf(UncertainWrite)
  reply = () => new Response('truncated')
  await expect(client.send(path, post, 1)).rejects.toBeInstanceOf(UncertainWrite)
  reply = () => Response.json({ error: 'Changed' }, { status: 409 })
  await expect(client.send(path, post, 1)).rejects.toBeInstanceOf(WriteConflict)
  expect(deliveries[1]).toEqual(deliveries[0]!)
  expect(deliveries[2]).toEqual(deliveries[0]!)
  expect(memory.size).toBe(0)
  reply = () => Response.json({ players: [] }, { headers: { 'X-Group-Revision': '3' } })
  await client.send(path, post, 2)
  expect(deliveries[3]?.base).toBe('2')
  expect(deliveries[3]?.key).not.toBe(deliveries[0]?.key)
})
