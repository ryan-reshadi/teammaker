import type { Env } from './auth'

/**
 * The Freebuff Sites realtime hub, behind the tenant's scoped `REALTIME`
 * binding. Only server code may mint tickets or publish; every caller has to
 * have checked the session and the room's membership first.
 */

export type RealtimeTicket = {
  ticket: string
  expiresAt: number
  websocketUrl: string
}

/**
 * A stable room name for a group. Hashing keeps every group id inside the
 * platform's room alphabet and keeps the room from naming the group.
 */
export async function realtimeRoom(groupId: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(groupId),
  )
  const hex = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
  return `group:${hex.slice(0, 40)}`
}

const hub = (env: Env) =>
  env.REALTIME ? env.REALTIME.get(env.REALTIME.idFromName('hub')) : null

async function call(env: Env, path: string, body: unknown): Promise<Response> {
  const stub = hub(env)
  if (!stub) throw new Error('Realtime is not configured.')
  const response = await stub.fetch(
    new Request(`https://realtime${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
  if (!response.ok)
    throw new Error(`Realtime request failed (${response.status}).`)
  return response
}

/**
 * A single-use ticket for one member. The caller decides the origin (always the
 * configured application origin), and the capabilities are chosen here: this
 * app never lets a browser publish, so only presence is granted.
 */
export function mintRealtimeTicket(
  env: Env,
  input: { room: string; userId: string; origin: string },
): Promise<RealtimeTicket> {
  return call(env, '/ticket', {
    room: input.room,
    userId: input.userId,
    origin: input.origin,
    publish: false,
    presence: true,
  }).then((response) => response.json() as Promise<RealtimeTicket>)
}

/**
 * Announces a new revision to the group's room. Best effort by design: the
 * revision poll is the guarantee, so a failed publish costs one interval.
 */
export async function publishGroupRev(
  env: Env,
  room: string,
  rev: number,
): Promise<void> {
  await call(env, '/publish', { room, event: 'group-rev', data: { rev } })
}
