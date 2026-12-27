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

test('planning stays local and a reviewed batch feeds the real match intelligence panel', async () => {
  const created = await api(OWNER, '/api/groups', 'POST', { name: 'Session night' })
  const { group } = await jsonOf<{ group: { id: string } }>(created)
  const path = `/api/groups/${group.id}`
  const players = ['Red', 'Blue', 'Gold', 'Green'].map(name => ({ name, skill: 5 }))
  expect((await api(OWNER, path + '/players', 'POST', { players })).status).toBe(201)
  win.localStorage.setItem(ACTIVE_GROUP_KEY, group.id)
  await mount(OWNER)
  const press = async (name: string, scope = 'body') => {
    const find = () => Array.from(document.querySelectorAll<HTMLButtonElement>(scope + ' button'))
      .find((node) => node.textContent?.trim() === name && !node.disabled)
    await waitFor(() => !!find(), name)
    await act(async () => { find()!.click() })
  }
  await press('Plan session')
  await press('Preview session')
  expect(document.querySelectorAll('.session-game')).toHaveLength(3)
  await press('Save 3 rounds')
  expect(document.querySelectorAll('.round-row')).toHaveLength(3)
  await press('Import matches')
  const csv = 'match,team,winner,player,damage\n' +
    'A,1,1,Red,40\nA,2,1,Blue,30\nB,1,2,Red,20\nB,2,2,Blue,70'
  await typeInto(q<Field>('.workbench textarea')!, csv)
  await press('Preview matches')
  const log = async () => jsonOf<{ total: number }>(await api(OWNER, path + '/matches'))
  expect((await log()).total).toBe(0)
  expect(document.querySelector<HTMLButtonElement>('.workbench footer .primary')!.disabled).toBe(true)
  const approve = () => act(async () => {
    document.querySelector<HTMLInputElement>('.workbench footer input')!.click()
  })
  await approve()
  // Another client changes the group after confirmation, before submission.
  expect((await api(OWNER, path + '/players', 'POST', { name: 'New player', skill: 4 })).status).toBe(201)
  await press('Append 2 matches')
  await press('Refresh group', '.workbench')
  await waitForText('Group refreshed.')
  expect((await log()).total).toBe(0)
  expect(q<Field>('.workbench fieldset input')!.value).toBe('A')
  await approve()
  await press('Append 2 matches')
  await press('Done', '.workbench')
  expect((await log()).total).toBe(2)
  await press('Match intelligence')
  expect(q<DomNode>('.intel-metrics')?.textContent).toContain('1 W · 1 L')
  await press('Opponents', '.intel-dialog')
  expect(q<DomNode>('.intel-splits tbody')?.textContent).toContain('2 games')
  await press('Close', '.intel-dialog')
  expect((await log()).total).toBe(2)
})

test('device import preserves exact Elo and retries only an unconfirmed batch', async () => {
  const response = await api(OWNER, '/api/groups', 'POST', { name: 'Import target' })
  const { group } = await jsonOf<{ group: { id: string } }>(response)
  win.localStorage.setItem(ACTIVE_GROUP_KEY, group.id)
  const source = JSON.stringify(Array.from({ length: 51 }, (_, index) => ({
    id: String(index), name: `Guest ${index}`, username: '', tags: [],
    skill: 5, elo: 523, createdAt: index, updatedAt: index,
  })))
  win.localStorage.setItem('teammaker.players.v1', source)
  await mount(OWNER)
  await waitForText('51 saved players')
  const original = globalThis.fetch
  const batches: number[] = []
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith('/players') && init?.method === 'POST') {
      batches.push(JSON.parse(String(init.body)).players.length)
      if (batches.length === 2) return Response.json({ error: 'Batch failed' }, { status: 503 })
    }
    return original(input, init)
  }) as typeof fetch
  const importButton = () => Array.from(document.querySelectorAll<HTMLButtonElement>('.notice button'))
    .find((button) => button.textContent?.includes('Import target'))
  try {
    await act(async () => { importButton()!.click() })
    await waitForText('Batch failed')
    expect(batches).toEqual([50, 1])
    await act(async () => { importButton()!.click() })
    await waitForText('Guest 50')
    expect(batches).toEqual([50, 1, 1])
    const saved = await api(OWNER, `/api/groups/${group.id}/players`)
    const { players } = await jsonOf<{ players: { name: string; elo: number }[] }>(saved)
    expect(players.length).toBe(51)
    expect(new Set(players.map((p) => p.name)).size).toBe(51)
    expect(players.every((p) => p.elo === 523)).toBe(true)
    expect(win.localStorage.getItem('teammaker.players.v1')).toBe(source)
  } finally {
    globalThis.fetch = original
  }
}, 30_000)

test('Custom undo restores a removed column or cleared roster and ends with the visit', async () => {
  const response = await api(OWNER, '/api/groups', 'POST', { name: 'Custom undo' })
  const { group } = await jsonOf<{ group: { id: string } }>(response)
  await api(OWNER, `/api/groups/${group.id}/players`, 'POST', {
    players: [{ name: 'Aster', skill: 5 }, { name: 'Bay', skill: 4 }],
  })
  win.localStorage.setItem(ACTIVE_GROUP_KEY, group.id)
  await mount(OWNER)
  await waitForText('Aster')
  const press = async (selector: string) => {
    await act(async () => { document.querySelector<HTMLButtonElement>(selector)!.click() })
  }
  const action = async (label: string) => {
    const button = Array.from(document.querySelectorAll<HTMLButtonElement>('.build button'))
      .find((node) => node.textContent === label)
    expect(button?.disabled).toBe(false)
    await act(async () => { button!.click() })
  }
  await typeInto(q<Field>('.builder-mode-select')!, 'custom')
  await press('[aria-label="Move Aster to a team"]')
  await press('[title="Place Aster on Team 3"]')
  const placed = () => Boolean(q('[aria-label="Take Aster off Team 3"]'))
  expect(placed()).toBe(true)
  await press('[aria-label="Fewer teams"]')
  expect(placed()).toBe(false)
  await action('Undo Custom change')
  expect(placed()).toBe(true)
  await action('Clear teams')
  expect(placed()).toBe(false)
  await action('Undo Custom change')
  expect(placed()).toBe(true)
  await action('Clear teams')
  await unmount()
  await mount(OWNER)
  await waitForText('Aster')
  expect(bodyText()).not.toContain('Undo Custom change')
  expect(placed()).toBe(false)
}, 30_000)

test('tag renames stop between rows, keep untouched fields and surface a deleted draft', async () => {
  const created = await api(OWNER, '/api/groups', 'POST', { name: 'Concurrent tag edits' })
  const { group } = await jsonOf<{ group: { id: string } }>(created)
  const path = `/api/groups/${group.id}`
  const add = async (label: string) => {
    const response = await api(OWNER, path + '/tags', 'POST', { label, short: '' })
    const { tag } = await jsonOf<{ tag: { id: string } }>(response)
    return path + '/tags/' + tag.id
  }
  const first = await add('First')
  const second = await add('Second')
  win.localStorage.setItem(ACTIVE_GROUP_KEY, group.id)
  await mount(OWNER)
  const button = (name: string) => Array.from(document.querySelectorAll<HTMLButtonElement>('button'))
    .find((node) => node.textContent?.trim() === name)
  const press = async (name: string) => {
    await waitFor(() => button(name)?.disabled === false, name)
    await act(async () => { button(name)!.click() })
  }
  await press('Tags')
  await typeInto(q<Field>('[aria-label="Label for First"]')!, 'One')
  await typeInto(q<Field>('[aria-label="Label for Second"]')!, 'Two')
  const original = globalThis.fetch
  let raced = false
  globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    const response = await original(url, init)
    if (!raced && String(url).endsWith(first) && init?.method === 'PATCH') {
      raced = true
      await original(second, { method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ short: 'ALT' }) })
    }
    return response
  }) as typeof fetch
  try {
    await press('Save & close')
    await press('Refresh tags')
    await waitForText('Saved tag · Second · ALT')
    expect(button('Save & close')?.disabled).toBe(true)
    await press('Keep my edits')
    expect(q<Field>('[aria-label="Short form for Second"]')?.value).toBe('ALT')
    await press('Save & close')
    await waitFor(() => !q('.tag-dialog'), 'accepted tags')
    expect(await (await api(OWNER, path)).json()).toMatchObject({
      group: { tags: [{ label: 'One' }, { label: 'Two', short: 'ALT' }] },
    })
    await press('Tags')
    await typeInto(q<Field>('[aria-label="Label for Two"]')!, 'Draft')
    expect((await api(OWNER, second, 'DELETE')).status).toBe(200)
    await press('Save & close')
    await press('Refresh tags')
    await waitForText('Your draft · Draft')
    expect(button('Save & close')?.disabled).toBe(true)
    await press('Discard draft')
    await press('Save & close')
    expect(q('.tag-dialog')).toBeNull()
  } finally {
    globalThis.fetch = original
  }
})

test('a lost POST retries unchanged, then a stale edit requires a comparison without clearing the draft', async () => {
  const created = await api(OWNER, '/api/groups', 'POST', { name: 'Concurrent edits' })
  const { group } = await jsonOf<{ group: { id: string } }>(created)
  const path = `/api/groups/${group.id}`
  const seeded = await api(OWNER, path + '/players', 'POST', {
    players: [{ name: 'Ash', skill: 5 }, { name: 'River', skill: 5 }],
  })
  const { players } = await jsonOf<{ players: { id: string; name: string }[] }>(seeded)
  win.localStorage.setItem(ACTIVE_GROUP_KEY, group.id)
  await mount(OWNER)
  await waitForText('River')
  const click = async (text: string) => {
    const button = Array.from(document.querySelectorAll<HTMLButtonElement>('.matches button'))
      .find((node) => node.textContent === text)
    expect(button?.disabled).toBe(false)
    await act(async () => { button!.click() })
  }
  for (const [i, player] of players.entries()) {
    await typeInto(q<Field>(`select[aria-label="Add a player to team ${i + 1}"]`)!, player.id)
    await typeInto(q<Field>(`[aria-label="Damage for ${player.name}"]`)!, '90')
  }
  await act(async () => { document.querySelector<HTMLInputElement>('[aria-label="Team 1 won"]')!.click() })
  const original = globalThis.fetch
  const posts: { id: string | null; base: string | null; body: string }[] = []
  globalThis.fetch = (async (url: RequestInfo | URL, init?: RequestInit) => {
    const response = await original(url, init)
    if (String(url).endsWith('/matches') && init?.method === 'POST') {
      const headers = new Headers(init.headers)
      posts.push({ id: headers.get('Idempotency-Key'), base: headers.get('X-Group-Revision'),
        body: String(init.body) })
      if (posts.length === 1 && response.status === 201) throw new Error('lost response')
    }
    return response
  }) as typeof fetch
  try {
    await click('Log match')
    await waitForText('Retry unchanged')
    expect(posts[0]?.id).toBeTruthy()
    expect(posts[0]?.base).toBeTruthy()
    expect(q<Field>('[aria-label="Damage for Ash"]')?.value).toBe('90')
    // A second client changes the roster after the server accepted the result.
    await api(OWNER, path + '/players', 'POST', { name: 'Later arrival', skill: 4 })
    await click('Retry unchanged')
    await waitForText('Later arrival')
    await waitFor(() => !q('.damage-input'), 'acknowledged retry')
    expect(posts).toEqual([posts[0]!, posts[0]!])
    const log = await jsonOf<{ events: { id: string }[] }>(await api(OWNER, path + '/matches'))
    expect(log.events).toHaveLength(1)
    await click('Edit')
    const label = q<Field>('[aria-label="Match label"]')!
    await typeInto(label, 'My version')
    const input = { ...JSON.parse(posts[0]!.body), label: 'Other version', winner: 1 }
    const other = await api(OWNER, path + '/matches/' + log.events[0]!.id, 'PATCH', { input })
    expect(other.status).toBe(200)
    await click('Save changes')
    await waitForText('Refresh group')
    await click('Refresh group')
    await waitForText('Keep my draft for this version')
    expect(document.querySelector('.match-review')?.textContent).toContain('Other version')
    expect(label.value).toBe('My version')
    await click('Keep my draft for this version')
    await click('Preview ratings')
    await waitForText('2 ratings change')
    const saved = await jsonOf<{ events: { label: string }[] }>(await api(OWNER, path + '/matches'))
    expect(saved.events[0]!.label).toBe('Other version')
    await act(async () => { document.querySelector<HTMLButtonElement>('.rating-impact header button')!.click() })
    expect(label.value).toBe('My version')
    await click('Preview ratings')
    await waitForText('2 ratings change')
    await act(async () => { document.querySelector<HTMLButtonElement>('.rating-impact footer button')!.click() })
    await waitFor(() => Boolean(document.querySelector('.match-log')?.textContent?.includes('My version')), 'reviewed edit')
    expect(document.querySelectorAll('.match-row')).toHaveLength(1)
  } finally {
    globalThis.fetch = original
  }
}, 30_000)

test('a historical placement stays out of single-winner exports and preserves finishing order in preview', async () => {
  const created = await api(OWNER, '/api/groups', 'POST', { name: 'Placement history' })
  const { group } = await jsonOf<{ group: { id: string } }>(created)
  const path = '/api/groups/' + group.id
  const seeded = await api(OWNER, path + '/players', 'POST', {
    players: [{ name: 'Stone', skill: 5 }, { name: 'Maple', skill: 5 }],
  })
  const { players } = await jsonOf<{ players: { id: string; name: string }[] }>(seeded)
  const teams = players.map(({ id, name }) => ({ players: [{ id, name, tracked: true, damage: 100 }] }))
  const payload = { label: 'Old finals', formula: 3, places: [2, 1], winner: 0, teams }
  await env.DB!.prepare(`INSERT INTO rating_events
    (id, owner_sub, group_id, position, kind, payload, created_at, updated_at)
    VALUES (?, ?, ?, 0, 'match', ?, 1, 1)`)
    .bind('old-final', OWNER.sub, group.id, JSON.stringify(payload)).run()
  win.localStorage.setItem(ACTIVE_GROUP_KEY, group.id)
  await mount(OWNER)
  await waitForText('Old finals')
  const press = async (label: string, scope = '.matches') => {
    const button = Array.from(document.querySelectorAll<HTMLButtonElement>(scope + ' button'))
      .find(b => b.textContent?.trim() === label && !b.disabled)
    expect(button).toBeTruthy()
    await act(async () => { button!.click() })
  }
  await press('Search log')
  await press('Review export', '.log-explorer')
  expect(q<DomNode>('.log-export')?.textContent).toContain('1 placement result')
  expect(q('.log-export button')).toBeNull()
  await press('Close', '.log-explorer')
  await press('Edit')
  expect(q('.match-form input[name=winner]')).toBeNull()
  expect(q<DomNode>('.match-form')?.textContent).toContain('Place 2')
  expect(q<DomNode>('.match-form')?.textContent).not.toContain('+ Team')
  await press('Preview ratings')
  await waitForText('original finishing order still determines placement')
  await press('Cancel', '.rating-impact')
  const log = await jsonOf<{ events: { places: number[] }[] }>(await api(OWNER, path + '/matches'))
  expect(log.events[0]!.places).toEqual([2, 1])
})

test('a confirmed match survives a failed refresh, and moves use whole-log ranks', async () => {
  const response = await api(OWNER, '/api/groups', 'POST', { name: 'Match recovery' })
  const { group } = await jsonOf<{ group: { id: string } }>(response)
  const path = `/api/groups/${group.id}`
  const seeded = await api(OWNER, path + '/players', 'POST', {
    players: [{ name: 'Alpha', skill: 5 }, { name: 'Beta', skill: 5 }],
  })
  const { players } = await jsonOf<{ players: { id: string }[] }>(seeded)
  win.localStorage.setItem(ACTIVE_GROUP_KEY, group.id)
  await mount(OWNER)
  await waitForText('Alpha')
  for (const [i, player] of players.entries()) {
    await typeInto(q<Field>(`select[aria-label="Add a player to team ${i + 1}"]`)!, player.id)
  }
  const form = q<DomNode>('.match-form')!
  await typeInto(q<Field>('[aria-label="Damage for Alpha"]')!, '150')
  await typeInto(q<Field>('[aria-label="Damage for Beta"]')!, '100')
  await submit(form)
  expect(bodyText()).toContain('Choose the winning team')
  await act(async () => { document.querySelector<HTMLInputElement>('[aria-label="Team 2 won"]')!.click() })
  const real = globalThis.fetch
  let posts = 0
  let failRefresh = true
  let failPreview = true
  let position: number | undefined
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith('/preview') && failPreview) {
      failPreview = false
      return Response.json({ error: 'Preview unavailable' }, { status: 503 })
    }
    if (String(input).endsWith('/matches')) {
      if (init?.method === 'POST') posts++
      else if (failRefresh) {
        failRefresh = false
        return Response.json({ error: 'Refresh unavailable' }, { status: 503 })
      } else {
        // A short page with an older, unloaded prefix. The logged match
        // remains the newest entry regardless of its stored position.
        const log = await (await real(input, init)).json() as { events: unknown[] }
        return Response.json({ ...log, total: 150 })
      }
    }
    if (String(input).includes('/matches/') && init?.method === 'PATCH') {
      position = JSON.parse(String(init.body)).position
    }
    return real(input, init)
  }) as typeof fetch
  const button = (label: string) => Array.from(document.querySelectorAll('button'))
    .find((entry) => entry.textContent === label)!
  try {
    await submit(form)
    await waitForText('Changes saved.')
    expect(document.querySelectorAll('.damage-input')).toHaveLength(0)
    await act(async () => { button('Refresh match log').click() })
    await waitForText('150 logged')
    expect(posts).toBe(1)
    expect(bodyText()).toContain('Team 2 won')
    expect(button('Later').disabled).toBe(true)
    expect(button('Earlier').disabled).toBe(false)
    await act(async () => { button('Earlier').click() })
    await waitForText('Preview unavailable')
    expect(position).toBeUndefined()
    await act(async () => { button('Retry preview').click() })
    await waitFor(() => !!button('Move earlier') && !button('Move earlier').disabled, 'move preview')
    expect(position).toBeUndefined()
    await act(async () => { button('Move earlier').click() })
    await waitFor(() => position !== undefined && !button('Earlier').disabled, 'move')
    expect(position).toBe(148)
  } finally {
    globalThis.fetch = real
  }
})

test('a failed group read and a late add cannot mix two rosters', async () => {
  const create = async (name: string) => {
    const response = await api(OWNER, '/api/groups', 'POST', { name })
    const { group } = await jsonOf<{ group: { id: string } }>(response)
    await api(OWNER, `/api/groups/${group.id}/players`, 'POST', {
      players: [{ name: `${name} player`, skill: 5 }],
    })
    return group.id
  }
  const first = await create('North')
  const second = await create('South')
  win.localStorage.setItem(ACTIVE_GROUP_KEY, first)
  await mount(OWNER)
  await waitForText('North player')
  const real = globalThis.fetch
  let release!: () => void
  const gate = new Promise<void>((resolve) => { release = resolve })
  let pending = false
  let failed = false
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    if (String(input).endsWith(`/${second}/players`) && !failed) {
      failed = true
      return Response.json({ error: 'Try South again' }, { status: 503 })
    }
    const response = await real(input, init)
    if (String(input).endsWith(`/${first}/players`) && init?.method === 'POST') {
      pending = true
      await gate
    }
    return response
  }) as typeof fetch
  try {
    await typeInto(q<Field>('input[aria-label="New player name"]')!, 'Late player')
    await submit(q<DomNode>('form.add-form')!)
    await waitFor(() => pending, 'pending add')
    await typeInto(q<Field>('.group-select')!, second)
    await waitForText('Try South again')
    await waitFor(() => Boolean(q('.roster')), 'second group')
    expect(bodyText()).not.toContain('North player')
    await act(async () => {
      release()
      await new Promise((resolve) => setTimeout(resolve, 100))
    })
    expect(bodyText()).not.toContain('Late player')
    const retry = Array.from(document.querySelectorAll('button'))
      .find((button) => button.textContent === 'Retry loading group')
    await act(async () => { retry!.click() })
    await waitForText('South player')
    expect(bodyText()).not.toContain('Late player')
  } finally {
    release()
    globalThis.fetch = real
  }
})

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
