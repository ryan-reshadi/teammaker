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
 * The visitor journey through the real app: the public gallery, opening a
 * listed group without an account, joining a public group with a created
 * player, and the account's represented players at `/me`.
 *
 * Only the OCR engine is stubbed; the Worker, D1, fetch shim and every
 * component are the real ones.
 */

const ORIGIN = 'http://visibility.test'
const ACTIVE_GROUP_KEY = 'teammaker.activeGroup.v1'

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
        name: 'visibility-browser',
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
        env: { DB: { type: 'd1', name: 'teammaker-visibility-browser' } },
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
  sub: 'vis-owner',
  name: 'Owner',
  email: 'owner@example.test',
}

async function newGroup(
  name: string,
  visibility: 'public' | 'transparent' | 'private',
  players: { name: string; skill: number }[] = [],
): Promise<{ groupId: string; players: { id: string; name: string; elo: number }[] }> {
  const created = await api(OWNER, '/api/groups', 'POST', { name, visibility })
  expect(created.status).toBe(201)
  const { group } = await jsonOf<{ group: { id: string } }>(created)
  if (players.length === 0) return { groupId: group.id, players: [] }
  const seeded = await api(OWNER, `/api/groups/${group.id}/players`, 'POST', {
    players,
  })
  expect(seeded.status).toBe(201)
  const { players: roster } = await jsonOf<{
    players: { id: string; name: string; elo: number }[]
  }>(seeded)
  return { groupId: group.id, players: roster }
}

// ── DOM helpers ───────────────────────────────────────────────────────────

const text = () => document.body.textContent ?? ''
const norm = (value: string) => value.replace(/\s+/g, ' ').trim()
const bodyText = () => norm(text())

type Field = {
  value: string
  tagName: string
  dispatchEvent(event: unknown): boolean
}
type Clickable = { dispatchEvent(event: unknown): boolean; click?(): void }
type ButtonLike = Clickable & { disabled: boolean }

/** The few DOM members these journeys use, bridging happy-dom's classes. */
type DomNode = {
  textContent: string | null
  closest(selector: string): DomNode | null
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

const click = async (element: unknown) => {
  await act(async () => {
    ;(element as Clickable).dispatchEvent(
      new win.MouseEvent('click', { bubbles: true }),
    )
  })
}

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

test('the gallery is browsable signed out, and a card opens its group read-only', async () => {
  const { groupId } = await newGroup('Gallery open', 'transparent', [
    { name: 'Ada', skill: 6 },
  ])
  await newGroup('Gallery private', 'private')

  await mount('/explore', null)
  await waitForText('Explore groups', 'the gallery heading')
  await waitForText('Gallery open', 'the listed group')
  expect(bodyText()).not.toContain('Gallery private')

  const search = q<Field>('input[type="search"]')
  if (!search) throw new Error('No search field')
  await typeInto(search, 'open')
  await waitForText('Gallery open', 'the filtered result')

  const card = qa('button.gallery-card-open').find((entry) =>
    (entry.textContent ?? '').includes('Gallery open'),
  )
  if (!card) throw new Error('No gallery card to open')
  await click(card)

  await waitForText('Back to Explore', 'the gallery exit')
  await waitForText('Ada', 'the read-only roster')
  const labels = qa('button').map((entry) => norm(entry.textContent ?? ''))
  expect(labels).not.toContain('Share')
  expect(labels).not.toContain('Settings')
  expect(q('.me-fullscreen')).toBeNull()
  expect(groupId).toBeTruthy()
})

test('an owner opening their own group from Explore keeps edit access', async () => {
  const { groupId } = await newGroup('Mine open', 'public', [
    { name: 'Ada', skill: 5 },
  ])

  await mount('/explore', OWNER)
  await waitFor(
    () =>
      qa('button.gallery-card-open').some((entry) =>
        (entry.textContent ?? '').includes('Mine open'),
      ),
    'the owner card',
  )
  const card = qa('button.gallery-card-open').find((entry) =>
    (entry.textContent ?? '').includes('Mine open'),
  )
  if (!card) throw new Error('No gallery card')
  await click(card)

  // The gallery exit is there, but this account owns the group, so the roster
  // keeps its own store and a write goes through.
  await waitForText('Back to Explore', 'the gallery exit')
  await waitFor(
    () => Boolean(q('input[placeholder="Add a player…"]')),
    'the owner roster',
  )
  const name = q<Field>('input[placeholder="Add a player…"]')!
  await typeInto(name, 'Editor')
  await click(findButton('Add'))
  await waitForText('Editor', 'the added player')

  const roster = await jsonOf<{ players: { name: string }[] }>(
    await api(OWNER, `/api/groups/${groupId}/players`),
  )
  expect(roster.players.map((player) => player.name)).toContain('Editor')
})

test('the owner changes a group between public, open to view and private in settings', async () => {
  const { groupId } = await newGroup('Switch me', 'public', [
    { name: 'Ada', skill: 5 },
  ])

  await mount('/explore', OWNER)
  await waitFor(
    () =>
      qa('button.gallery-card-open').some((entry) =>
        (entry.textContent ?? '').includes('Switch me'),
      ),
    'the group card',
  )
  const card = qa('button.gallery-card-open').find((entry) =>
    (entry.textContent ?? '').includes('Switch me'),
  )
  if (!card) throw new Error('No gallery card')
  await click(card)
  await waitForText('Back to Explore', 'the gallery exit')
  await waitForText('Ada', 'the owner roster')

  const openSettings = async () => {
    await click(findButton('Settings'))
    await waitForText('Who can see this group', 'the visibility section')
  }

  const settingsButton = (label: string): ButtonLike => {
    const found = qa(
      '[role="dialog"][aria-label="Group settings"] button',
    ).find((entry) => norm(entry.textContent ?? '') === label)
    if (!found) throw new Error(`No settings button “${label}”`)
    return found as unknown as ButtonLike
  }

  const chooseVisibility = async (index: number) => {
    const radios = qa('input[name="group-visibility"]')
    if (radios.length !== 3)
      throw new Error(`Expected three visibility choices, found ${radios.length}`)
    await act(async () => {
      ;(radios[index] as unknown as Clickable).click?.()
    })
  }

  const saveSettings = async () => {
    await click(settingsButton('Save'))
    await waitFor(
      () => !bodyText().includes('Who can see this group'),
      'the settings dialog to close',
    )
  }

  const stored = async () => {
    const detail = await api(OWNER, `/api/groups/${groupId}`)
    const body = await jsonOf<{ group: { visibility: string } }>(detail)
    return body.group.visibility
  }

  // Public → private: the group leaves the gallery and the level sticks.
  await openSettings()
  await chooseVisibility(2)
  // Another tab sets K while this one only changes visibility.
  const endpoint = `/api/groups/${groupId}`
  expect((await api(OWNER, endpoint, 'PATCH', { kFactor: 19 })).status).toBe(200)
  await click(settingsButton('Save'))
  await waitForText('Refresh to compare your draft')
  expect(settingsButton('Save').disabled).toBe(true)
  await click(settingsButton('Refresh group'))
  await waitForText('Saved settings')
  expect(bodyText()).toContain('K 19')
  expect(settingsButton('Save').disabled).toBe(true)
  await click(settingsButton('Keep my changes'))
  expect(q<Field>('.settings-fields input[type="number"]')?.value).toBe('19')
  await saveSettings()
  expect(await stored()).toBe('private')
  expect(await (await api(OWNER, endpoint)).json()).toMatchObject({ group: { kFactor: 19 } })
  const gallery = await jsonOf<{ groups: { id: string }[] }>(
    await api(OWNER, '/api/gallery'),
  )
  expect(gallery.groups.some((entry) => entry.id === groupId)).toBe(false)

  // Private → open to view: the request switches appear and the level sticks.
  await openSettings()
  await chooseVisibility(1)
  await waitFor(
    () =>
      qa('[role="dialog"][aria-label="Group settings"] input[type="checkbox"]')
        .length === 2,
    'the request switches',
  )
  await saveSettings()
  expect(await stored()).toBe('transparent')

  // Open to view → public again.
  await openSettings()
  await chooseVisibility(0)
  await saveSettings()
  expect(await stored()).toBe('public')
})

test('joining a public group creates a player at the group average', async () => {
  const { groupId } = await newGroup('Join me', 'public', [
    { name: 'Low', skill: 4 },
    { name: 'High', skill: 8 },
  ])
  const joiner: User = {
    sub: 'vis-joiner',
    name: 'Joiner',
    email: 'joiner@example.test',
  }

  await mount(`/explore`, joiner)
  await waitForText('Join me', 'the public group card')
  const card = qa('button.gallery-card-open').find((entry) =>
    (entry.textContent ?? '').includes('Join me'),
  )
  if (!card) throw new Error('No gallery card')
  await click(card)

  await waitForText('Join group', 'the join action')
  await click(findButton('Join group'))
  await waitForText('Join “Join me”', 'the join dialog')

  const name = q<Field>('input[placeholder="Name on the roster"]')
  const username = q<Field>('input[placeholder="Handle"]')
  if (!name || !username) throw new Error('No player fields')
  await typeInto(name, 'Newcomer')
  await typeInto(username, 'newbie')
  await waitForText('600 elo', 'the average hint')
  await click(findButton('Join and add my player'))

  await waitForText('Newcomer', 'the new roster row')
  await waitFor(
    () => !bodyText().includes('Join group'),
    'the visitor banner to go away',
  )
  // The account is a member now, so the gallery's read-only header is gone.
  expect(bodyText()).not.toContain('Back to Explore')
  expect(bodyText()).toContain('View only')
  const roster = await api(joiner, `/api/groups/${groupId}/players`)
  const body = await jsonOf<{ players: { name: string; elo: number }[] }>(roster)
  expect(body.players.find((player) => player.name === 'Newcomer')?.elo).toBe(600)
})

test('a transparent group with requests off says so instead of offering one', async () => {
  const { groupId } = await newGroup('Quiet group', 'transparent', [
    { name: 'Ada', skill: 5 },
  ])
  expect(
    (
      await api(OWNER, `/api/groups/${groupId}`, 'PATCH', {
        allowCreateRequests: false,
        allowRepresentRequests: false,
      })
    ).status,
  ).toBe(200)

  const viewer: User = {
    sub: 'vis-viewer',
    name: 'Viewer',
    email: 'viewer@example.test',
  }
  await mount('/explore', viewer)
  await waitForText('Quiet group', 'the transparent card')
  const card = qa('button.gallery-card-open').find((entry) =>
    (entry.textContent ?? '').includes('Quiet group'),
  )
  if (!card) throw new Error('No gallery card')
  await click(card)

  await waitForText('Requests are off', 'the closed-requests notice')
  expect(bodyText()).not.toContain('Request a player')
})

test('/me lists the represented player and opens its group', async () => {
  const { groupId } = await newGroup('My public', 'public', [
    { name: 'Seed', skill: 5 },
  ])
  const member: User = {
    sub: 'vis-member',
    name: 'Member',
    email: 'member@example.test',
  }
  const joined = await api(member, `/api/groups/${groupId}/join`, 'POST', {
    player: { name: 'Member player', username: 'memberhandle' },
  })
  expect(joined.status).toBe(201)

  await mount('/me', member)
  await waitForText('My public', 'the represented group')
  await waitForText('@memberhandle', 'the represented username')

  const row = qa('button.me-group').find((entry) =>
    (entry.textContent ?? '').includes('My public'),
  )
  if (!row) throw new Error('No represented-player row')
  await click(row)

  await waitForText('Member player', 'the opened group roster')
  expect(bodyText()).not.toContain('Back to roster')
})
