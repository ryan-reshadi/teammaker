import { afterEach, expect, test } from 'bun:test'
import { connectRealtime, type PresenceMember, type RealtimeStatus } from '../src/client/realtime'

class FakeSocket {
  static OPEN = 1
  static instances: FakeSocket[] = []
  readyState = 0
  sent: unknown[] = []
  onmessage: ((event: { data: string }) => void) | null = null
  onclose: (() => void) | null = null
  onerror: (() => void) | null = null

  constructor(public url: string) {
    FakeSocket.instances.push(this)
  }

  send(payload: string) {
    this.sent.push(JSON.parse(payload))
  }

  close() {
    this.readyState = 3
  }

  open() {
    this.readyState = FakeSocket.OPEN
  }

  deliver(message: object) {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}

const originalFetch = globalThis.fetch
const originalSocket = globalThis.WebSocket

afterEach(() => {
  globalThis.fetch = originalFetch
  globalThis.WebSocket = originalSocket as unknown as typeof WebSocket
  FakeSocket.instances = []
})

async function openSocket() {
  FakeSocket.instances = []
  globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket
  globalThis.fetch = (async () =>
    Response.json({
      websocketUrl: 'wss://hub.example.test/socket',
      name: 'Ada',
    })) as unknown as typeof fetch

  const presence: PresenceMember[][] = []
  const statuses: RealtimeStatus[] = []
  const connection = connectRealtime({
    groupId: 'group-1',
    onStatus: (status) => statuses.push(status),
    onPresence: (members) => presence.push(members),
    onRevision: () => {},
  })
  for (let attempt = 0; attempt < 100 && FakeSocket.instances.length === 0; attempt += 1)
    await new Promise((resolve) => setTimeout(resolve, 5))
  const socket = FakeSocket.instances[0]
  expect(socket).toBeDefined()
  socket.open()
  return { socket, presence, statuses, connection }
}

test('a presence delta changes only its own connection', async () => {
  const { socket, presence } = await openSocket()

  socket.deliver({ type: 'ready', expiresInMs: 300_000 })
  expect(socket.sent).toContainEqual({ type: 'presence', data: { name: 'Ada' } })

  socket.deliver({
    type: 'presence',
    members: [
      { connectionId: 'conn-1', data: { name: 'Ada' } },
      { connectionId: 'conn-2', data: { name: 'Ben' } },
    ],
  })
  expect(presence.at(-1)).toEqual([
    { connectionId: 'conn-1', name: 'Ada' },
    { connectionId: 'conn-2', name: 'Ben' },
  ])
  expect(presence.at(-1)).toHaveLength(2)

  // A new connection announces itself: the list grows, it does not shrink.
  socket.deliver({
    type: 'presence_update',
    member: { connectionId: 'conn-3', data: { name: 'Cy' } },
  })
  expect(presence.at(-1)).toHaveLength(3)
  expect(presence.at(-1)).toContainEqual({ connectionId: 'conn-3', name: 'Cy' })

  // An existing connection changes its name in place.
  socket.deliver({
    type: 'presence_update',
    member: { connectionId: 'conn-2', data: { name: 'Benjamin' } },
  })
  expect(presence.at(-1)).toHaveLength(3)
  expect(presence.at(-1)).toContainEqual({ connectionId: 'conn-2', name: 'Benjamin' })

  // A connection that loses its name is removed, not kept as an empty entry.
  socket.deliver({
    type: 'presence_update',
    member: { connectionId: 'conn-1', data: {} },
  })
  expect(presence.at(-1)).toEqual([
    { connectionId: 'conn-2', name: 'Benjamin' },
    { connectionId: 'conn-3', name: 'Cy' },
  ])

  // A full snapshot replaces the list.
  socket.deliver({
    type: 'presence',
    members: [{ connectionId: 'conn-4', data: { name: 'Dee' } }],
  })
  expect(presence.at(-1)).toEqual([{ connectionId: 'conn-4', name: 'Dee' }])
})
