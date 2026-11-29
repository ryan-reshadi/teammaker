import { createApp } from './app'
import { getAuth, isLocalPreview, type Env } from './auth'
import { DEV_SECURITY_HEADERS, SECURITY_HEADERS } from '../shared/security'

const app = createApp()

/**
 * Puts the hardening on every response, static assets and auth routes
 * included. `Set-Cookie` is re-appended one by one: folding it through
 * `new Headers()` would join several cookies into one invalid value.
 */
function hardened(response: Response, localPreview: boolean): Response {
  const headers = new Headers()
  response.headers.forEach((value, name) => {
    if (name !== 'set-cookie') headers.set(name, value)
  })
  const cookies = response.headers as Headers & {
    getSetCookie?: () => string[]
  }
  if (cookies.getSetCookie)
    for (const cookie of cookies.getSetCookie()) headers.append('set-cookie', cookie)
  const policy = localPreview ? DEV_SECURITY_HEADERS : SECURITY_HEADERS
  for (const [name, value] of Object.entries(policy)) headers.set(name, value)
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  })
}

export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    try {
      const handler = (req: Request) =>
        Promise.resolve(app.fetch(req, env, ctx))
      const auth = getAuth(env)
      const localPreview = isLocalPreview(request, env)
      // SDK auth routes and refreshed cookies run before static assets.
      return hardened(
        await (auth ? auth.wrap(handler)(request) : handler(request)),
        localPreview,
      )
    } catch {
      return hardened(
        Response.json(
          { error: 'Sign-in setup is unavailable. Please try again later.' },
          { status: 503, headers: { 'Cache-Control': 'private, no-store' } },
        ),
        isLocalPreview(request, env),
      )
    }
  },
}
