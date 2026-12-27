import { expect, test } from 'bun:test'
import { lineupDraft, lineupText, snapshot } from '../src/client/lineup'
import type { Player } from '../src/shared/types'

const roster: Player[] = ['Arden', 'Bo', 'Cy'].map((name, i) => ({
  id: 'id-' + i, name, skill: 5, elo: 500, createdAt: 0, updatedAt: 0,
  tags: [], emails: ['private@example.test'], username: 'private',
}))
const teams = roster.slice(0, 2).map((p) => ({ players: [p], sum: 500, strength: 500 }))
const round = snapshot(teams, 50, 0, ['id-2', 'id-2'])

test('copy only shares on-team names and snapshots omit account details', () => {
  expect(lineupText(round)).toBe('Team 1 — Arden\nTeam 2 — Bo')
  expect(round.benchedIds).toEqual(['id-2'])
  expect(JSON.stringify(round)).not.toContain('private')
})

test('a result draft resolves current names by id without changing the snapshot', () => {
  const current = roster.map((p) => p.id === 'id-0' ? { ...p, name: 'Ari' } : p)
  const draft = lineupDraft(round, current, ['id-2'])
  if ('error' in draft) throw new Error(draft.error)
  expect(draft.teams[0]![0]).toMatchObject({ id: 'id-0', name: 'Ari', tracked: true, damage: '' })
  expect(draft.teams.flat()).toHaveLength(2)
  expect(round.teams[0]!.players[0]!.name).toBe('Arden')
})

test('a result never silently drops an absent player or renumbers an empty team', () => {
  expect(lineupDraft(round, roster, ['id-1'])).toHaveProperty('error')
  expect(lineupDraft(round, roster.slice(1), [])).toHaveProperty('error')
  for (const invalid of [[], [roster[0]!], Array(11).fill(roster[1]!)]) {
    const config = { ...round, teams: [round.teams[0]!, { sum: 0, players: invalid }] }
    expect(lineupDraft(config, roster, [])).toHaveProperty('error')
  }
})
