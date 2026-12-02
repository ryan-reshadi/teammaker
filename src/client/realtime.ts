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

const named = (value: unknown): string[] => {
  const list = Array.isArray(value) ? value : []
  return list.flatMap((entry) => {
    if (!entry || typeof entry !== 'object') return []
    const data = (entry as { data?: unknown }).data
    if (!data || typeof data !== 'object') return []
    const name = (data as { name?: unknown }).name
    return typeof name === 'string' && name ? [name.slice(0, 80)] : []
  })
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

  const retire = (connection: WebSocket | null) => {
    clearTimeout(renewal)
    renewal = undefined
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
        if (message.type === 'presence') onPresence(
          Array.isArray(message.members)
            ? message.members.flatMap((entry) => {
                if (!entry || typeof entry !== 'object') return []
                const member = entry as {
                  connectionId?: unknown
                  data?: unknown
                }
                const presence = member.data as { name?: unknown } | null
                if (typeof member.connectionId !== 'string') return []
                if (!presence || typeof presence.name !== 'string' || !presence.name)
                  return []
                return [
                  {
                    connectionId: member.connectionId,
                    name: presence.name.slice(0, 80),
                  },
                ]
              })
            : [],
        )
        if (message.type === 'presence_update') {
          onPresence(
            message.member ? named([message.member]).map((label, index) => ({
              connectionId: String(index),
              name: label,
            })) : [],
          )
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
