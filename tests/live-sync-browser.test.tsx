import {
  afterAll,
  beforeAll,
  beforeEach,
  expect,
  mock,
  setDefaultTimeout,
  test,
} from 'bun:test'
import { Window } from 'happy-dom'
import { Miniflare } from 'miniflare'
import type { RivalsScan } from '../src/shared/rivals'
import type { Env } from '../src/worker/auth'
import type { createApp as createAppFactory } from '../src/worker/app'

/**
 * Live sync in the real app. A tab's own write bumps the group revision too, so
 * the poll must claim it and stay quiet; a teammate's write must still reload
 * and say so. Only the OCR engine is stubbed.
 */

const ORIGIN = 'http://livsync.test'
const ACTIVE_GROUP_KEY = 'teammaker.activeGroup.v1'

setDefaultTimeout(30_000)

// ── DOM before React loads ────────────────────────────────────────────────

const win = new Window({ url: `${ORIGIN}/` })
Object.assign(
  globalThis,
  {
    window: win,
    document: win.document,
    localStorage: win.localStorage,
    navigator: win.navigator,
    Node: win.Node,
    Element: win.Element,
    HTMLElement: win.HTMLElement,
    HTMLInputElement: win.HTMLInputElement,
    HTMLSelectElement: win.HTMLSelectElement,
    Event: win.Event,
    MouseEvent: win.MouseEvent,
    KeyboardEvent: win.KeyboardEvent,
    SVGElement: win.SVGElement,
    getComputedStyle: win.getComputedStyle.bind(win),
    requestAnimationFrame: (callback: FrameRequestCallback) =>
      setTimeout(() => callback(0), 0),
    cancelAnimationFrame: (id: number) => clearTimeout(id),
  } as unknown as Record<string, unknown>,
)
;(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true

Object.defineProperty(win.document, 'visibilityState', {
  configurable: true,
  get: () => 'visible',
})

mock.module('../src/client/ocr/index.ts', () => ({
  cancelError: () => new Error('The scan was cancelled.'),
  scanScreenshot: async (): Promise<RivalsScan> => {
    throw new Error('The screenshot scanner is not used in this test.')
  },
}))

const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { createApp } = await import('../src/worker/app')
const { App } = await import('../src/client/App')

// ── The real Worker and D1, with a switchable identity ────────────────────

type User = { sub: string; name?: string }

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'live-sync-browser',
        compatibilityDate: '2026-11-11',
        manifest: {
          mainModule: 'index.js',
          modules: {
            'index.js': {
              type: 'esm',
              contents:
                'export default { fetch() { return new Response("test") } }',
            },
          },
        },
        env: { DB: { type: 'd1', name: 'teammaker-live-sync-browser' } },
      },
    },
  ],
  port: 0,
})

let env: Env = {}
let app: ReturnType<typeof createAppFactory>
let currentUser: User | null = null
const originalFetch = globalThis.fetch

function installFetchShim() {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), ORIGIN)
    const request = new Request(url, init)
    const headers = new Headers(request.headers)
    headers.set('Sec-Fetch-Site', 'same-origin')
    if (!headers.has('Origin') && request.method !== 'GET')
      headers.set('Origin', ORIGIN)
    return app.fetch(new Request(request, { headers }), env)
  }) as typeof fetch
}

/** Runs a request as another account without moving the mounted tab. */
const asUser = async <T,>(
  user: User | null,
  run: () => T | Promise<T>,
): Promise<T> => {
  const previous = currentUser
  currentUser = user
  try {
    return await run()
  } finally {
    currentUser = previous
  }
}

const api = async (
  user: User,
  path: string,
  method = 'GET',
  body?: unknown,
): Promise<Response> => {
  const pending = act(async () =>
    asUser(user, () =>
      app.request(
        `${ORIGIN}${path}`,
        {
          method,
          headers: {
            ...(body === undefined
              ? {}
              : { 'Content-Type': 'application/json' }),
            ...(method === 'GET' ? {} : { Origin: ORIGIN }),
          },
          body: body === undefined ? undefined : JSON.stringify(body),
        },
        env,
      ),
    ),
  ) as unknown as Promise<Response>
  return await pending
}

const jsonOf = async <T,>(response: Response): Promise<T> =>
  (await response.json()) as T

const OWNER: User = { sub: 'sync-owner', name: 'Owner' }
const TEAMMATE: User = { sub: 'sync-teammate', name: 'Teammate' }

// ── DOM helpers ───────────────────────────────────────────────────────────

const text = () => document.body.textContent ?? ''
const norm = (value: string) => value.replace(/\s+/g, ' ').trim()
const bodyText = () => norm(text())

type Field = {
  value: string
  tagName: string
  dispatchEvent(event: unknown): boolean
}
type DomNode = {
  textContent: string | null
  dispatchEvent(event: unknown): boolean
}

const q = <T,>(selector: string): T | null =>
  document.querySelector(selector) as unknown as T | null

const waitFor = async (check: () => boolean, label: string, timeout = 12_000) => {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    if (check()) return
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
  }
  throw new Error(
    `Timed out waiting for ${label}. Body: ${bodyText().slice(0, 800)}`,
  )
}

const waitForText = (needle: string, label = needle) =>
  waitFor(() => bodyText().includes(needle), label)

const typeInto = async (element: Field, value: string) => {
  await act(async () => {
    const setter = Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(element) as object,
      'value',
    )?.set
    if (setter) setter.call(element, value)
    else element.value = value
    element.dispatchEvent(new win.Event('input', { bubbles: true }))
    element.dispatchEvent(new win.Event('change', { bubbles: true }))
  })
}

/** Submits the add form the way its button does, without a real click. */
const submit = async (form: DomNode) => {
  await act(async () => {
    form.dispatchEvent(
      new win.Event('submit', { bubbles: true, cancelable: true }),
    )
  })
}

// ── Mounting the real App ─────────────────────────────────────────────────

type Mounted = { root: ReturnType<typeof createRoot>; host: { remove(): void } }
let mounted: Mounted | null = null

const mount = async (user: User) => {
  currentUser = user
  win.history.replaceState({}, '', '/')
  const host = win.document.createElement('div')
  win.document.body.append(host)
  const root = createRoot(host as unknown as HTMLElement)
  await act(async () => {
    root.render(React.createElement(App))
  })
  mounted = { root, host }
  await waitFor(() => !bodyText().includes('Loading…'), 'the session')
}

const unmount = async () => {
  if (!mounted) return
  const { root, host } = mounted
  mounted = null
  await act(async () => {
    root.unmount()
  })
  host.remove()
}

// ── Lifecycle ─────────────────────────────────────────────────────────────

beforeAll(async () => {
  const db = await runtime.getD1Database('DB')
  env = { DB: db as unknown as D1Database, APP_ORIGIN: ORIGIN }
  app = createApp(async () => currentUser)
  app.onError((error) => {
    throw error
  })
  installFetchShim()
}, 30_000)

beforeEach(async () => {
  await unmount()
  win.localStorage.clear()
  currentUser = null
})

afterAll(async () => {
  await unmount()
  globalThis.fetch = originalFetch
  await runtime.dispose()
  win.close()
})

// ── Journey ───────────────────────────────────────────────────────────────

test("an own edit stays silent while a teammate's edit is announced", async () => {
  const created = await api(OWNER, '/api/groups', 'POST', { name: 'Live sync' })
  expect(created.status).toBe(201)
  const { group } = await jsonOf<{ group: { id: string } }>(created)
  const groupId = group.id
  const seeded = await api(OWNER, `/api/groups/${groupId}/players`, 'POST', {
    players: [{ name: 'Ada', skill: 5 }],
  })
  expect(seeded.status).toBe(201)

  const invited = await api(OWNER, `/api/groups/${groupId}/invites`, 'POST', {
    role: 'editor',
  })
  expect(invited.status).toBe(201)
  const { invite } = await jsonOf<{ invite: { url: string } }>(invited)
  const token = invite.url.split('/').pop()!
  expect(
    (await api(TEAMMATE, `/api/invites/${token}/accept`, 'POST')).status,
  ).toBe(200)

  win.localStorage.setItem(ACTIVE_GROUP_KEY, groupId)
  await mount(OWNER)
  await waitForText('Ada', 'the roster')

  // The tab's own add: one write, whose revision the poll must claim.
  const name = q<Field>('input[aria-label="New player name"]')
  if (!name) throw new Error(`No add-player field. Body: ${bodyText()}`)
  await typeInto(name, 'Own add')
  const form = q<DomNode>('form.add-form')
  if (!form) throw new Error('No add form')
  await submit(form)
  await waitForText('Own add', 'the own add to land')

  // A full slow-poll cycle later, the tab still has not called this a
  // teammate's change.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 3200))
  })
  expect(bodyText()).not.toContain('Updated from a teammate')

  // A teammate writes the same group. The next poll reloads and says so.
  expect(
    (
      await api(TEAMMATE, `/api/groups/${groupId}/players`, 'POST', {
        players: [{ name: 'Mate add', skill: 5 }],
      })
    ).status,
  ).toBe(201)
  await waitForText('Updated from a teammate', "the teammate's notice")
  await waitForText('Mate add', "the teammate's add to land")
  expect(bodyText()).toContain('Own add')
})
