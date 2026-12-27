import { afterAll, expect, test } from 'bun:test'
import { Window } from 'happy-dom'
import type { ComponentProps, ReactElement } from 'react'
import type { GroupTag, Player } from '../src/shared/types'

/**
 * The sidebar roster's find, tag and sort controls in a DOM. The pure helpers
 * are covered in rosterView.test.ts; this file drives the real component so the
 * wiring is covered too: what each control changes, what Escape clears, and
 * what a sort saves without touching the full roster's choices.
 */

const win = new Window({ url: 'http://roster-controls.test/' })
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

const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { Roster } = await import('../src/client/components/Roster')

afterAll(() => {
  win.close()
})

const VIEW_KEY = 'teammaker.rosterView.v1'

const player = (id: string, name: string, elo: number, tags: string[] = []): Player => ({
  id,
  name,
  elo,
  skill: Math.round(elo / 100),
  tags,
  createdAt: 0,
  updatedAt: 0,
})

const tags: GroupTag[] = [
  { id: 'tank', label: 'Tank', short: 'Ta', sort: 0 },
  { id: 'heal', label: 'Healer', short: 'He', sort: 1 },
]

/** Incoming order is deliberately not rank order, so a sort has to do work. */
const players: Player[] = [
  player('b', 'Bo', 500),
  player('z', 'Zoe', 900, ['tank']),
  player('a', 'Ada', 700, ['heal']),
]

const mountRoster = async (groupId: string, props: Partial<ComponentProps<typeof Roster>> = {}) => {
  const node = win.document.createElement('div')
  win.document.body.append(node)
  const host = node as unknown as HTMLElement
  const root = createRoot(host)
  const element: ReactElement = React.createElement(Roster, {
    groupId,
    viewRevision: 0,
    players,
    events: [],
    kFactor: 32,
    tags,
    sitOutIds: [],
    collapsedIds: [],
    onToggleCollapse: () => {},
    onCollapseAll: () => {},
    onExpandAll: () => {},
    onOpenFullRoster: () => {},
    suggestions: [],
    canEdit: true,
    onAdd: async () => true,
    onUpdate: async () => {},
    onRemove: async () => {},
    onToggleSit: () => {},
    onConnectEmail: async () => true,
    onDisconnectEmail: async () => {},
    ...props,
  })
  await act(async () => {
    root.render(element)
  })
  return { host, root }
}

const unmount = async (root: ReturnType<typeof createRoot>, host: HTMLElement) => {
  await act(async () => {
    root.unmount()
  })
  host.remove()
}

/** Rendered player names, in the order the rows appear. */
const names = (host: HTMLElement) =>
  Array.from(host.querySelectorAll('.player-row .player-name-text')).map(
    (node) => node.textContent,
  )

/**
 * Set a controlled field the way a keystroke does: the prototype setter skips
 * React's value tracker, so the following event reads as a real change.
 */
const setNativeValue = (
  node: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement,
  value: string,
) => {
  const proto =
    node instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : node.tagName === 'TEXTAREA' ? win.HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(node, value)
}

const typeInto = async (input: HTMLInputElement | HTMLTextAreaElement, value: string) => {
  await act(async () => {
    setNativeValue(input, value)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
}

const chooseSort = async (select: HTMLSelectElement, value: string) => {
  await act(async () => {
    setNativeValue(select, value)
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })
}

const pressEscape = async (node: HTMLElement) => {
  await act(async () => {
    node.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
  })
}

const click = async (node: Element) => {
  await act(async () => {
    ;(node as HTMLElement).click()
  })
}

const findButton = (host: HTMLElement, label: string, scope = '') =>
  Array.from(host.querySelectorAll(`${scope} button`)).find(
    (button) => button.textContent === label,
  )

test('failed adds retain the draft and invalid pastes never submit a partial list', async () => {
  win.localStorage.clear()
  const sent: string[][] = []
  let accept = false
  const { host, root } = await mountRoster('adds', {
    onAdd: async (drafts) => {
      sent.push(drafts.map((draft) => draft.name))
      return accept
    },
  })
  const name = host.querySelector<HTMLInputElement>('.add-form input')!
  await typeInto(name, 'Rae')
  await click(findButton(host, 'Add')!)
  expect(name.value).toBe('Rae')
  await click(findButton(host, 'Add several at once')!)
  const list = host.querySelector<HTMLTextAreaElement>('#bulk-names')!
  const add = host.querySelector<HTMLButtonElement>('.bulk-actions .primary')!
  for (const invalid of [Array(51).fill('Sam').join(','), 'a'.repeat(41)]) {
    await typeInto(list, invalid)
    expect(list.getAttribute('aria-invalid')).toBe('true')
    expect(add.disabled).toBe(true)
    await click(add)
  }
  await typeInto(list, 'Jo, Kim\n Pat')
  await click(add)
  expect(list.value).toBe('Jo, Kim\n Pat')
  accept = true
  await click(add)
  expect(host.querySelector('#bulk-names')).toBeNull()
  expect(sent).toEqual([['Rae'], ['Jo', 'Kim', 'Pat'], ['Jo', 'Kim', 'Pat']])
  expect(name.value).toBe('Rae')
  await unmount(root, host)
})

test('a refused details edit or exact rating keeps the entered value available for retry', async () => {
  win.localStorage.clear()
  const { host, root } = await mountRoster('rejected-edit', { onUpdate: async () => false })
  await click(host.querySelector('[aria-label="Edit Bo"]')!)
  const name = host.querySelector<HTMLInputElement>('[aria-label="Name for Bo"]')!
  await typeInto(name, 'Bob')
  await click(findButton(host, 'Save', '.player-details-actions')!)
  expect(host.querySelector<HTMLInputElement>('[aria-label="Name for Bo"]')?.value).toBe('Bob')
  await click(findButton(host, 'Cancel', '.player-details-actions')!)
  await click(host.querySelector('[aria-label^="Advanced elo for Bo:"]')!)
  const elo = host.querySelector<HTMLInputElement>('.elo-input')!
  await typeInto(elo, '612')
  await act(async () => { elo.blur() })
  expect(findButton(host, 'Apply 612 Elo')).toBeDefined()
  await unmount(root, host)
})

test('a rating has one tab stop and browsing the ticks makes no writes', async () => {
  win.localStorage.clear()
  const changes: unknown[] = []
  const { host, root } = await mountRoster('keyboard', {
    onUpdate: async (id, patch) => { changes.push([id, patch]) },
  })
  const ticks = [...host.querySelectorAll<HTMLButtonElement>('[aria-label="Rating for Bo"] button')]
  expect(ticks.filter((tick) => tick.tabIndex === 0)).toEqual([ticks[4]!])
  await act(async () => {
    ticks[4]!.focus()
    ticks[4]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
  })
  expect(win.document.activeElement === (ticks[3] as unknown)).toBe(true)
  expect(ticks[3]!.tabIndex).toBe(0)
  expect(ticks[4]!.tabIndex).toBe(-1)
  expect(changes).toEqual([])
  await click(ticks[3]!)
  expect(changes).toEqual([['b', { skill: 4 }]])
  await unmount(root, host)
  const viewer = await mountRoster('viewer', { canEdit: false })
  expect(viewer.host.querySelectorAll('.skill-tick:enabled').length).toBe(0)
  expect(viewer.host.querySelectorAll('.skill-tick:disabled').length).toBe(30)
  await unmount(viewer.root, viewer.host)
})

test('blank, unchanged or invalid Elo edits never turn a new player into a 100', async () => {
  win.localStorage.clear()
  const changes: unknown[] = []
  const { host, root } = await mountRoster('unranked', {
    players: [player('p', 'Pat', 0), player('b', 'Bo', 500)],
    onUpdate: async (id, patch) => { changes.push([id, patch]) },
  })
  expect(host.textContent).toContain('counts as 500')
  for (const [name, value] of [['Pat', ''], ['Bo', ''], ['Bo', '89'], ['Bo', '575']] as const) {
    await click(host.querySelector(`[aria-label^="Advanced elo for ${name}:"]`)!)
    const input = host.querySelector<HTMLInputElement>('.elo-input')!
    if (name === 'Pat') expect(input.value).toBe('')
    await typeInto(input, value)
    await act(async () => { input.blur() })
    if (value === '89') expect(host.textContent).toContain('Rating unchanged')
  }
  expect(changes).toEqual([['b', { elo: 575 }]])
  await unmount(root, host)
})

test('the find field narrows the roster and Escape restores it', async () => {
  win.localStorage.clear()
  const { host, root } = await mountRoster('filter-query')
  expect(names(host)).toEqual(['Zoe', 'Ada', 'Bo'])

  const input = host.querySelector(
    '.roster-filter-input',
  ) as unknown as HTMLInputElement

  // A name matches in any case, and the count reports the narrowing.
  await typeInto(input, 'AD')
  expect(names(host)).toEqual(['Ada'])
  expect(host.querySelector('.roster-filter-status')?.textContent).toContain(
    'Showing',
  )
  expect(host.querySelector('.roster-filter-status')?.textContent).toContain(
    'of 3',
  )

  // A tag label is part of the same haystack.
  await typeInto(input, 'tank')
  expect(names(host)).toEqual(['Zoe'])

  // A word nobody carries says so instead of showing an empty list.
  await typeInto(input, 'nobody')
  expect(names(host)).toEqual([])
  expect(host.querySelector('.roster-no-matches')?.textContent).toContain(
    'No players match',
  )

  // Escape clears the field, the list and the count in one go.
  await pressEscape(input)
  expect(input.value).toBe('')
  expect(names(host)).toEqual(['Zoe', 'Ada', 'Bo'])
  expect(host.querySelector('.roster-filter-status')).toBeNull()
  expect(host.querySelector('.roster-no-matches')).toBeNull()

  await unmount(root, host)
})

test('tag chips narrow the roster, stack together and clear', async () => {
  win.localStorage.clear()
  const { host, root } = await mountRoster('filter-tags')
  const chips = Array.from(host.querySelectorAll('.roster-filter-chips button'))
  expect(chips.map((chip) => chip.textContent)).toEqual(['Tank', 'Healer'])

  await click(chips[0]!)
  expect(chips[0]!.getAttribute('aria-pressed')).toBe('true')
  expect(names(host)).toEqual(['Zoe'])
  expect(host.querySelector('.roster-filter-status')?.textContent).toContain(
    'Showing',
  )

  // Two tags show both mains, not the intersection of the two.
  await click(chips[1]!)
  expect(chips[1]!.getAttribute('aria-pressed')).toBe('true')
  expect(names(host)).toEqual(['Zoe', 'Ada'])

  const clear = findButton(host, 'Clear filters', '.roster-filter-status')
  expect(clear).toBeDefined()
  await click(clear!)
  expect(names(host)).toEqual(['Zoe', 'Ada', 'Bo'])
  expect(chips.map((chip) => chip.getAttribute('aria-pressed'))).toEqual([
    'false',
    'false',
  ])
  expect(host.querySelector('.roster-filter-status')).toBeNull()

  await unmount(root, host)
})

test('switching the sort reorders the list and keeps the full roster choices', async () => {
  win.localStorage.clear()
  // The full roster's grid choices for this group must survive a sidebar sort.
  win.localStorage.setItem(
    VIEW_KEY,
    JSON.stringify({
      'sort-switch': {
        fields: ['rank', 'tags'],
        density: 'compact',
        sort: 'rank',
        order: [],
      },
    }),
  )
  const { host, root } = await mountRoster('sort-switch')
  const select = host.querySelector(
    '.roster-sort-select',
  ) as unknown as HTMLSelectElement
  expect(select.value).toBe('rank')
  expect(names(host)).toEqual(['Zoe', 'Ada', 'Bo'])

  await chooseSort(select, 'name')
  expect(select.value).toBe('name')
  expect(names(host)).toEqual(['Ada', 'Bo', 'Zoe'])

  // Only sort and order are written; fields and density stay as they were.
  const stored = JSON.parse(win.localStorage.getItem(VIEW_KEY) ?? '{}')[
    'sort-switch'
  ]
  expect(stored).toMatchObject({
    fields: ['rank', 'tags'],
    density: 'compact',
    sort: 'name',
  })

  // Custom order says where it is arranged and falls back to roster order.
  await chooseSort(select, 'custom')
  expect(names(host)).toEqual(['Bo', 'Zoe', 'Ada'])
  expect(host.querySelector('.roster-sort-hint')?.textContent).toContain(
    'full roster',
  )

  // The choice is per group and survives a remount.
  await unmount(root, host)
  const remount = await mountRoster('sort-switch')
  const again = remount.host.querySelector(
    '.roster-sort-select',
  ) as unknown as HTMLSelectElement
  expect(again.value).toBe('custom')
  await unmount(remount.root, remount.host)
})
