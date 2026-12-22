/**
 * The client half of the group room.
 *
 * Tickets are never persisted: every connect and every renewal asks the app API
 * again, so removing a member or revoking access takes effect by the next
 * ticket. The socket carries two things only — a presence name and a revision
 * number. Data still comes from D1.
 */

export type RealtimeStatus =
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'unauthorized'

export type PresenceMember = { connectionId: string; name: string }

type Options = {
  groupId: string
  onStatus: (status: RealtimeStatus) => void
  onPresence: (members: PresenceMember[]) => void
  /** A teammate's write: fetch the authoritative workspace. */
  onRevision: (rev: number) => void
}

export type RealtimeConnection = { close: () => void }

type Message = {
  type?: unknown
  event?: unknown
  data?: unknown
  members?: unknown
  member?: unknown
  expiresInMs?: unknown
}

const send = (socket: WebSocket | null, message: object): boolean => {
  if (socket?.readyState !== WebSocket.OPEN) return false
  try {
    const payload = JSON.stringify(message)
    if (new TextEncoder().encode(payload).length > 16 * 1024) return false
    socket.send(payload)
    return true
  } catch {
    return false
  }
}

/**
 * Turn one wire member into a presence entry. A member without a usable name
 * has no presence to show, so the caller removes it instead of listing it.
 */
const parseMember = (value: unknown): PresenceMember | null => {
  if (!value || typeof value !== 'object') return null
  const member = value as { connectionId?: unknown; data?: unknown }
  if (typeof member.connectionId !== 'string' || !member.connectionId)
    return null
  const data = member.data
  if (!data || typeof data !== 'object') return null
  const name = (data as { name?: unknown }).name
  if (typeof name !== 'string' || !name) return null
  return { connectionId: member.connectionId, name: name.slice(0, 80) }
}

const connectionIdOf = (value: unknown): string | null => {
  if (!value || typeof value !== 'object') return null
  const id = (value as { connectionId?: unknown }).connectionId
  return typeof id === 'string' && id ? id : null
}

/**
 * One socket for one group. Reconnects with backoff, renews shortly before the
 * ticket expires (the server sends the remaining time, so a skewed clock cannot
 * cause a renewal loop), and closes for good on a refusal.
 */
export function connectRealtime({
  groupId,
  onStatus,
  onPresence,
  onRevision,
}: Options): RealtimeConnection {
  const endpoint = `/api/groups/${encodeURIComponent(groupId)}/realtime-ticket`
  let socket: WebSocket | null = null
  let stopped = false
  let retry = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let renewal: ReturnType<typeof setTimeout> | undefined
  let pending: AbortController | undefined
  // One entry per connection, keyed by connectionId, as the hub sends it.
  const members = new Map<string, PresenceMember>()
  const emitPresence = () => onPresence([...members.values()])

  const retire = (connection: WebSocket | null) => {
    clearTimeout(renewal)
    renewal = undefined
    if (members.size > 0) {
      members.clear()
      onPresence([])
    }
    if (!connection) return
    connection.onmessage = connection.onclose = connection.onerror = null
    if (socket === connection) socket = null
    try {
      connection.close(1000, 'Authorization renewal')
    } catch {
      // Already closed.
    }
  }

  const schedule = () => {
    clearTimeout(timer)
    if (stopped) return
    const delay =
      Math.min(30_000, 500 * 2 ** Math.min(retry++, 6)) * (0.5 + Math.random())
    timer = setTimeout(() => {
      timer = undefined
      open()
    }, delay)
  }

  async function open() {
    if (stopped || pending) return
    onStatus('connecting')
    const controller = new AbortController()
    pending = controller
    const timeout = setTimeout(() => controller.abort(), 20_000)
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        signal: controller.signal,
      })
      if (stopped) return
      if (response.status === 401 || response.status === 403) {
        stopped = true
        onStatus('unauthorized')
        return
      }
      if (!response.ok) throw new Error('Ticket request failed.')
      const ticket = (await response.json()) as {
        websocketUrl?: unknown
        name?: unknown
      }
      if (typeof ticket.websocketUrl !== 'string')
        throw new Error('Ticket response had no socket.')
      if (stopped) return
      const name = typeof ticket.name === 'string' ? ticket.name.slice(0, 80) : ''
      const connection = new WebSocket(ticket.websocketUrl)
      socket = connection
      connection.onmessage = ({ data }) => {
        if (stopped || socket !== connection) return
        let message: Message
        try {
          message = JSON.parse(String(data)) as Message
        } catch {
          return
        }
        if (message.type === 'ready') {
          retry = 0
          members.clear()
          const expires = Number(message.expiresInMs)
          const expiresInMs = Number.isFinite(expires)
            ? Math.max(1_000, Math.min(300_000, expires))
            : 300_000
          clearTimeout(renewal)
          const delay = Math.max(250, expiresInMs - 500 - Math.random() * 500)
          renewal = setTimeout(() => {
            if (stopped || socket !== connection) return
            retire(connection)
            open()
          }, delay)
          onStatus('connected')
          if (name) send(connection, { type: 'presence', data: { name } })
        }
        if (message.type === 'presence') {
          members.clear()
          const list = Array.isArray(message.members) ? message.members : []
          for (const entry of list) {
            const member = parseMember(entry)
            if (member) members.set(member.connectionId, member)
          }
          emitPresence()
        }
        if (message.type === 'presence_update') {
          const id = connectionIdOf(message.member)
          if (id) {
            const member = parseMember(message.member)
            if (member) members.set(id, member)
            else members.delete(id)
            emitPresence()
          }
        }
        if (message.type === 'broadcast' && message.event === 'group-rev') {
          const data = message.data as { rev?: unknown } | null
          const rev = Number(data?.rev)
          if (Number.isInteger(rev)) onRevision(rev)
        }
      }
      connection.onclose = () => {
        if (stopped || socket !== connection) return
        retire(connection)
        onStatus('disconnected')
        schedule()
      }
      connection.onerror = () => {
        if (stopped || socket !== connection) return
        retire(connection)
        onStatus('disconnected')
        schedule()
      }
    } catch {
      if (!stopped) {
        onStatus('disconnected')
        schedule()
      }
    } finally {
      clearTimeout(timeout)
      if (pending === controller) pending = undefined
    }
  }

  open()
  return {
    close() {
      stopped = true
      clearTimeout(timer)
      pending?.abort()
      retire(socket)
      onStatus('disconnected')
    },
  }
}
