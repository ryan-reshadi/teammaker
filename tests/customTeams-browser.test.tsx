import { afterAll, expect, test } from 'bun:test'
import { Window } from 'happy-dom'
import type { ReactElement } from 'react'
import type { GroupTag, Player, RoundConfig } from '../src/shared/types'

/**
 * The custom-team surface in a DOM. The interactions that only exist in the
 * browser layer: what a saved custom round records on the bench, the fixed dock
 * that makes dragging work when the phone layout stacks the teams below the
 * roster, and the same dock acting as the placement bar once a player is picked
 * up. All are driven through the real components.
 */

const win = new Window({ url: 'http://custom-teams.test/' })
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
const { Build } = await import('../src/client/components/Build')
const { DropDock } = await import('../src/client/components/DropDock')

afterAll(() => {
  win.close()
})

const player = (id: string, name: string, elo: number): Player => ({
  id,
  name,
  elo,
  skill: Math.round(elo / 100),
  tags: [],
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

test('saving a custom round puts players left off a team on the bench', async () => {
  const players = [
    player('a', 'Ada', 900),
    player('b', 'Bo', 700),
    player('c', 'Cy', 500),
  ]
  const captured: { config: RoundConfig | null } = { config: null }

  const { host, root } = await mount(
    React.createElement(Build, {
      players,
      tags: [] as GroupTag[],
      sitOutIds: ['c'],
      customTeams: [['a'], [], []],
      builderMode: 'custom',
      onBuilderMode: () => {},
      onGenerateBalanced: () => {},
      onClearCustom: () => {},
      onAssignPlayer: () => {},
      dropTarget: null,
      teamCount: 3,
      tolerance: 2000,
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

  const save = Array.from(host.querySelectorAll('button')).find(
    (button) => button.textContent === 'Save round',
  )
  expect(save).toBeDefined()
  await act(async () => {
    save!.click()
  })

  const config = captured.config
  if (!config) throw new Error('Save round did not call onSaveRound.')
  // The empty column is still part of the saved shape, not a source of players.
  expect(config.teams.map((team) => team.players.length)).toEqual([1, 0, 0])
  // Bo was never placed and Cy is sitting out: both are off the teams, so both
  // must count as benched for the fairness history.
  expect([...config.benchedIds].sort()).toEqual(['b', 'c'])

  await act(async () => {
    root.unmount()
  })
  host.remove()
})

test('the phone drop dock offers every team plus the bench and highlights the target', async () => {
  const { host, root } = await mount(
    React.createElement(DropDock, {
      teamCount: 3,
      target: { kind: 'team', teamIndex: 1 },
    }),
  )

  const zones = Array.from(host.querySelectorAll('[data-drop-kind]'))
  expect(zones.map((zone) => zone.getAttribute('data-drop-kind'))).toEqual([
    'team',
    'team',
    'team',
    'roster',
  ])
  expect(zones.map((zone) => zone.getAttribute('data-team-index'))).toEqual([
    '0',
    '1',
    '2',
    null,
  ])
  expect(zones[1]?.className).toContain('active')
  expect(zones[0]?.className).not.toContain('active')
  expect(zones[3]?.className).not.toContain('active')

  await act(async () => {
    root.unmount()
  })
  host.remove()
})

test('an armed dock turns its zones into place buttons, a bench and a cancel', async () => {
  const placed: (number | null)[] = []
  const cancelled: string[] = []
  const { host, root } = await mount(
    React.createElement(DropDock, {
      teamCount: 2,
      target: null,
      armedName: 'Ada',
      onPlace: (teamIndex: number | null) => placed.push(teamIndex),
      onCancel: () => cancelled.push('cancel'),
    }),
  )

  const zones = Array.from(host.querySelectorAll('[data-drop-kind]'))
  // Picking a player up makes every zone a real button, so the dock is the
  // tap path as well as the drag aid.
  expect(zones.map((zone) => zone.tagName)).toEqual(['BUTTON', 'BUTTON', 'BUTTON'])
  expect(zones.map((zone) => zone.textContent)).toEqual([
    'Team 1',
    'Team 2',
    'Bench',
  ])

  await act(async () => {
    ;(zones[1] as unknown as HTMLElement).click()
    ;(zones[2] as unknown as HTMLElement).click()
  })
  expect(placed).toEqual([1, null])

  const cancel = Array.from(host.querySelectorAll('button')).find(
    (button) => button.textContent === 'Cancel',
  )
  expect(cancel).toBeDefined()
  await act(async () => {
    cancel!.click()
  })
  expect(cancelled).toEqual(['cancel'])

  await act(async () => {
    root.unmount()
  })
  host.remove()
})

test('while a player is armed every custom column offers a place button', async () => {
  const placed: (number | null)[] = []
  const { host, root } = await mount(
    React.createElement(Build, {
      players: [player('a', 'Ada', 900), player('b', 'Bo', 700)],
      tags: [] as GroupTag[],
      sitOutIds: [],
      customTeams: [[], [], []],
      builderMode: 'custom',
      onBuilderMode: () => {},
      onGenerateBalanced: () => {},
      onClearCustom: () => {},
      onAssignPlayer: () => {},
      dropTarget: null,
      armedName: 'Ada',
      onPlace: (teamIndex: number | null) => placed.push(teamIndex),
      teamCount: 3,
      tolerance: 2000,
      onTeamCount: () => {},
      onTolerance: () => {},
      suggestions: [],
      benchNote: '',
      onSitOut: () => {},
      onSaveRound: async () => {},
      saved: '',
    }),
  )

  const buttons = Array.from(host.querySelectorAll('.team-place'))
  expect(buttons.map((button) => button.textContent)).toEqual([
    'Place Ada on Team 1',
    'Place Ada on Team 2',
    'Place Ada on Team 3',
  ])

  await act(async () => {
    ;(buttons[2] as unknown as HTMLElement).click()
  })
  expect(placed).toEqual([2])

  await act(async () => {
    root.unmount()
  })
  host.remove()
})
