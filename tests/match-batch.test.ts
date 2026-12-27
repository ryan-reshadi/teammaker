import { describe, expect, test } from 'bun:test'
import type { MatchEventView, MatchInput } from '../src/shared/elo'
import type { Player } from '../src/shared/types'
import {
  appendReviewed, indexBatchHistory, MAX_BATCH_BYTES, MAX_BATCH_MATCHES, parseMatchBatch, reviewMatchBatch,
} from '../src/client/matchBatch'
import { UncertainWrite, WriteConflict } from '../src/client/groupWrites'

const players: Player[] = ['Alex', 'Sam'].map((name) => ({
  name, id: name.toLowerCase(), username: name + '99',
  elo: 500, skill: 5, tags: [], createdAt: 1, updatedAt: 1,
}))
const match: MatchInput = {
  label: 'Game 1', winner: 1,
  teams: players.map(({ id, name }, i) => ({
    players: [{ id, name, damage: i ? 230 : 120, tracked: true }],
  })),
}
const event: MatchEventView = {
  ...match, id: 'one', position: 0, kind: 'match', createdAt: 1, updatedAt: 1,
  teams: match.teams.map(({ players }) => ({
    players: players.map((player) => ({ ...player, elo: 500, eloBefore: 500, eloAfter: 500, delta: 0 })),
  })),
}
const parse = (data: unknown) => parseMatchBatch(JSON.stringify(data), players).matches
const header = 'match,team,winner,player,damage'

describe('local match import', () => {
  test('history round trip strips outcome metadata and counts adjustments separately', () => {
    const { matches, adjustments } = parseMatchBatch(
      JSON.stringify({ events: [{ kind: 'adjust', eloAfter: 800 }, event] }), players,
    )
    expect(adjustments).toBe(1)
    expect(matches).toHaveLength(1)
    expect(reviewMatchBatch(matches, players, [])[0]!.input).toEqual(match)
    expect(reviewMatchBatch(parse([{ ...match, k: 64, formula: 7 }]), players, [])[0]!.input).toEqual(match)
    expect(() => parse([{ kind: 'adjust' }])).toThrow(/adjustment/)
    expect(() => parse([{ kind: 'match', payload: { ...match, placement: true } }])).toThrow(/Placement/)
  })

  test('CSV groups in first appearance order and understands exact handles and escaped text', () => {
    const csv = [header, '"Game, ""B""",1,2,Alex99,120', 'A,2,1,Sam,45',
      '"Game, ""B""",2,2,sam,230', 'A,1,1,Alex,64'].join('\r\n')
    const { matches } = parseMatchBatch(csv, players)
    expect(matches.map((m) => m.label)).toEqual(['Game, "B"', 'A'])
    expect(reviewMatchBatch(matches, players, [])[0]!.input).toEqual({ ...match, label: 'Game, "B"' })
    expect(matches[1]!.winner).toBe(0)
  })

  test('ambiguous names, missing players, conflicting assignments and zero damage block submission', () => {
    const ambiguous = [...players, { ...players[1]!, id: 'other', username: 'different' }]
    const { matches } = parseMatchBatch(header + '\nOne,1,2,Alex,0\nOne,2,2,Sam,0', ambiguous)
    const seat = matches[0]!.teams[1]![0]!
    const review = () => reviewMatchBatch(matches, players, [])[0]!
    expect(seat.target).toBe('')
    expect(review().input).toBeUndefined()
    seat.target = 'alex'
    expect(review().issue).toContain('twice')
    seat.target = 'sam'
    expect(review().issue).toContain('damage')
    seat.damage = '4'
    expect(review().input?.winner).toBe(1)
    expect(reviewMatchBatch(matches, players.slice(0, 1), [])[0]!.input).toBeUndefined()
    seat.target = null
    expect(review().input!.teams[1]!.players[0]!.tracked).toBe(false)
    matches[0]!.teams[0]![0]!.target = null
    expect(review().issue).toContain('roster player')
  })

  test('explicit random seats stay random and keep stable keys even when a name matches', () => {
    const { matches } = parseMatchBatch(header + ',tracked\nOne,1,2,Alex,0,true\nOne,2,2,Sam,22,false', players)
    const first = reviewMatchBatch(matches, players, [])[0]!.input!
    expect(first.teams[1]!.players[0]!.tracked).toBe(false)
    expect(reviewMatchBatch(matches, players, [])[0]!.input).toEqual(first)
  })

  test('rejects invalid or oversized input instead of silently truncating or inventing an outcome', () => {
    for (const bad of ['{', '', header + '\n"unfinished', header + '\nA,2,2,Alex,1',
      header + '\nA,1,1,Sam,1\nA,2,2,Alex,3', header + '\nA,1,2,Alex,-1\nA,2,2,Sam,1'])
      expect(() => parseMatchBatch(bad, players)).toThrow()
    const badId = { ...match, teams: match.teams.map(team => ({
      players: team.players.map(player => ({ ...player, id: 123 })),
    })) }
    for (const bad of [badId, { ...match, winner: null }, { ...match, winner: 2 },
      { ...match, places: [1, 1] }, { ...event, placement: true }, { ...match, formula: 3 }])
      expect(() => parse([bad])).toThrow()
    expect(() => parseMatchBatch('x'.repeat(MAX_BATCH_BYTES + 1), players)).toThrow(/2 MB/)
    expect(() => parse(Array(MAX_BATCH_MATCHES + 1).fill(match))).toThrow(/at a time/)
  })

  test('editing and undoing a draft never pollutes the retained duplicate index', () => {
    const history = indexBatchHistory([event])
    const input = parse([{ ...match, label: 'New' }])
    const seat = input[0]!.teams[0]![0]!
    seat.damage = '17'
    expect(reviewMatchBatch(input, players, history)[0]!.warning).toBeUndefined()
    expect(reviewMatchBatch(input, players, history)[0]!.warning).toBeUndefined()
    seat.damage = '120'
    expect(reviewMatchBatch(input, players, history)[0]!.warning?.text).toContain('Same result')
  })

  test('duplicate checks ignore ordering and labels but flag conflicting winners and corrections', () => {
    const flipped = { ...match, teams: [...match.teams].reverse(), winner: 0, label: 'Different' }
    const matches = parse([match, flipped])
    expect(reviewMatchBatch(matches, players, [])[1]!.warning?.text).toContain('entry 1')
    matches[0]!.skipped = true
    expect(reviewMatchBatch(matches, players, [])[1]!.warning).toBeUndefined()
    const warning = reviewMatchBatch(matches, players, [event])[1]!.warning!
    expect(warning.text).toContain('Same result')
    matches[1]!.winner = 1
    const conflict = reviewMatchBatch(matches, players, [event])[1]!.warning!
    expect(conflict.text).toContain('Possible correction')
    expect(conflict.key).not.toBe(warning.key)
    const changed = parse([event])
    changed[0]!.teams[0]![0]!.damage = '200'
    changed[0]!.label = 'Replacement'
    expect(reviewMatchBatch(changed, players, [event])[0]!.warning?.text).toContain('Possible correction')
  })
})

describe('serial batch writes', () => {
  const queue = [3, 5, 7].map((index) => ({ index, input: { ...match, label: String(index) } }))
  test('a conflict or ambiguous reply stops the queue and preserves the exact failed input and revision', async () => {
    for (const error of [new WriteConflict(), new UncertainWrite()]) {
      const saved: number[] = []
      const calls: number[] = []
      const failure = await appendReviewed(queue, 11, async (input, revision) => {
        calls.push(revision)
        if (input.label === '5') throw error
      }, (index) => saved.push(index), () => false)
      expect(calls).toEqual([11, 12])
      expect(saved).toEqual([3])
      expect(failure?.error).toBe(error)
      expect(failure?.row.input).toBe(queue[1]!.input)
      expect(failure?.revision).toBe(12)
    }
  })

  test('a stop request lets only the in-flight append finish', async () => {
    let stop = false
    const saved: number[] = []
    const result = await appendReviewed(queue, 0, async () => { stop = true },
      (i) => saved.push(i), () => stop)
    expect(result).toBeNull()
    expect(saved).toEqual([3])
  })
})
