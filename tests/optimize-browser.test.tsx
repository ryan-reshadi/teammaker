import { afterAll, expect, test } from 'bun:test'
import { Window } from 'happy-dom'
import type { ReactElement } from 'react'
import type { GroupTag, Player, RoundConfig } from '../src/shared/types'

/**
 * The Optimize surface in a DOM. The framework has its own unit tests; this
 * drives the real builder so the function menu, the per-team goal editor and
 * saving the lineup it produces are exercised together.
 */

const win = new Window({ url: 'http://optimize.test/' })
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

// A Worker is not needed to prove the panel works, and the inline search is the
// documented fallback. Removing it keeps this test deterministic.
const realWorker = (globalThis as unknown as { Worker?: unknown }).Worker
;(globalThis as unknown as { Worker?: unknown }).Worker = undefined

const React = await import('react')
const { act } = React
const { createRoot } = await import('react-dom/client')
const { Build } = await import('../src/client/components/Build')

afterAll(() => {
  ;(globalThis as unknown as { Worker?: unknown }).Worker = realWorker
  win.close()
})

const player = (
  id: string,
  name: string,
  elo: number,
  tags: string[] = [],
): Player => ({
  id,
  name,
  elo,
  skill: Math.round(elo / 100),
  tags,
  createdAt: 0,
  updatedAt: 0,
})

const mount = async (element: ReactElement) => {
  const host = win.document.createElement('div')
  win.document.body.append(host)
  const root = createRoot(host as unknown as HTMLElement)
  await act(async () => {
    root.render(element)
  })
  return { host, root }
}

test('the Optimize function sets tag goals and saves the lineup it builds', async () => {
  const players = [
    player('a', 'Ada', 900),
    player('b', 'Bo', 800, ['igl']),
    player('c', 'Cy', 700),
    player('d', 'Di', 600),
  ]
  const tags: GroupTag[] = [{ id: 'igl', label: 'IGL', short: 'IG', sort: 0 }]
  // An object keeps the saved config visible past TypeScript's narrowing: the
  // assignment happens inside a callback.
  const captured: { config: RoundConfig | null } = { config: null }

  const { host, root } = await mount(
    React.createElement(Build, {
      players,
      tags,
      sitOutIds: [],
      customTeams: [[], []],
      builderMode: 'optimize',
      onBuilderMode: () => {},
      onGenerateBalanced: () => {},
      onClearCustom: () => {},
      onAssignPlayer: () => {},
      dropTarget: null,
      teamCount: 2,
      tolerance: 300,
      onTeamCount: () => {},
      onTolerance: () => {},
      suggestions: [],
      benchNote: '',
      onSitOut: () => {},
      onSaveRound: async (config: RoundConfig) => {
        captured.config = config
      },
      saved: '',
    }),
  )

  // The function menu is a single dropdown, and Optimize is selected.
  const menu = host.querySelector('.builder-mode-select')
  expect(menu).not.toBeNull()
  expect((menu as unknown as HTMLSelectElement).value).toBe('optimize')

  // Two teams of two by default for four available players; one tag goal.
  const goals = Array.from(host.querySelectorAll('.goal-row'))
  expect(goals).toHaveLength(2)
  expect(
    goals.map((row) => row.querySelector('output')?.textContent),
  ).toEqual(['2', '2'])
  const tagButton = Array.from(host.querySelectorAll('.goal-tag'))
  await act(async () => {
    tagButton[0]!.dispatchEvent(new win.MouseEvent('click', { bubbles: true }))
  })
  expect(tagButton[0]!.getAttribute('aria-pressed')).toBe('true')

  const generate = Array.from(host.querySelectorAll('button')).find(
    (button) => button.textContent === 'Optimize teams',
  )
  expect(generate).toBeDefined()
  await act(async () => {
    generate!.click()
  })
  // The inline search resolves on a microtask.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 25))
  })

  const save = Array.from(host.querySelectorAll('button')).find(
    (button) => button.textContent === 'Save round',
  )
  expect(save).toBeDefined()
  await act(async () => {
    save!.click()
  })

  const config = captured.config
  if (!config) throw new Error('Save round did not call onSaveRound.')
  expect(config.teams.map((team) => team.players.length)).toEqual([2, 2])
  expect(config.teams.flatMap((team) => team.players.map((p) => p.id)).sort()).toEqual([
    'a',
    'b',
    'c',
    'd',
  ])
  // The tag-carrying player is placed, so the goal is covered.
  expect(host.textContent).toContain('Tags 1/1')

  await act(async () => {
    root.unmount()
  })
  host.remove()
})
