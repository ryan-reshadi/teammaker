/**
 * Run with `bun scripts/compare-elo.ts`. Synthetic 3v3 seasons only.
 *
 * Each player has fixed underlying skill. Teams win according to the Elo
 * probability for their true skill sums. Damage scales with individual skill,
 * with uniform +/-30% noise and a 12% winner bonus. The zero-damage scenario
 * instead gives 12% of rows zero damage and the rest 0.848–1.2 times skill
 * before the bonus. Neither formula influences the schedule or observations.
 * These assumptions illustrate drift and learning under controlled conditions.
 * They do not establish how well damage predicts skill in real games.
 */
import {
  CONSERVED_FORMULA,
  DEFAULT_K_FACTOR,
  STRENGTH_FORMULA,
  rateMatch,
  type MatchInput,
} from '../src/shared/elo'

const seasons = 100
const rounds = 400
const occasionalEvery = 20
const equal = Array<number>(8).fill(500)
const varied = [300, 380, 460, 540, 620, 700, 300, 700]
const formulas = [STRENGTH_FORMULA, CONSERVED_FORMULA] as const
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length

function* schedule(seed: number, skill: number[], zeros: boolean): Generator<MatchInput> {
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
  for (let round = 1; round <= rounds; round++) {
    const ids = [0, 1, 2, 3, 4, 5]
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[ids[i], ids[j]] = [ids[j], ids[i]]
    }
    // Each occasional player replaces a random regular on a different team.
    if (round % occasionalEvery === 0) {
      ids[0] = 6
      ids[3] = 7
    }
    const gap = ids.reduce((sum, id, i) => sum + (i < 3 ? -skill[id] : skill[id]), 0)
    const winner = random() < 1 / (1 + 10 ** (gap / 400)) ? 0 : 1
    const teams = [0, 1].map((team) => ({
      players: ids.slice(3 * team, 3 * team + 3).map((id) => {
        const draw = random()
        const noise = zeros ? (draw < 0.12 ? 0 : 0.8 + 0.4 * draw) : 0.7 + 0.6 * draw
        const damage = Math.round(skill[id] * noise * (team === winner ? 1.12 : 1))
        return { id: `p${id}`, name: `p${id}`, tracked: true, damage }
      }),
    }))
    yield { label: '', teams, winner }
  }
}

function compare(label: string, skill: number[], start: number[], zeros = false) {
  const totals = formulas.map(() => Array<number>(skill.length).fill(0))
  const errors = formulas.map(() => 0)
  for (let seed = 1; seed <= seasons; seed++) {
    const ratings = formulas.map(() => new Map(start.map((elo, id) => [`p${id}`, elo])))
    for (const match of schedule(seed, skill, zeros)) {
      formulas.forEach((formula, index) => {
        const table = ratings[index]
        const { updates } = rateMatch(match, table, DEFAULT_K_FACTOR, { formula })
        for (const [id, elo] of updates) table.set(id, elo)
      })
    }
    ratings.forEach((table, index) => {
      skill.forEach((actual, id) => {
        const elo = table.get(`p${id}`)!
        totals[index][id] += elo
        errors[index] += Math.abs(elo - actual)
      })
    })
  }
  formulas.forEach((formula, index) => {
    const final = totals[index].map((sum) => sum / seasons)
    const columns = [
      mean(final), mean(final.slice(0, 6)), mean(final.slice(6)),
      skill[5] === 700 ? final[5] : null, skill[7] === 700 ? final[7] : null,
      errors[index] / (skill.length * seasons),
    ]
    console.log(label.padEnd(20), `v${formula}`, ...columns.map((v) => (v?.toFixed(1) ?? '-').padStart(8)))
  })
}

const occasionalGames = Math.floor(rounds / occasionalEvery)
const regularGames = (rounds * 6 - occasionalGames * 2) / 6
console.log(`Synthetic 3v3, ${seasons} seasons x ${rounds} games, K = ${DEFAULT_K_FACTOR}`)
console.log(`Games per player average ${regularGames.toFixed(1)} regular and ${occasionalGames} occasional.`)
console.log('Final means by roster, attendance and the two 700-skill players. MAE is mean absolute rating error.')
console.log('Scenario             Ver   Roster  Regular    Occas  Reg 700  Occ 700      MAE')
compare('Equal skill', equal, equal)
compare('Equal, 12% zeros', equal, equal, true)
compare('Varied, start 500', varied, equal)
compare('Varied, start true', varied, varied)
