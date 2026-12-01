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
 * Invite-time player connections, exercised through the real components.
 *
 * `App`, `JoinPanel`, `PlayerClaimForm`, `RequestsDialog`, `ConnectDialog` and
 * `Roster` are rendered into a DOM and driven the way a person drives them:
 * typing, choosing, clicking. The real fetch shim sends every request to the
 * real Hono app and Miniflare D1 in this process, so a mis-wired route, a wrong
 * prop or a missing state fails here — not only in the API tests.
 *
 * Only the OCR engine is stubbed: it is ONNX/WASM and cannot start in this DOM,
 * and nothing in this journey scans a screenshot.
 */

const ORIGIN = 'http://connections.test'
const ACTIVE_GROUP_KEY = 'teammaker.activeGroup.v1'

// Each journey mounts the app, joins and reviews; that is more than a default
// five-second budget can hold on a busy machine.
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
    HTMLTextAreaElement: win.HTMLTextAreaElement,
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

// `App` imports the OCR entry point, which pulls in WASM that cannot load here.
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
        name: 'connections-browser',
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
        env: { DB: { type: 'd1', name: 'teammaker-connections-browser' } },
      },
    },
  ],
  port: 0,
})

let env: Env = {}
let app: ReturnType<typeof createAppFactory>
let currentUser: User | null = null
const originalFetch = globalThis.fetch

/** Every request the rendered components make, for wiring assertions. */
const calls: { method: string; path: string; body: string | null }[] = []

/**
 * This origin's cookies, the way a browser holds them across requests. The app
 * never reads them (the guest cookie is HttpOnly), so the jar lives here rather
 * than in the DOM.
 */
const cookieJar = new Map<string, string>()

function storeCookies(response: Response) {
  const list =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [response.headers.get('set-cookie')].filter(
          (value): value is string => Boolean(value),
        )
  for (const cookie of list) {
    const [pair, ...attributes] = cookie.split(';')
    const index = pair!.indexOf('=')
    if (index <= 0) continue
    const name = pair!.slice(0, index).trim()
    const value = pair!.slice(index + 1).trim()
    const expired = attributes.some((attribute) => {
      const [key, ...rest] = attribute.trim().toLowerCase().split('=')
      return key === 'max-age' && Number(rest.join('=')) <= 0
    })
    if (expired) cookieJar.delete(name)
    else cookieJar.set(name, value)
  }
}

function installFetchShim() {
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input), ORIGIN)
    const request = new Request(url, init)
    calls.push({
      method: request.method,
      path: url.pathname + url.search,
      body: typeof init?.body === 'string' ? init.body : null,
    })
    const headers = new Headers(request.headers)
    if (!headers.has('cookie') && cookieJar.size > 0)
      headers.set(
        'cookie',
        [...cookieJar].map(([name, value]) => `${name}=${value}`).join('; '),
      )
    headers.set('Sec-Fetch-Site', 'same-origin')
    if (!headers.has('Origin') && request.method !== 'GET')
      headers.set('Origin', ORIGIN)
    const response = await app.fetch(new Request(request, { headers }), env)
    storeCookies(response)
    return response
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

/**
 * Calls the real Worker as a chosen identity, outside the rendered app. The
 * request runs inside `act` so a reload the mounted app finishes meanwhile is
 * flushed with the assertion that read the server, as a real tab would.
 */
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

const OWNER: User = { sub: 'conn-owner', name: 'Owner', email: 'owner@example.test' }

async function newGroup(
  name: string,
  players: { name: string; username?: string; skill: number }[],
): Promise<{ groupId: string; players: { id: string; name: string; elo: number }[] }> {
  const created = await api(OWNER, '/api/groups', 'POST', { name })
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

async function inviteToken(groupId: string, role: 'viewer' | 'editor' = 'viewer') {
  const response = await api(OWNER, `/api/groups/${groupId}/invites`, 'POST', {
    role,
  })
  expect(response.status).toBe(201)
  const { invite } = await jsonOf<{ invite: { url: string } }>(response)
  return invite.url.split('/').pop()!
}

/** Joins through the API so the rendered screen can start from a pending state. */
async function apiJoin(token: string, user: User, claim?: unknown) {
  const response = await api(
    user,
    `/api/invites/${token}/accept`,
    'POST',
    claim === undefined ? undefined : { claim, note: 'It is me' },
  )
  expect(response.status).toBe(200)
}

// ── DOM helpers ───────────────────────────────────────────────────────────

const text = () => document.body.textContent ?? ''
const norm = (value: string) => value.replace(/\s+/g, ' ').trim()
const bodyText = () => norm(text())

/**
 * The page re-imports the DOM types while happy-dom brings its own element
 * classes; these shapes are the few pieces a journey actually uses, so the
 * queries below bridge the two typings in one place.
 */
type Field = {
  value: string
  tagName: string
  dispatchEvent(event: unknown): boolean
}
type Clickable = { dispatchEvent(event: unknown): boolean; click?(): void }
type ButtonLike = Clickable & { disabled: boolean }

const q = <T,>(selector: string): T | null =>
  document.querySelector(selector) as unknown as T | null

const qa = (selector: string): Element[] => [
  ...document.querySelectorAll(selector),
]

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

/**
 * Typing as the browser delivers it: the prototype value setter (so React's
 * value tracker sees a change) followed by the input and change events.
 */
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

const choose = async (select: Field, value: string) => {
  await act(async () => {
    select.value = value
    select.dispatchEvent(new win.Event('change', { bubbles: true }))
  })
}

/** Approves the review row whose text names this email. */
const approveRequest = async (email: string) => {
  const row = qa('.request-list li').find((entry) =>
    (entry.textContent ?? '').includes(email),
  )
  if (!row) throw new Error(`No request row for ${email}`)
  const button = [...row.querySelectorAll('button')].find(
    (entry) => norm(entry.textContent ?? '') === 'Approve',
  )
  if (!button) throw new Error(`No Approve button for ${email}`)
  await click(button)
}

const selectRadio = async (input: Clickable) => {
  await act(async () => {
    // A real click runs the radio's activation behaviour (checked + change),
    // which is what React's onChange listens for.
    input.click?.()
  })
}

const radioByLabel = (label: string): Clickable => {
  const found = qa('input[type="radio"]').find(
    (entry) => norm(entry.closest('label')?.textContent ?? '') === label,
  )
  if (!found) throw new Error(`No radio “${label}”`)
  return found as unknown as Clickable
}

const playerSelect = () =>
  q<Field>('select[aria-label="Your player on the roster"]')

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

const openGroup = async (groupId: string, user: User) => {
  win.localStorage.setItem(ACTIVE_GROUP_KEY, groupId)
  await mount('/', user)
}

// ── Lifecycle ─────────────────────────────────────────────────────────────

beforeAll(async () => {
  const db = await runtime.getD1Database('DB')
  env = { DB: db as unknown as D1Database, APP_ORIGIN: ORIGIN }
  app = createApp(async () => currentUser)
  // A 500 here is a defect in the journey under test, so fail with its real
  // error instead of the friendly JSON the browser would show.
  app.onError((error) => {
    throw error
  })
  installFetchShim()
}, 30_000)

beforeEach(async () => {
  await unmount()
  win.localStorage.clear()
  cookieJar.clear()
  calls.length = 0
  currentUser = null
})

afterAll(async () => {
  await unmount()
  globalThis.fetch = originalFetch
  await runtime.dispose()
  win.close()
})

// ── The journey ───────────────────────────────────────────────────────────

test('an invite previews the roster and a link claim joins and files a request', async () => {
  const { groupId, players } = await newGroup('Link claim group', [
    { name: 'Ada', skill: 5 },
  ])
  const ada = players[0]!
  const token = await inviteToken(groupId)
  const joiner: User = {
    sub: 'conn-link-joiner',
    name: 'Link Joiner',
    email: 'link@example.test',
  }

  await mount(`/join/${token}`, joiner)
  await waitForText('Join “Link claim group”', 'the invite preview')

  // The token holder can see the roster before joining...
  expect(bodyText()).toContain("I'm already on the roster")
  expect(
    [...document.querySelectorAll('option')].some((entry) =>
      norm(entry.textContent ?? '').includes('500 elo'),
    ),
  ).toBe(true)
  // ...and the account email is attached, not typed.
  expect(document.querySelector('.claim-email')?.textContent).toBe(
    'link@example.test',
  )
  expect(document.querySelector('input[placeholder="you@example.com"]')).toBeNull()
  expect(
    calls.some(
      (entry) =>
        entry.method === 'GET' && entry.path === `/api/invites/${token}`,
    ),
  ).toBe(true)

  const option = qa('option').find((entry) =>
    norm(entry.textContent ?? '').startsWith('Ada'),
  )
  expect(option).toBeDefined()
  await choose(playerSelect()!, option!.getAttribute('value') ?? '')
  await typeInto(q<Field>('textarea.claim-note')!, 'I am Ada')
  await click(findButton('Send request and join'))

  await waitForText(
    'connect to “Ada” is waiting for an editor',
    'the pending claim notice',
  )
  expect(bodyText()).toContain('Ada')
  // The prompt gives way to the pending notice.
  expect(bodyText()).not.toContain('No player is connected to link@example.test')

  // The claim rode along with the accept; no roster change yet.
  const accept = calls.find(
    (entry) =>
      entry.method === 'POST' &&
      entry.path === `/api/invites/${token}/accept`,
  )
  expect(accept).toBeDefined()
  expect(JSON.parse(accept!.body ?? '{}')).toMatchObject({
    claim: { kind: 'link', playerId: ada.id },
    note: 'I am Ada',
  })

  const roster = await jsonOf<{
    players: { name: string; elo: number; emails: string[] }[]
  }>(await api(OWNER, `/api/groups/${groupId}/players`))
  expect(roster.players).toHaveLength(1)
  expect(roster.players[0]).toMatchObject({ name: 'Ada', elo: 500, emails: [] })

  const pending = await jsonOf<{
    requests: {
      kind: string
      email: string
      note: string
      playerName: string | null
      isYou: boolean
    }[]
  }>(await api(OWNER, `/api/groups/${groupId}/player-requests`))
  expect(pending.requests).toHaveLength(1)
  expect(pending.requests[0]).toMatchObject({
    kind: 'link',
    email: 'link@example.test',
    note: 'I am Ada',
    playerName: 'Ada',
  })

  // Membership was granted immediately, at the link's role.
  const groups = await jsonOf<{ groups: { id: string; role: string }[] }>(
    await api(joiner, '/api/groups'),
  )
  expect(groups.groups.find((entry) => entry.id === groupId)?.role).toBe(
    'viewer',
  )
})

test('a new-player claim needs both details, carries no elo, and waits for approval', async () => {
  const { groupId } = await newGroup('Create claim group', [
    { name: 'Ada', skill: 5 },
  ])
  const token = await inviteToken(groupId)
  const joiner: User = {
    sub: 'conn-create-joiner',
    name: 'Create Joiner',
    email: 'create@example.test',
  }

  await mount(`/join/${token}`, joiner)
  await waitForText('Join “Create claim group”', 'the invite preview')
  await selectRadio(radioByLabel("I'm new here"))
  await waitFor(
    () => q<Field>('input[placeholder="Name on the roster"]') !== null,
    'the new-player fields',
  )
  expect(bodyText()).toContain('0 elo with no tags')

  // Neither detail alone is enough to send.
  const submit = findButton('Send request and join')
  expect(submit.disabled).toBe(true)
  await typeInto(
    q<Field>('input[placeholder="Name on the roster"]')!,
    'Nova',
  )
  expect(findButton('Send request and join').disabled).toBe(true)
  await typeInto(q<Field>('input[placeholder="Handle"]')!, 'nova')
  expect(findButton('Send request and join').disabled).toBe(false)
  await click(findButton('Send request and join'))

  await waitForText(
    'add “Nova” is waiting for an editor',
    'the new-player claim notice',
  )
  // Only the existing roster is on screen: the request has not been applied.
  expect(document.querySelectorAll('.player-row')).toHaveLength(1)
  expect(
    [...document.querySelectorAll('.player-row')].some((row) =>
      (row.textContent ?? '').includes('Nova'),
    ),
  ).toBe(false)

  const roster = await jsonOf<{ players: { name: string }[] }>(
    await api(OWNER, `/api/groups/${groupId}/players`),
  )
  expect(roster.players.map((player) => player.name)).toEqual(['Ada'])

  const pending = await jsonOf<{
    requests: {
      kind: string
      name: string | null
      username: string | null
      email: string
    }[]
  }>(await api(OWNER, `/api/groups/${groupId}/player-requests`))
  expect(pending.requests).toHaveLength(1)
  expect(pending.requests[0]).toMatchObject({
    kind: 'create',
    name: 'Nova',
    username: 'nova',
    email: 'create@example.test',
  })
})

test('joining without connecting leaves a prompt that files, blocks approval and cancels', async () => {
  const { groupId, players } = await newGroup('Skip group', [
    { name: 'Ada', skill: 5 },
  ])
  const token = await inviteToken(groupId)
  const skipper: User = {
    sub: 'conn-skipper',
    name: 'Skipper',
    email: 'skip@example.test',
  }

  await mount(`/join/${token}`, skipper)
  await waitForText('Join “Skip group”', 'the invite preview')
  await click(findButton('Join group'))
  await waitForText(
    'No player is connected to skip@example.test in this group.',
    'the connect prompt',
  )

  // A viewer files requests but has no review surface.
  expect(
    [...document.querySelectorAll('button')].some((entry) =>
      norm(entry.textContent ?? '').startsWith('Requests'),
    ),
  ).toBe(false)

  let requests = await jsonOf<{
    requests: { id: string; email: string }[]
  }>(await api(skipper, `/api/groups/${groupId}/player-requests`))
  expect(requests.requests).toHaveLength(0)

  await click(findButton('Connect a player'))
  await waitForText(
    'Ask an editor to connect your email to the player you play as.',
    'the connect dialog',
  )
  const option = qa('option').find((entry) =>
    norm(entry.textContent ?? '').startsWith('Ada'),
  )
  expect(option).toBeDefined()
  await choose(playerSelect()!, option!.getAttribute('value') ?? '')
  await click(findButton('Send request'))
  await waitForText(
    'Request sent. A group editor will apply it.',
    'the sent state',
  )
  await click(findButton('Done'))
  await waitForText(
    'connect to “Ada” is waiting for an editor',
    'the pending claim notice',
  )
  // Pending claims take the place of the prompt; it returns after cancelling.
  expect(bodyText()).not.toContain(
    'No player is connected to skip@example.test in this group.',
  )

  requests = await jsonOf<{ requests: { id: string; email: string }[] }>(
    await api(skipper, `/api/groups/${groupId}/player-requests`),
  )
  expect(requests.requests).toHaveLength(1)

  // Filing is allowed for a viewer; applying is not, even by hand.
  const own = requests.requests[0]!.id
  expect(
    (
      await api(
        skipper,
        `/api/groups/${groupId}/player-requests/${own}/approve`,
        'POST',
      )
    ).status,
  ).toBe(403)

  // Nor may a viewer dismiss somebody else's claim.
  const other: User = {
    sub: 'conn-other-member',
    name: 'Other Member',
    email: 'other@example.test',
  }
  await apiJoin(await inviteToken(groupId), other, {
    kind: 'link',
    playerId: players[0]!.id,
  })
  const all = await jsonOf<{ requests: { id: string; email: string }[] }>(
    await api(OWNER, `/api/groups/${groupId}/player-requests`),
  )
  const theirs = all.requests.find((entry) => entry.email === 'other@example.test')!
  expect(
    (
      await api(
        skipper,
        `/api/groups/${groupId}/player-requests/${theirs.id}`,
        'DELETE',
      )
    ).status,
  ).toBe(403)

  // The viewer's own claim is still there, and they can withdraw it from the tab.
  expect((await api(skipper, `/api/groups/${groupId}/player-requests`)).status).toBe(
    200,
  )
  await click(findButton('Cancel request'))
  await waitForText(
    'No player is connected to skip@example.test in this group.',
    'the connect prompt after cancelling',
  )
  expect(bodyText()).not.toContain('waiting for an editor')
  requests = await jsonOf<{ requests: { id: string; email: string }[] }>(
    await api(skipper, `/api/groups/${groupId}/player-requests`),
  )
  expect(requests.requests).toHaveLength(0)
})

test('a member without an account email can still ask to be connected, and approval links it', async () => {
  const { groupId, players } = await newGroup('No email group', [
    { name: 'Ada', skill: 5 },
  ])
  const ada = players[0]!
  const token = await inviteToken(groupId)
  const noEmail: User = { sub: 'conn-no-email', name: 'No Email' }

  // The invite page asks this account for an address; there is none to show.
  await mount(`/join/${token}`, noEmail)
  await waitForText('Join “No email group”', 'the invite preview')
  expect(document.querySelector('.claim-email')).toBeNull()
  expect(q<Field>('input[placeholder="you@example.com"]')).not.toBeNull()

  await click(findButton('Join group'))
  await waitForText(
    'No player is connected to your account yet.',
    'the connect prompt',
  )

  // A supplied address is reachable here, but the server validates it.
  expect(
    (
      await api(noEmail, `/api/groups/${groupId}/player-requests`, 'POST', {
        claim: { kind: 'link', playerId: ada.id },
        email: 'not-an-email',
      })
    ).status,
  ).toBe(400)

  await click(findButton('Connect a player'))
  await waitForText(
    'Ask an editor to connect your email to the player you play as.',
    'the connect dialog',
  )
  // Still no read-only account address in the form.
  expect(document.querySelector('.claim-email')).toBeNull()

  const option = qa('option').find((entry) =>
    norm(entry.textContent ?? '').startsWith('Ada'),
  )
  expect(option).toBeDefined()
  await choose(playerSelect()!, option!.getAttribute('value') ?? '')
  // A player alone is not enough: the request needs an address to link.
  expect(findButton('Send request').disabled).toBe(true)
  await typeInto(
    q<Field>('input[placeholder="you@example.com"]')!,
    'member@example.test',
  )
  expect(findButton('Send request').disabled).toBe(false)
  await click(findButton('Send request'))
  await waitForText(
    'Request sent. A group editor will apply it.',
    'the sent state',
  )

  const filed = calls
    .filter(
      (entry) =>
        entry.method === 'POST' &&
        entry.path === `/api/groups/${groupId}/player-requests`,
    )
    .at(-1)
  expect(filed).toBeDefined()
  expect(JSON.parse(filed!.body ?? '{}')).toMatchObject({
    claim: { kind: 'link', playerId: ada.id },
    email: 'member@example.test',
  })

  await click(findButton('Done'))
  await waitForText(
    'connect to “Ada” is waiting for an editor',
    'the pending claim notice',
  )
  expect(bodyText()).not.toContain('No player is connected to your account yet.')

  const pending = await jsonOf<{
    requests: { id: string; email: string; kind: string }[]
  }>(await api(OWNER, `/api/groups/${groupId}/player-requests`))
  expect(pending.requests).toHaveLength(1)
  expect(pending.requests[0]).toMatchObject({
    kind: 'link',
    email: 'member@example.test',
  })

  // The editor applies it from the review queue, and the email is linked.
  await unmount()
  await openGroup(groupId, OWNER)
  await waitForText('Requests (1)', 'the requests badge')
  await click(findButton('Requests (1)'))
  await waitForText('Connect this email to “Ada”.', 'the review dialog')
  expect(bodyText()).toContain('No Email')
  expect(bodyText()).toContain('member@example.test')
  await click(findButton('Approve'))
  await waitForText('No requests are waiting.', 'the empty queue')
  await click(findButton('Done'))

  const roster = await jsonOf<{
    players: { name: string; email: string[]; emails: string[] }[]
  }>(await api(OWNER, `/api/groups/${groupId}/players`))
  expect(roster.players).toHaveLength(1)
  expect(roster.players[0]!.emails).toEqual(['member@example.test'])

  // The approval follows the account, not the browser: a different device has
  // no local memory of the address, yet the prompt stays away.
  expect(
    (
      await jsonOf<{ connected: boolean }>(
        await api(noEmail, `/api/groups/${groupId}/player-requests`),
      )
    ).connected,
  ).toBe(true)
  await unmount()
  win.localStorage.clear()
  await openGroup(groupId, noEmail)
  await waitForText('Ada', 'the roster')
  expect(bodyText()).not.toContain('No player is connected to your account yet.')
  expect(bodyText()).not.toContain('Connect a player')

  // The approved claim identifies the player even though the account has no
  // email of its own: the roster marks it and the header offers the shortcut.
  expect(document.querySelector('.player-you')?.textContent).toBe('You')
  await click(q<ButtonLike>('.account-trigger')!)
  await click(findButton('Player profile'))
  await waitFor(
    () => document.querySelector('.profile-you') !== null,
    'the profile dialog for the connected player',
  )
  expect(bodyText()).toContain('No rated matches yet')
  await click(findButton('Close'))
  await waitFor(
    () => document.querySelector('.profile-you') === null,
    'the closed profile',
  )

  // The roster name is the other way in: it opens the same profile.
  await click(document.querySelector('.player-name')!)
  await waitFor(
    () => document.querySelector('.profile-you') !== null,
    'the profile opened from the roster name',
  )
  await click(findButton('Close'))
  await waitFor(
    () => document.querySelector('.profile-you') === null,
    'the closed profile again',
  )
})

test('a no-email invite visitor supplies an address for a link claim and a create claim', async () => {
  const { groupId, players } = await newGroup('No email invite group', [
    { name: 'Ada', skill: 5 },
  ])
  const ada = players[0]!
  const token = await inviteToken(groupId)
  const linker: User = { sub: 'conn-join-link-no-email', name: 'Link No Email' }
  const creator: User = { sub: 'conn-join-create-no-email', name: 'Create No Email' }
  const emailField = () => q<Field>('input[placeholder="you@example.com"]')!

  await mount(`/join/${token}`, linker)
  await waitForText('Join “No email invite group”', 'the invite preview')
  // There is no account address to show, so the visitor types one.
  expect(document.querySelector('.claim-email')).toBeNull()
  expect(emailField()).not.toBeNull()

  const option = qa('option').find((entry) =>
    norm(entry.textContent ?? '').startsWith('Ada'),
  )
  expect(option).toBeDefined()
  await choose(playerSelect()!, option!.getAttribute('value') ?? '')

  // A malformed address is named as such and cannot be sent.
  await typeInto(emailField(), 'not-an-email')
  expect(bodyText()).toContain('That does not look like an email address yet.')
  expect(findButton('Send request and join').disabled).toBe(true)

  const rejected = await api(linker, `/api/invites/${token}/accept`, 'POST', {
    claim: { kind: 'link', playerId: ada.id },
    email: 'not-an-email',
  })
  expect(rejected.status).toBe(400)
  expect(await jsonOf<{ error: string }>(rejected)).toMatchObject({
    error: 'That does not look like an email address.',
  })

  // A real one is trimmed and lowercased before it leaves the form.
  await typeInto(emailField(), ' Link.NoEmail@Example.Test ')
  expect(bodyText()).not.toContain('That does not look like an email address yet.')
  expect(findButton('Send request and join').disabled).toBe(false)
  await click(findButton('Send request and join'))
  await waitForText(
    'Your request to connect to “Ada” is waiting for an editor.',
    'the pending link claim',
  )

  const linkAccept = calls
    .filter(
      (entry) =>
        entry.method === 'POST' && entry.path === `/api/invites/${token}/accept`,
    )
    .at(-1)
  expect(linkAccept).toBeDefined()
  expect(JSON.parse(linkAccept!.body ?? '{}')).toMatchObject({
    claim: { kind: 'link', playerId: ada.id },
    email: 'link.noemail@example.test',
  })

  const linkRow = await env
    .DB!.prepare(
      'SELECT email, kind FROM group_player_requests WHERE group_id = ? AND requester_sub = ?',
    )
    .bind(groupId, linker.sub)
    .first<{ email: string; kind: string }>()
  expect(linkRow).toMatchObject({
    email: 'link.noemail@example.test',
    kind: 'link',
  })

  // The same invite, a second account-less visitor proposing a new player.
  await unmount()
  await mount(`/join/${token}`, creator)
  await waitForText('Join “No email invite group”', 'the invite preview again')
  expect(document.querySelector('.claim-email')).toBeNull()

  await selectRadio(radioByLabel("I'm new here"))
  await typeInto(q<Field>('input[placeholder="Name on the roster"]')!, 'Nova')
  await typeInto(q<Field>('input[placeholder="Handle"]')!, 'nova')
  await typeInto(emailField(), ' New.Player@Example.Test ')
  expect(findButton('Send request and join').disabled).toBe(false)
  await click(findButton('Send request and join'))
  await waitForText(
    'Your request to add “Nova” is waiting for an editor.',
    'the pending create claim',
  )

  const createAccept = calls
    .filter(
      (entry) =>
        entry.method === 'POST' && entry.path === `/api/invites/${token}/accept`,
    )
    .at(-1)
  expect(createAccept).toBeDefined()
  expect(JSON.parse(createAccept!.body ?? '{}')).toMatchObject({
    claim: { kind: 'create', name: 'Nova', username: 'nova' },
    email: 'new.player@example.test',
  })

  const pendingRows = await env
    .DB!.prepare(
      'SELECT requester_sub, email, kind FROM group_player_requests WHERE group_id = ?',
    )
    .bind(groupId)
    .all<{ requester_sub: string; email: string; kind: string }>()
  expect(pendingRows.results).toHaveLength(2)
  expect(pendingRows.results).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        requester_sub: linker.sub,
        email: 'link.noemail@example.test',
        kind: 'link',
      }),
      expect.objectContaining({
        requester_sub: creator.sub,
        email: 'new.player@example.test',
        kind: 'create',
      }),
    ]),
  )

  // An editor applies both from the queue.
  await unmount()
  await openGroup(groupId, OWNER)
  await waitForText('Requests (2)', 'the requests badge')
  await click(findButton('Requests (2)'))
  await waitForText('Connect this email to “Ada”.', 'the review dialog')
  expect(bodyText()).toContain('link.noemail@example.test')
  expect(bodyText()).toContain('Add “Nova” (@nova) as a new player at 0 elo.')
  expect(bodyText()).toContain('new.player@example.test')

  await approveRequest('link.noemail@example.test')
  await waitFor(() => qa('.request-list li').length === 1, 'the applied link claim')

  // The link attaches the address to the existing player; nobody is added.
  const linked = await jsonOf<{
    players: { name: string; elo: number; emails: string[] }[]
  }>(await api(OWNER, `/api/groups/${groupId}/players`))
  expect(linked.players).toHaveLength(1)
  expect(linked.players[0]).toMatchObject({
    name: 'Ada',
    elo: 500,
    emails: ['link.noemail@example.test'],
  })

  await approveRequest('new.player@example.test')
  await waitForText('No requests are waiting.', 'the empty queue')
  await click(findButton('Done'))
  await waitFor(
    () => bodyText().includes('new.player@example.test'),
    'the roster email line',
  )

  const roster = await jsonOf<{
    players: { name: string; elo: number; skill: number; tags: string[]; emails: string[] }[]
  }>(await api(OWNER, `/api/groups/${groupId}/players`))
  expect(roster.players).toHaveLength(2)
  expect(roster.players.find((player) => player.name === 'Ada')).toMatchObject({
    elo: 500,
    emails: ['link.noemail@example.test'],
  })
  expect(roster.players.find((player) => player.name === 'Nova')).toMatchObject({
    elo: 0,
    skill: 1,
    tags: [],
    emails: ['new.player@example.test'],
  })

  const nova = await env
    .DB!.prepare(
      'SELECT owner_sub, elo, base_elo, skill FROM players WHERE group_id = ? AND name = ?',
    )
    .bind(groupId, 'Nova')
    .first<{ owner_sub: string; elo: number; base_elo: number; skill: number }>()
  expect(nova).toMatchObject({
    owner_sub: creator.sub,
    elo: 0,
    base_elo: 0,
    skill: 1,
  })

  // A create request never records a player id, but the proposer's account
  // still recognises the player it made on a fresh device.
  expect(
    (
      await jsonOf<{ connected: boolean }>(
        await api(creator, `/api/groups/${groupId}/player-requests`),
      )
    ).connected,
  ).toBe(true)
  await unmount()
  win.localStorage.clear()
  await openGroup(groupId, creator)
  await waitForText('Nova', 'the roster')
  expect(bodyText()).not.toContain('No player is connected to your account yet.')
  expect(bodyText()).not.toContain('Connect a player')
})

test('an editor approves a link claim and the roster shows the connected email', async () => {
  const { groupId, players } = await newGroup('Approve link group', [
    { name: 'Ada', skill: 5 },
  ])
  const token = await inviteToken(groupId)
  const requester: User = {
    sub: 'conn-link-requester',
    name: 'Link Requester',
    email: 'requester@example.test',
  }
  await apiJoin(token, requester, { kind: 'link', playerId: players[0]!.id })

  await openGroup(groupId, OWNER)
  await waitForText('Requests (1)', 'the requests badge')
  await click(findButton('Requests (1)'))
  await waitForText('Player requests', 'the review dialog')
  expect(bodyText()).toContain('Link Requester')
  expect(bodyText()).toContain('requester@example.test')
  expect(bodyText()).toContain('“It is me”')
  expect(bodyText()).toContain('Connect this email to “Ada”.')
  // The request names the invite link it arrived through.
  expect(bodyText()).toContain('Joined with a viewer link created')
  expect(
    [...document.querySelectorAll('button')].some(
      (entry) => norm(entry.textContent ?? '') === 'Copy link',
    ),
  ).toBe(true)

  await click(findButton('Approve'))
  await waitForText('No requests are waiting.', 'the empty queue')

  // The roster row behind the dialog now carries the email.
  await waitFor(
    () =>
      (document.querySelector('.player-emails-line')?.textContent ?? '').includes(
        'requester@example.test',
      ),
    'the roster email line',
  )

  const roster = await jsonOf<{
    players: { name: string; elo: number; emails: string[] }[]
  }>(await api(OWNER, `/api/groups/${groupId}/players`))
  expect(roster.players).toHaveLength(1)
  expect(roster.players[0]).toMatchObject({
    name: 'Ada',
    elo: 500,
    emails: ['requester@example.test'],
  })

  await click(findButton('Done'))
  await waitFor(() => !bodyText().includes('Player requests'), 'the closed dialog')
  expect(bodyText()).toContain('requester@example.test')

  // The share list says which link brought the requester in.
  await click(findButton('Share'))
  await waitForText('People with access', 'the share dialog')
  expect(bodyText()).toContain('joined via a viewer link')
  await click(findButton('Done'))
  await waitFor(() => !bodyText().includes('People with access'), 'the closed share dialog')
})

test('an editor assigns a member to a player from the share menu', async () => {
  const { groupId, players } = await newGroup('Share assignment group', [
    { name: 'Ada', skill: 5 },
    { name: 'Bo', skill: 7 },
  ])
  const editor: User = {
    sub: 'conn-assign-editor',
    name: 'Ed Editor',
    email: 'editor@example.test',
  }
  const viewer: User = {
    sub: 'conn-assign-viewer',
    name: 'Vic Viewer',
    email: 'viewer@example.test',
  }
  await apiJoin(await inviteToken(groupId, 'editor'), editor)
  await apiJoin(await inviteToken(groupId, 'viewer'), viewer)

  await openGroup(groupId, editor)
  await waitForText('Ada', 'the roster')
  await click(findButton('Share'))
  await waitForText('People with access', 'the share menu')

  // Editors assign players; link and role management stay with the owner.
  expect(
    qa('button').some((entry) => norm(entry.textContent ?? '') === 'Create invite link'),
  ).toBe(false)

  const picker = () =>
    q<HTMLSelectElement>('select[aria-label="Player for Vic Viewer"]')
  expect(picker()).not.toBeNull()
  expect(picker()!.value).toBe('')

  const ada = players.find((player) => player.name === 'Ada')!
  await choose(picker() as unknown as Field, ada.id)
  await waitFor(() => picker()?.value === ada.id, 'the assigned player')

  const assigned = await jsonOf<{
    group: { members: { id: string; player?: { id: string; name: string } }[] }
  }>(await api(editor, `/api/groups/${groupId}`))
  expect(
    assigned.group.members.find((member) => member.id === viewer.sub)?.player,
  ).toEqual({ id: ada.id, name: 'Ada' })

  // Clearing the choice disconnects the person and keeps the player.
  await choose(picker() as unknown as Field, '')
  await waitFor(() => picker()?.value === '', 'the cleared assignment')
  const cleared = await jsonOf<{
    group: { members: { id: string; player?: unknown }[] }
  }>(await api(editor, `/api/groups/${groupId}`))
  expect(
    cleared.group.members.find((member) => member.id === viewer.sub)?.player,
  ).toBeUndefined()
  const roster = await jsonOf<{ players: { name: string }[] }>(
    await api(editor, `/api/groups/${groupId}/players`),
  )
  expect(roster.players.map((player) => player.name)).toEqual(['Ada', 'Bo'])

  await click(findButton('Done'))
})

test('an approved new player starts at literal 0 elo with no tags and the proposer as owner', async () => {
  const { groupId } = await newGroup('Approve create group', [
    { name: 'Ada', skill: 5 },
  ])
  const token = await inviteToken(groupId)
  const requester: User = {
    sub: 'conn-create-requester',
    name: 'Nova Requester',
    email: 'nova@example.test',
  }
  await apiJoin(token, requester, {
    kind: 'create',
    name: 'Nova',
    username: 'nova',
  })

  await openGroup(groupId, OWNER)
  await waitForText('Requests (1)', 'the requests badge')
  await click(findButton('Requests (1)'))
  await waitForText(
    'Add “Nova” (@nova) as a new player at 0 elo.',
    'the create request copy',
  )
  await click(findButton('Approve'))
  await waitForText('No requests are waiting.', 'the empty queue')

  await waitFor(
    () => document.querySelector('[aria-label="Advanced elo for Nova: 0"]') !== null,
    'the 0-elo badge',
  )
  expect(document.querySelectorAll('.player-row')).toHaveLength(2)
  expect(
    document.querySelector('[aria-label="Tags for Nova: none yet"]'),
  ).not.toBeNull()
  expect(bodyText()).toContain('nova@example.test')

  const roster = await jsonOf<{
    players: {
      name: string
      elo: number
      skill: number
      tags: string[]
      emails: string[]
    }[]
  }>(await api(OWNER, `/api/groups/${groupId}/players`))
  expect(roster.players.find((player) => player.name === 'Nova')).toMatchObject({
    elo: 0,
    skill: 1,
    tags: [],
    emails: ['nova@example.test'],
  })

  // The requester owns the row and the replay anchor is the same literal 0.
  const row = await env.DB!.prepare(
    'SELECT owner_sub, base_elo, skill FROM players WHERE group_id = ? AND name = ?',
  )
    .bind(groupId, 'Nova')
    .first<{ owner_sub: string; base_elo: number; skill: number }>()
  expect(row).toMatchObject({
    owner_sub: 'conn-create-requester',
    base_elo: 0,
    skill: 1,
  })
})

test('an editor dismisses a request, and a requester cancels their own', async () => {
  const { groupId, players } = await newGroup('Dismiss group', [
    { name: 'Ada', skill: 5 },
  ])
  const ghostToken = await inviteToken(groupId)
  const ghost: User = {
    sub: 'conn-ghost',
    name: 'Ghost Requester',
    email: 'ghost@example.test',
  }
  await apiJoin(ghostToken, ghost, {
    kind: 'create',
    name: 'Ghost',
    username: 'ghost',
  })

  await openGroup(groupId, OWNER)
  await waitForText('Requests (1)', 'the requests badge')
  await click(findButton('Requests (1)'))
  await waitForText('Ghost Requester', 'the request row')
  expect(bodyText()).toContain('Add “Ghost” (@ghost) as a new player at 0 elo.')
  await click(findButton('Dismiss'))
  await waitForText('No requests are waiting.', 'the empty queue')
  expect(bodyText()).not.toContain('Ghost Requester')
  expect(document.querySelector('[aria-label="Advanced elo for Ghost: 0"]')).toBeNull()

  let roster = await jsonOf<{ players: { name: string }[] }>(
    await api(OWNER, `/api/groups/${groupId}/players`),
  )
  expect(roster.players.map((player) => player.name)).toEqual(['Ada'])
  let requests = await jsonOf<{ requests: unknown[] }>(
    await api(OWNER, `/api/groups/${groupId}/player-requests`),
  )
  expect(requests.requests).toHaveLength(0)

  await unmount()

  // A member with a pending claim can withdraw it.
  const canceler: User = {
    sub: 'conn-canceler',
    name: 'Cancel User',
    email: 'cancel@example.test',
  }
  await apiJoin(await inviteToken(groupId), canceler, {
    kind: 'link',
    playerId: players[0]!.id,
  })
  await openGroup(groupId, canceler)
  await waitForText(
    'connect to “Ada” is waiting for an editor',
    'the pending claim notice',
  )
  await click(findButton('Cancel request'))
  await waitForText(
    'No player is connected to cancel@example.test in this group.',
    'the connect prompt after cancelling',
  )
  expect(bodyText()).not.toContain('waiting for an editor')
  requests = await jsonOf<{ requests: unknown[] }>(
    await api(canceler, `/api/groups/${groupId}/player-requests`),
  )
  expect(requests.requests).toHaveLength(0)
})

test('replaying an approved link claim from another device changes nothing', async () => {
  const { groupId, players } = await newGroup('Replay group', [
    { name: 'Ada', skill: 5 },
  ])
  const ada = players[0]!
  const token = await inviteToken(groupId)
  // Two accounts share one address: allowed by design, and the realistic way
  // the same claim reaches an editor twice.
  const first: User = {
    sub: 'conn-replay-one',
    name: 'Replay One',
    email: 'shared@example.test',
  }
  const second: User = {
    sub: 'conn-replay-two',
    name: 'Replay Two',
    email: 'shared@example.test',
  }

  const fileLinkClaim = async (user: User) => {
    await unmount()
    await mount(`/join/${token}`, user)
    await waitForText('Join “Replay group”', 'the invite preview')
    const option = qa('option').find((entry) =>
      norm(entry.textContent ?? '').startsWith('Ada'),
    )
    expect(option).toBeDefined()
    await choose(playerSelect()!, option!.getAttribute('value') ?? '')
    await click(findButton('Send request and join'))
    await waitForText(
      'Your request to connect to “Ada” is waiting for an editor.',
      'the pending claim',
    )
  }

  await fileLinkClaim(first)
  await fileLinkClaim(second)

  const pending = await env
    .DB!.prepare(
      "SELECT id, requester_sub FROM group_player_requests WHERE group_id = ? AND status = 'pending'",
    )
    .bind(groupId)
    .all<{ id: string; requester_sub: string }>()
  expect(pending.results).toHaveLength(2)

  const linkedEmails = async () =>
    (
      await env
        .DB!.prepare(
          'SELECT email FROM group_player_emails WHERE group_id = ? AND player_id = ?',
        )
        .bind(groupId, ada.id)
        .all<{ email: string }>()
    ).results

  await unmount()
  await openGroup(groupId, OWNER)
  await waitForText('Requests (2)', 'the requests badge')
  await click(findButton('Requests (2)'))
  await waitForText('Connect this email to “Ada”.', 'the review dialog')

  await approveRequest('Replay One')
  await waitFor(() => qa('.request-list li').length === 1, 'the first approval')
  expect(await linkedEmails()).toEqual([{ email: 'shared@example.test' }])

  // The same address from the other account: approving applies nothing new.
  await approveRequest('Replay Two')
  await waitForText('No requests are waiting.', 'the empty queue')
  await click(findButton('Done'))
  expect(await linkedEmails()).toHaveLength(1)

  const approved = await env
    .DB!.prepare(
      "SELECT COUNT(*) AS total FROM group_player_requests WHERE group_id = ? AND status = 'approved'",
    )
    .bind(groupId)
    .first<{ total: number }>()
  expect(approved?.total).toBe(2)

  // Another device replays the whole claim: it joins, files nothing, and the
  // page reports no error.
  await unmount()
  const replayAccept = await api(first, `/api/invites/${token}/accept`, 'POST', {
    claim: { kind: 'link', playerId: ada.id },
  })
  expect(replayAccept.status).toBe(200)
  const replayBody = await jsonOf<{ group: { id: string }; request: unknown }>(
    replayAccept,
  )
  expect(replayBody.group.id).toBe(groupId)
  expect(replayBody.request).toBeNull()

  await mount(`/join/${token}`, first)
  await waitForText('Join “Replay group”', 'the invite preview again')
  const option = qa('option').find((entry) =>
    norm(entry.textContent ?? '').startsWith('Ada'),
  )
  expect(option).toBeDefined()
  await choose(playerSelect()!, option!.getAttribute('value') ?? '')
  await click(findButton('Send request and join'))
  await waitFor(() => document.querySelector('.join-dialog') === null, 'the group view')
  expect(document.querySelector('.error')).toBeNull()
  expect(bodyText()).not.toContain('already connected')

  const openRequests = await env
    .DB!.prepare(
      "SELECT COUNT(*) AS total FROM group_player_requests WHERE group_id = ? AND status = 'pending'",
    )
    .bind(groupId)
    .first<{ total: number }>()
  expect(openRequests?.total).toBe(0)
  expect(await linkedEmails()).toEqual([{ email: 'shared@example.test' }])

  const roster = await jsonOf<{
    players: { name: string; elo: number; emails: string[] }[]
  }>(await api(OWNER, `/api/groups/${groupId}/players`))
  expect(roster.players).toHaveLength(1)
  expect(roster.players[0]).toMatchObject({
    name: 'Ada',
    elo: 500,
    emails: ['shared@example.test'],
  })
})

test('the roster editor connects and disconnects player emails', async () => {
  const { groupId } = await newGroup('Email group', [{ name: 'Ada', skill: 5 }])
  await openGroup(groupId, OWNER)
  await waitForText('Ada', 'the roster')

  // The name opens the profile, so the row carries its own Edit action.
  expect(
    document.querySelector('button.player-edit')?.getAttribute('aria-label'),
  ).toBe('Edit Ada')
  await click(findButton('Edit'))
  await waitForText('Connected emails', 'the player details editor')
  expect(bodyText()).toContain('No emails connected.')

  await typeInto(
    q<Field>('input[aria-label="Email to connect to Ada"]')!,
    'first@example.test',
  )
  await click(findButton('Connect'))
  await waitFor(
    () => bodyText().includes('first@example.test'),
    'the first email chip',
  )
  expect(
    (
      await jsonOf<{ players: { emails: string[] }[] }>(
        await api(OWNER, `/api/groups/${groupId}/players`),
      )
    ).players[0]!.emails,
  ).toEqual(['first@example.test'])

  // A successful connect clears the field; typing before that lands would be
  // wiped by the clear, so wait for the settled form first.
  await waitFor(() => findButton('Connect').disabled, 'the cleared email field')
  await typeInto(
    q<Field>('input[aria-label="Email to connect to Ada"]')!,
    'second@example.test',
  )
  await waitFor(() => !findButton('Connect').disabled, 'a ready email field')
  await click(findButton('Connect'))
  await waitFor(
    () => bodyText().includes('second@example.test'),
    'the second email chip',
  )

  // Outside the editor the row lists them too.
  await click(findButton('Cancel'))
  await waitFor(
    () =>
      (document.querySelector('.player-emails-line')?.textContent ?? '').includes(
        'second@example.test',
      ),
    'the roster email line',
  )
  expect(norm(document.querySelector('.player-emails-line')?.textContent ?? '')).toBe(
    'first@example.test · second@example.test',
  )

  await click(findButton('Edit'))
  await waitForText('Connected emails', 'the editor again')
  await click(
    document.querySelector(
      'button[aria-label="Disconnect first@example.test from Ada"]',
    )!,
  )
  await waitFor(
    () => !bodyText().includes('first@example.test'),
    'the disconnected email',
  )
  expect(
    (
      await jsonOf<{ players: { emails: string[] }[] }>(
        await api(OWNER, `/api/groups/${groupId}/players`),
      )
    ).players[0]!.emails,
  ).toEqual(['second@example.test'])
})

test('a device-only roster still offers Edit on each player', async () => {
  // No account and no group: the roster lives in this browser, where a name
  // already opens the editor. The row keeps the explicit Edit action a shared
  // roster shows, so the affordance does not appear and vanish with sign-in.
  await mount('/', null)
  await waitForText('This device only', 'the device-only header')
  await waitFor(
    () => q('input[aria-label="New player name"]') !== null,
    'the device-only add form',
  )

  await typeInto(q<Field>('input[aria-label="New player name"]')!, 'Ada')
  await waitFor(() => !findButton('Add').disabled, 'a ready Add button')
  // The device store answers after a tick, so settle it inside the act that
  // pressed Add rather than leaving the row's arrival outside one.
  await act(async () => {
    findButton('Add').dispatchEvent(
      new win.MouseEvent('click', { bubbles: true }),
    )
    await new Promise((resolve) => setTimeout(resolve, 0))
  })
  await waitForText('Ada', 'the player row')

  const edit = q<Element>('button.player-edit')
  expect(edit?.getAttribute('aria-label')).toBe('Edit Ada')
  await click(edit)
  await waitFor(
    () => q('input[aria-label="Name for Ada"]') !== null,
    'the details editor',
  )
})

test('an invite opens read-only to a guest with no account and no player chosen', async () => {
  const { groupId } = await newGroup('Guest browse group', [
    { name: 'Ada', skill: 5 },
  ])
  const token = await inviteToken(groupId)

  // A signed-out visitor sees the invitation, not a sign-in wall.
  await mount(`/join/${token}`, null)
  await waitForText('Join “Guest browse group”', 'the invite preview')
  expect(bodyText()).toContain('Continue as guest')
  expect(bodyText()).not.toContain('Which player are you?')
  expect(document.querySelector('select[aria-label="Your player on the roster"]')).toBeNull()

  await click(findButton('Continue as guest'))
  await waitForText('Ada', 'the guest roster')

  // The group opens read-only, with its own name in the header and no share
  // controls; the roster and the builder stay usable.
  expect(bodyText()).toContain('as a guest')
  expect(bodyText()).toContain('500')
  expect(
    qa('button').some((entry) =>
      ['Share', 'Settings', 'Tags'].includes(norm(entry.textContent ?? '')),
    ),
  ).toBe(false)
  await click(findButton('Mark Unavailable'))
  await waitFor(
    () =>
      qa('button').some(
        (entry) =>
          norm(entry.textContent ?? '') === 'Unavailable' &&
          entry.getAttribute('aria-pressed') === 'true',
      ),
    'the local availability toggle',
  )

  // Joining as a guest wrote nothing to the group: the only POST was the seat.
  expect(
    calls.filter(
      (entry) => entry.method !== 'GET' && !entry.path.endsWith('/guest'),
    ),
  ).toEqual([])
  const roster = await jsonOf<{ players: { name: string; elo: number }[] }>(
    await api(OWNER, `/api/groups/${groupId}/players`),
  )
  expect(roster.players).toMatchObject([{ name: 'Ada', elo: 500 }])
})

test('the account page lists the public players the account represents', async () => {
  const { groupId } = await newGroup('Account page group', [
    { name: 'Ada', skill: 5 },
  ])
  // `/me` is account-level and lists represented players only, so the owner
  // first files and approves their own create claim.
  expect(
    (
      await api(OWNER, `/api/groups/${groupId}`, 'PATCH', {
        visibility: 'public',
      })
    ).status,
  ).toBe(200)
  const filed = await api(OWNER, `/api/groups/${groupId}/player-requests`, 'POST', {
    claim: { kind: 'create', name: 'Owner player', username: 'ownerhandle' },
  })
  const { request } = await jsonOf<{ request: { id: string } }>(filed)
  expect(
    (
      await api(
        OWNER,
        `/api/groups/${groupId}/player-requests/${request.id}/approve`,
        'POST',
      )
    ).status,
  ).toBe(200)

  await mount('/me', OWNER)
  await waitForText('Account page group', 'the represented group row')
  await waitForText('@ownerhandle', 'the represented player')
  expect(bodyText()).toContain('Every public or open group')
  // The header's group list loads alongside the page; opening a row is an
  // account action, so wait until it knows this group is one of them.
  await waitFor(
    () =>
      [...document.querySelectorAll('option')].some(
        (option) => (option as unknown as { value: string }).value === groupId,
      ),
    'the account group list',
  )
  const row = qa('.me-group').find((entry) =>
    (entry.textContent ?? '').includes('Account page group'),
  )
  expect(row).toBeTruthy()

  // A row opens that group over the roster and remembers it for next time.
  await click(row)
  await waitFor(
    () => q('.me-fullscreen') === null,
    'the account page to close over the roster',
  )
  expect(win.localStorage.getItem(ACTIVE_GROUP_KEY)).toBe(groupId)

  // Signed out, the same address asks for a sign-in instead of listing groups.
  await unmount()
  await mount('/me', null)
  await waitForText(
    'Sign in to see the players your account represents.',
    'the signed-out account page',
  )
  expect(qa('.me-group')).toHaveLength(0)
})

test('the account menu explains a missing player connection', async () => {
  const { groupId } = await newGroup('Menu group', [{ name: 'Ada', skill: 5 }])
  await openGroup(groupId, OWNER)
  await waitForText('Ada', 'the roster')

  await click(q<ButtonLike>('.account-trigger')!)
  await waitForText('Your profile', 'the account menu')
  const hint = 'No player in “Menu group” is linked to your account.'
  // Disabled items fire no native tooltip, so the wrapper carries it too.
  expect(findButton('Player profile').disabled).toBe(true)
  expect(document.querySelector('.account-item-wrap')?.getAttribute('title')).toBe(
    hint,
  )
  expect(bodyText()).toContain(hint)

  await click(findButton('Your profile'))
  await waitForText(
    'Every public or open group',
    'the account page from the menu',
  )
})
