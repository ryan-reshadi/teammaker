import { expect, test } from 'bun:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ResultStatus } from '../src/client/components/ResultStatus'
import { describeSolveResult, formatSpread } from '../src/client/solvePresentation'
import {
  solve,
  type SolveResult,
  type SolverPlayer,
} from '../src/shared/balance'

test('weighted gaps stay distinguishable from perfect ties without noisy decimals', () => {
  expect(formatSpread(0)).toBe('0')
  expect(formatSpread(0.00625)).toBe('<0.01')
  expect(formatSpread(0.25)).toBe('0.25')
  expect(formatSpread(537.4999999999)).toBe('537.5')
})

const roster = (elos: number[]): SolverPlayer[] =>
  elos.map((elo, index) => ({ id: `p${index}`, name: `Player ${index}`, elo }))

/** Renders the same component Build uses, not a parallel copy of its logic. */
const renderResult = (result: SolveResult, index = 0) => {
  const shown = result.arrangements[index]!
  return renderToStaticMarkup(
    createElement(ResultStatus, {
      view: describeSolveResult(result, index),
      spread: shown.spread,
      withinTolerance: shown.withinTolerance,
      totalElo: shown.teams.reduce((sum, team) => sum + team.sum, 0),
      onWiden: () => {},
    }),
  )
}

test('an early-stopped fallback inside tolerance is still labelled best effort', () => {
  // A node cap can stop the search before it records the split the fallback
  // happens to land on. The budget is only checked every 1024 nodes, and the
  // solver now reaches a fitting split before that on every test roster, so the
  // state is built directly: a fallback inside the tolerance with no complete
  // count behind it.
  const result: SolveResult = {
    arrangements: [
      {
        teams: [
          {
            players: [
              { id: 'p0', name: 'Player 0', elo: 900 },
              { id: 'p1', name: 'Player 1', elo: 400 },
            ],
            sum: 1300,
            strength: 1300,
          },
          {
            players: [
              { id: 'p2', name: 'Player 2', elo: 700 },
              { id: 'p3', name: 'Player 3', elo: 650 },
            ],
            sum: 1350,
            strength: 1350,
          },
        ],
        spread: 50,
        withinTolerance: true,
      },
    ],
    validCount: 0,
    exhaustive: false,
    playerCount: 4,
    teamCount: 2,
    tolerance: 100,
    totalElo: 2650,
    pairRules: 0,
    constraintFailure: false,
    roleAllowance: 0,
  }
  const shown = result.arrangements[0]
  expect(shown?.withinTolerance).toBe(true)

  const view = describeSolveResult(result, 0)
  expect(view.bestEffort).toBe(true)
  expect(view.notice).toContain('stopped early')
  expect(view.notice).toContain('fits the tolerance')
  expect(view.notice).toContain('not a complete result')
  expect(view.notice).not.toContain('No split fits')
  expect(view.offerTolerance).toBe(false)
  expect(view.coverage).toBeNull()

  const html = renderResult(result)
  expect(html).toContain('Best effort')
  expect(html).toContain('stopped early')
  expect(html).toContain('fits the tolerance')
  expect(html).toContain('not a complete result')
  expect(html).toContain('class="warning"')
  expect(html).not.toContain('No split fits')
  expect(html).not.toContain('Allow a spread of')
})

test('an exhaustive in-tolerance result has no best-effort marker', () => {
  const result = solve(roster([1000, 900, 800, 700, 600, 500, 400, 300]), {
    teamCount: 2,
    tolerance: 0,
  })
  expect(result.exhaustive).toBe(true)
  expect(result.validCount).toBeGreaterThan(0)
  const shown = result.arrangements[0]
  expect(shown?.withinTolerance).toBe(true)

  const view = describeSolveResult(result, 0)
  expect(view.bestEffort).toBe(false)
  expect(view.notice).toBeNull()
  expect(view.coverage).toContain('All')
  expect(view.coverage).not.toContain('lower bound')

  const html = renderResult(result)
  expect(html).toContain('Spread 0')
  expect(html).not.toContain('Best effort')
  expect(html).not.toContain('stopped early')
  expect(html).not.toContain('class="warning"')
})

test('the over-tolerance fallback keeps its warning', () => {
  const result = solve(roster([1000, 100, 100, 100]), {
    teamCount: 2,
    tolerance: 0,
  })
  expect(result.exhaustive).toBe(true)
  expect(result.validCount).toBe(0)
  const shown = result.arrangements[0]
  expect(shown?.withinTolerance).toBe(false)

  const view = describeSolveResult(result, 0)
  expect(view.bestEffort).toBe(true)
  expect(view.notice).toContain('No split fits')
  expect(view.notice).toContain('every split was checked')
  expect(view.notice).toContain('best-effort closest')
  expect(view.offerTolerance).toBe(true)

  const html = renderResult(result)
  expect(html).toContain('Best effort')
  expect(html).toContain('No split fits')
  expect(html).toContain('class="warning"')
  expect(html).toContain('Allow a spread of 900')
  expect(html).toContain('<button')
})

test('widening fits the slider steps and never offers an out-of-range or inert action', () => {
  const result = solve(roster([538, 200]), { teamCount: 2, tolerance: 0 })
  expect(renderResult(result)).toContain('Allow a spread of 350')
  const large = { ...result, arrangements: [{ ...result.arrangements[0]!, spread: 2000.25 }] }
  expect(renderResult(large)).not.toContain('Allow a spread')
  const failure = { ...result, arrangements: [], constraintFailure: true, pairRules: 1, tolerance: 2000 }
  expect(describeSolveResult(failure, 0).offerTolerance).toBe(false)
  expect(describeSolveResult(failure, 0).offerClearPairs).toBe(true)
})

test('an impossible pair rule is reported instead of a violating fallback', () => {
  const result = solve(roster([500, 500]), {
    teamCount: 2,
    tolerance: 0,
    pairRules: [{ a: 'p0', b: 'p1', kind: 'together' }],
  })
  expect(result.constraintFailure).toBe(true)
  expect(result.arrangements).toHaveLength(0)

  const view = describeSolveResult(result, 0)
  expect(view.notice).toContain('No split fits')
  expect(view.notice).toContain('pair rule')
  expect(view.offerClearPairs).toBe(true)
  expect(view.offerTolerance).toBe(true)
  expect(view.bestEffort).toBe(false)
})

test('a satisfiable pair rule is named in the coverage line', () => {
  const result = solve(roster([900, 800, 700, 600]), {
    teamCount: 2,
    tolerance: 2000,
    pairRules: [{ a: 'p0', b: 'p1', kind: 'together' }],
  })
  expect(result.constraintFailure).toBe(false)
  const view = describeSolveResult(result, 0)
  expect(view.coverage).toContain('pair rule')
  expect(view.notice).toBeNull()
})
