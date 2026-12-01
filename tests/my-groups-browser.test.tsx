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
 * My groups in the real app: the owned/shared split, bookmarking from Explore,
 * and a bookmark whose access ended being reported instead of vanishing.
 *
 * Only the OCR engine is stubbed; the Worker, D1, fetch shim and every
 * component are the real ones.
 */

const ORIGIN = 'http://mygroups.test'

setDefaultTimeout(20_000)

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

type User = { sub: string; name?: string; email?: string }

const runtime = new Miniflare({
  workers: [
    {
      config: {
        name: 'mygroups-browser',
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
        env: { DB: { type: 'd1', name: 'teammaker-mygroups-browser' } },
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

const asUser = async (
  user: User | null,
  run: () => Response | Promise<Response>,
): Promise<Response> => {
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

const OWNER: User = {
  sub: 'mg-owner',
  name: 'Group owner',
  email: 'owner@example.test',
}
const MEMBER: User = {
  sub: 'mg-member',
  name: 'Group member',
  email: 'member@example.test',
}

async function newGroup(
  owner: User,
  name: string,
  visibility: 'public' | 'transparent' | 'private' = 'private',
): Promise<string> {
  const created = await api(owner, '/api/groups', 'POST', { name, visibility })
  expect(created.status).toBe(201)
  const { group } = await jsonOf<{ group: { id: string } }>(created)
  return group.id
}

/** An invite accepted by the member, which is the seat they end up with. */
async function share(groupId: string, owner: User, member: User) {
  const created = await api(owner, `/api/groups/${groupId}/invites`, 'POST', {
    role: 'viewer',
  })
  expect(created.status).toBe(201)
  const { invite } = await jsonOf<{ invite: { url: string } }>(created)
  const token = invite.url.split('/').pop()!
  const accepted = await api(
    member,
    `/api/invites/${token}/accept`,
    'POST',
  )
  expect(accepted.status).toBe(200)
}

// ── DOM helpers ───────────────────────────────────────────────────────────

const text = () => document.body.textContent ?? ''
const norm = (value: string) => value.replace(/\s+/g, ' ').trim()
const bodyText = () => norm(text())

type Clickable = { dispatchEvent(event: unknown): boolean; click?(): void }
type ButtonLike = Clickable & { disabled: boolean }

/** The few DOM members these journeys use, bridging happy-dom's classes. */
type DomNode = {
  textContent: string | null
  closest(selector: string): DomNode | null
  getAttribute(name: string): string | null
  querySelectorAll(selector: string): ArrayLike<DomNode>
  dispatchEvent(event: unknown): boolean
  click?(): void
}

const q = <T,>(selector: string): T | null =>
  document.querySelector(selector) as unknown as T | null
const qa = (selector: string): DomNode[] =>
  [...document.querySelectorAll(selector)] as unknown as DomNode[]

const waitFor = async (check: () => boolean, label: string, timeout = 8000) => {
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

const findButton = (label: string): ButtonLike => {
  const found = qa('button').find(
    (entry) => norm(entry.textContent ?? '') === label,
  )
  if (!found)
    throw new Error(`No button “${label}” — body: ${bodyText().slice(0, 500)}`)
  return found as unknown as ButtonLike
}

/** A tab's label carries its count, so it is matched by prefix. */
const findTab = (label: string): ButtonLike => {
  const found = qa('[role="tab"]').find((entry) =>
    norm(entry.textContent ?? '').startsWith(label),
  )
  if (!found) throw new Error(`No tab “${label}”`)
  return found as unknown as ButtonLike
}

const findBookmark = (name: string): DomNode => {
  const label = `Bookmark “${name}”`
  const found = qa('button[aria-label]').find(
    (entry) => entry.getAttribute('aria-label') === label,
  )
  if (!found) throw new Error(`No bookmark control for “${name}”`)
  return found
}

/** Only the active panel counts: the others are rendered but hidden. */
const visiblePanel = () =>
  q<DomNode>('[role="tabpanel"]:not([hidden])')
const visiblePanelText = () => norm(visiblePanel()?.textContent ?? '')

const click = async (element: unknown) => {
  await act(async () => {
    ;(element as Clickable).dispatchEvent(
      new win.MouseEvent('click', { bubbles: true }),
    )
  })
}

// ── Mounting the real App ─────────────────────────────────────────────────

type Mounted = { root: ReturnType<typeof createRoot>; host: { remove(): void } }
let mounted: Mounted | null = null

const mount = async (path: string, user: User | null) => {
  currentUser = user
  win.history.replaceState({}, '', path)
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

// ── Journeys ──────────────────────────────────────────────────────────────

test('My groups separates owned from shared and moves between tabs', async () => {
  const otherOwner: User = { sub: 'mg-owner-two', name: 'Other owner' }
  await newGroup(MEMBER, 'Owned group')
  const sharedId = await newGroup(otherOwner, 'Shared group')
  await share(sharedId, otherOwner, MEMBER)

  await mount('/groups', MEMBER)
  await waitFor(() => Boolean(q('.mygroups-page')), 'the My groups page')
  await waitForText('Groups you own', 'the owned section')
  // The list arrives after the page itself, so wait for the card.
  await waitFor(
    () => visiblePanelText().includes('Owned group'),
    'the owned card',
  )

  expect(visiblePanelText()).toContain('Owned group')
  expect(visiblePanelText()).not.toContain('Shared group')

  await click(findTab('Shared'))
  await waitFor(
    () => visiblePanelText().includes('Shared group'),
    'the shared panel',
  )
  expect(visiblePanelText()).not.toContain('Owned group')
  expect(visiblePanelText()).toContain('View only')

  // Arrow keys move between tabs and take focus with them.
  await act(async () => {
    findTab('Shared').dispatchEvent(
      new win.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    )
  })
  await waitFor(
    () => visiblePanelText().includes('No bookmarks yet'),
    'the bookmarks panel',
  )
})

test('bookmarking a group in Explore lists it under Bookmarked', async () => {
  await newGroup(OWNER, 'Bookmark me', 'public')

  await mount('/explore', MEMBER)
  await waitForText('Bookmark me', 'the gallery card')
  await click(findBookmark('Bookmark me'))
  await waitFor(
    () => findBookmark('Bookmark me').getAttribute('aria-pressed') === 'true',
    'the saved state',
  )

  await click(findButton('My groups'))
  await waitFor(() => Boolean(q('.mygroups-page')), 'the My groups page')
  await click(findTab('Bookmarked'))
  await waitFor(
    () => visiblePanelText().includes('Bookmark me'),
    'the bookmarked card',
  )
  expect(visiblePanelText()).toContain('Open to join')

  const body = await jsonOf<{ bookmarks: { id: string }[] }>(
    await api(MEMBER, '/api/bookmarks'),
  )
  expect(body.bookmarks).toHaveLength(1)
})

test('losing access to a bookmarked group is reported, and the row clears', async () => {
  // Its own account: bookmarks are per account, and the earlier journeys left
  // their own saved groups behind in this database.
  const loser: User = {
    sub: 'mg-lost-member',
    name: 'Lost member',
    email: 'lost@example.test',
  }
  const groupId = await newGroup(OWNER, 'Private pick')
  await share(groupId, OWNER, loser)
  expect((await api(loser, `/api/bookmarks/${groupId}`, 'PUT')).status).toBe(
    201,
  )

  // The owner takes the seat away.
  expect(
    (
      await api(OWNER, `/api/groups/${groupId}/members/${loser.sub}`, 'DELETE')
    ).status,
  ).toBe(200)

  await mount('/', loser)
  await waitForText('You no longer have access to', 'the lost-access notice')
  expect(bodyText()).toContain('Private pick')

  await click(findButton('Review'))
  await waitFor(() => Boolean(q('.mygroups-page')), 'the My groups page')
  await waitForText('No longer available', 'the lost section')
  expect(visiblePanelText()).toContain('Private pick')
  expect(visiblePanelText()).toContain('Access ended')

  await click(findButton('Remove'))
  await waitFor(
    () => !visiblePanelText().includes('No longer available'),
    'the lost section to go',
  )
  // The live region names the group it removed, so the panel is what is read.
  expect(visiblePanelText()).not.toContain('Private pick')
  const body = await jsonOf<{ bookmarks: unknown[] }>(
    await api(loser, '/api/bookmarks'),
  )
  expect(body.bookmarks).toHaveLength(0)
})

test('a lost bookmark is told once, and Got it keeps it quiet', async () => {
  const quiet: User = {
    sub: 'mg-quiet-member',
    name: 'Quiet member',
    email: 'quiet@example.test',
  }
  const groupId = await newGroup(OWNER, 'Quiet loss')
  await share(groupId, OWNER, quiet)
  await api(quiet, `/api/bookmarks/${groupId}`, 'PUT')
  await api(OWNER, `/api/groups/${groupId}/members/${quiet.sub}`, 'DELETE')

  await mount('/', quiet)
  await waitForText('You no longer have access to', 'the notice')
  await click(findButton('Got it'))
  await waitFor(
    () => !bodyText().includes('You no longer have access to'),
    'the notice to go',
  )

  await unmount()
  await mount('/', quiet)
  await waitFor(() => !bodyText().includes('Loading…'), 'the reload')
  expect(bodyText()).not.toContain('You no longer have access to')

  const body = await jsonOf<{
    bookmarks: { noticedAt?: number; accessible: boolean }[]
  }>(await api(quiet, '/api/bookmarks'))
  expect(body.bookmarks[0]?.accessible).toBe(false)
  expect(body.bookmarks[0]?.noticedAt).toBeGreaterThan(0)
})
