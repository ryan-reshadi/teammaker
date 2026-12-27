import { isSameOriginRequest } from '@freebuff/auth'
import type { FreebuffUser } from '@freebuff/auth'
import type { MiddlewareHandler } from 'hono'
import type { GroupRole } from '../shared/types'
import { appOrigin, type Env } from './auth'
import { ensureSchema, type Database, type Statement } from './db'
import { loadGroupAccess, roleFor, type GroupAccess } from './groups'

export type AppContext = {
  Bindings: Env
  Variables: {
    user: FreebuffUser
    db: Database
    /** Only the guarded write routes stage mutations here. */
    changes: Statement[]
    writeAt: number
    role: GroupRole
    groupId: string
    /** A link holder with no account: reads only, never a member. */
    guest: boolean
    /** A non-member reading a listed group: reads and building only. */
    visitor: boolean
    /** No account at all: an anonymous reader of a listed group. */
    anonymous: boolean
    /** The row this request's guard resolved, for routes that need it again. */
    access: GroupAccess | null
  }
}

export type Authenticate = (request: Request, env: Env) => Promise<FreebuffUser | null>

/**
 * Resolves the invite-link guest behind a read. It must only answer for the
 * group the link belongs to; anything else stays invisible.
 */
export type GuestResolver = (
  request: Request,
  db: Database,
  groupId: string,
) => Promise<{ sub: string; role: GroupRole } | null>

type Preflight =
  | { ok: true; user: FreebuffUser; db: Database }
  | { ok: false; response: Response }

/** Authentication, same-origin mutations, a bound database and a ready schema. */
async function preflight(
  c: Parameters<MiddlewareHandler<AppContext>>[0],
  authenticate: Authenticate,
): Promise<Preflight> {
  const user = await authenticate(c.req.raw, c.env)
  if (!user) return { ok: false, response: c.json({ error: 'Sign in required.' }, 401) }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)) {
    const origin = appOrigin(c.req.raw, c.env)
    if (!origin || !isSameOriginRequest(c.req.raw, origin))
      return {
        ok: false,
        response: c.json({ error: 'Cross-origin request refused.' }, 403),
      }
  }
  if (!c.env.DB)
    return {
      ok: false,
      response: c.json(
        { error: 'This app is still being set up. Please try again later.' },
        503,
      ),
    }
  await ensureSchema(c.env.DB)
  return { ok: true, user, db: c.env.DB }
}

/**
 * Every data route needs a signed-in user, a same-origin mutation and a
 * database. Routes outside a group (the group list, invites) use this one.
 */
export function sessionGuard(
  authenticate: Authenticate,
): MiddlewareHandler<AppContext> {
  return async (c, next) => {
    const done = await preflight(c, authenticate)
    if (!done.ok) return done.response
    c.set('user', done.user)
    c.set('db', done.db)
    await next()
  }
}

/**
 * The single choke point for group access. Membership comes from the database,
 * never from the request: a non-member sees 404, a viewer cannot write, and
 * sharing (invites and members) plus deleting the group stay owner-only.
 *
 * Without an account, an invite-link guest may read the group its link names.
 * That role is always viewer, whatever the link was made for, and every write
 * is refused: nothing a guest does is attributed to anybody.
 */
export function groupGuard(
  authenticate: Authenticate,
  resolveGuest?: GuestResolver,
): MiddlewareHandler<AppContext> {
  return async (c, next) => {
    const read = ['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)
    const user = await authenticate(c.req.raw, c.env)
    if (!read) {
      const origin = appOrigin(c.req.raw, c.env)
      if (!origin || !isSameOriginRequest(c.req.raw, origin))
        return c.json({ error: 'Cross-origin request refused.' }, 403)
    }
    if (!c.env.DB)
      return c.json(
        { error: 'This app is still being set up. Please try again later.' },
        503,
      )
    await ensureSchema(c.env.DB)
    const db = c.env.DB
    const groupId = c.req.param('groupId')
    const access = groupId ? await loadGroupAccess(db, groupId) : null
    const live = access && !access.deleted ? access : null
    // A listed group is readable without a membership row, and without an
    // account at all. A deleted group is never listed.
    const listed = Boolean(live && live.visibility !== 'private')
    const memberRole =
      user && groupId && live ? await roleFor(db, groupId, user.sub) : null
    const guest =
      !user && groupId && resolveGuest
        ? await resolveGuest(c.req.raw, db, groupId)
        : null
    // A signed-out visitor and a dead link get the same answer for a private
    // group, so a link never confirms which group it belongs to.
    if (!user && !guest && !listed)
      return c.json({ error: 'Sign in required.' }, 401)
    const role = memberRole ?? guest?.role ?? (listed ? 'viewer' : null)
    if (!role) return c.json({ error: 'Group not found.' }, 404)
    if (!read && guest)
      return c.json(
        { error: 'Guests can view this group. Sign in to make changes.' },
        403,
      )

    const write = !['GET', 'HEAD', 'OPTIONS'].includes(c.req.method)
    if (write && !user)
      return c.json(
        { error: 'Sign in to make changes to this group.' },
        401,
      )
    if (write) {
      const after = c.req.path.replace(/^\/api\/groups\/[^/]+/, '')
      const sharing = after.startsWith('/invites') || after.startsWith('/members')
      const deleting = c.req.method === 'DELETE' && after === ''
      // Filing or cancelling your own player request is a member action, not an
      // editorial one: a viewer who just joined may ask to be connected. The
      // route still refuses approve/dismiss unless the caller can edit.
      const requesting = after.startsWith('/player-requests')
      // Joining a public group is the one self-service membership write. The
      // route itself checks the visibility and the body.
      const joining = c.req.method === 'POST' && after === '/join'
      // A presence ticket is a read with a POST shape: any member, viewers
      // included, may ask for one. The route refuses guests and visitors.
      const ticketing = c.req.method === 'POST' && after === '/realtime-ticket'
      if ((sharing || deleting) && role !== 'owner')
        return c.json({ error: 'Only the group owner can do that.' }, 403)
      if (
        !sharing &&
        !deleting &&
        !requesting &&
        !joining &&
        !ticketing &&
        role === 'viewer'
      )
        return c.json({ error: 'You have view-only access to this group.' }, 403)
    }

    c.set('user', user ?? { sub: guest?.sub ?? `visitor:${groupId}`, name: guest ? 'Guest' : 'Visitor' })
    c.set('db', db)
    c.set('role', role)
    c.set('groupId', groupId!)
    c.set('guest', Boolean(guest))
    // A visitor is a non-member reading a listed group; a guest is a link
    // holder. Neither owns a membership row.
    c.set('visitor', !memberRole && !guest)
    c.set('anonymous', !user)
    c.set('access', access)
    if (read && live) c.header('X-Group-Revision', String(live.rev))
    await next()
  }
}
