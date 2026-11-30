import { describe, expect, test } from 'bun:test'
import {
  analyze,
  damageColumn,
  parseRow,
  readScoreNumber,
  scoreRegions,
  type Hsv,
  type TextLine,
} from '../src/client/ocr/layout'
import { confirmScore } from '../src/client/ocr/pipeline'

/**
 * The geometry rules the first 5v5 capture broke, taken from its real boxes.
 *
 * The board is 812x684: the DMG header sits over x 404-463, EDA over 557-610,
 * and each row prints its damage near x 433 and its kill count near x 538.
 */

const line = (
  text: string,
  confidence: number,
  box: [number, number, number, number],
): TextLine => ({ text, confidence, box })

const header = [
  line('DMG', 0.996, [404, 150, 463, 176]),
  line('EDA', 0.997, [557, 150, 610, 173]),
  line('PING', 0.996, [683, 150, 746, 173]),
]

const rowOne = 65
/** The gold stripe on that board merges both its players: one band, 196 px. */
const goldBand = 196

describe('the DMG column', () => {
  test('a window one row tall takes the damage and not the kill count', () => {
    const column = damageColumn(header, rowOne)
    expect(column).not.toBeNull()

    // The kill count is closer to the DMG header than the next column, so only a
    // window no taller than one row can exclude it.
    const band = damageColumn(header, goldBand)!
    expect(Math.abs(538.5 - band.center)).toBeLessThan(band.tolerance)
    expect(Math.abs(538.5 - column!.center)).toBeGreaterThan(column!.tolerance)

    const lines = [
      line('M0nkeyman23287', 0.989, [93, 351, 295, 373]),
      line('2,107', 0.998, [401, 350, 466, 373]),
      line('16', 0.999, [524, 351, 553, 372]),
    ]
    const parsed = parseRow(lines, column, rowOne)
    expect(parsed.damage).toBe(2107)
    expect(parsed.rawDamage).toBe('2,107')
  })
})

/**
 * A board drawn over a scenery backdrop that is the same two hues.
 *
 * The cropped 1v1 capture from the report has the game world filling the frame
 * behind the HUD: the blurred map is gold above the table and reached the colour
 * coverage floor on every scanline, so the whole screenshot became one band, the
 * header was never found and every damage cell came back blank.
 */
const scoreboard = (): Hsv => {
  const width = 400
  const height = 300
  const h = new Uint8Array(width * height)
  const s = new Uint8Array(width * height)
  const v = new Uint8Array(width * height).fill(20)
  const paint = (x0: number, y0: number, x1: number, y1: number, hue: number) => {
    for (let y = y0; y < y1; y += 1)
      for (let x = x0; x < x1; x += 1) {
        const index = y * width + x
        h[index] = hue
        s[index] = 200
        v[index] = 180
      }
  }
  // Scenery: lanes of gold down to the table, so every scanline passes the
  // coverage floor while no run of colour spans the band.
  for (let y = 0; y < 219; y += 1)
    for (let x = 0; x < width; x += 1) if (x % 100 < 97) paint(x, y, x + 1, y + 1, 21)
  // The table, one pixel below: two solid stripes, gold over purple.
  paint(60, 220, 340, 250, 21)
  paint(60, 250, 340, 280, 130)
  return { h, s, v, width, height }
}

describe('a table over scenery of the same colours', () => {
  test('the rows are the solid stripes, not the whole frame', () => {
    const layout = analyze(scoreboard())
    expect(layout.rows.map((row) => row.color)).toEqual(['gold', 'purple'])
    expect(layout.rows[0]!.y0).toBe(220)
    expect(layout.table[1]).toBe(220)
  })

  test('the header band above the first row is kept', () => {
    // Without it no DMG column is located, so damage is never read.
    expect(analyze(scoreboard()).header).not.toBeNull()
  })
})

/**
 * Blurred scenery along the frame edge can pass for a team stripe.
 *
 * On the 788x596 1v1 capture from the report the blue world behind the HUD is the
 * same hue as the purple team, and along the top edge it reached the colour and
 * stripe floors as a 14 px band 289 px above the table. Taken as the first row it
 * put the header and the score strip outside the frame, so the header crop
 * collapsed, no DMG column was located, and every damage cell, both scores and
 * the winner came back blank.
 */
const sceneryAboveTable = (): Hsv => {
  const width = 400
  const height = 300
  const h = new Uint8Array(width * height)
  const s = new Uint8Array(width * height)
  const v = new Uint8Array(width * height).fill(20)
  const paint = (x0: number, y0: number, x1: number, y1: number, hue: number) => {
    for (let y = y0; y < y1; y += 1)
      for (let x = x0; x < x1; x += 1) {
        const index = y * width + x
        h[index] = hue
        s[index] = 200
        v[index] = 180
      }
  }
  paint(0, 0, width, 14, 130)
  paint(60, 220, 340, 250, 21)
  paint(60, 250, 340, 280, 130)
  return { h, s, v, width, height }
}

describe('scenery far above the table', () => {
  test('is not a player row', () => {
    const layout = analyze(sceneryAboveTable())
    expect(layout.rows.map((row) => row.color)).toEqual(['gold', 'purple'])
    expect(layout.table[1]).toBe(220)
  })

  test('leaves the header above the table', () => {
    // Without it no DMG column is located, so damage is never read.
    expect(analyze(sceneryAboveTable()).header).not.toBeNull()
  })
})

/**
 * A team's score box also holds avatars, coin badges and a level bar.
 *
 * On the cropped 1v1 board the purple box was located without its numeral, and
 * its avatar tile came back as `2` at 59 %, which was taken as the score: gold 3
 * vs purple 2 named the gold team the winner of a 3-5 board.
 */
describe('a numeral inside a score box', () => {
  test('is refused when the recogniser was only guessing', () => {
    const lines = [
      line('3', 0.594, [0, 0, 20, 12]),
      line('2', 0.589, [0, 0, 22, 25]),
    ]

    expect(readScoreNumber(lines)).toEqual({ value: null, confidence: 0 })
  })

  test('is refused when it is merely plausible', () => {
    expect(readScoreNumber([line('7', 0.85, [0, 0, 30, 42])]).value).toBeNull()
  })

  test('is the score when it is read with confidence', () => {
    const read = readScoreNumber([line('5', 0.97, [0, 0, 30, 42])])
    expect(read.value).toBe(5)
    expect(read.confidence).toBeCloseTo(0.97, 3)
  })
})

/**
 * The score is read twice, from where it is drawn and from the whole box.
 *
 * A single digit decides the winner: the 1-5 board was reported as a gold win
 * because the badge's `1` came back as `7` from one crop.
 */
describe('a score the whole box contradicts', () => {
  test('is not taken as the score', () => {
    expect(confirmScore({ value: 7, confidence: 0.99 }, { value: 1, confidence: 0.99 })).toEqual({
      value: null,
      confidence: 0,
    })
  })

  test('is the score when both looks agree', () => {
    expect(confirmScore({ value: 5, confidence: 0.99 }, { value: 5, confidence: 0.98 }).value).toBe(5)
  })

  test('stands when the other crop sees no numeral at all', () => {
    expect(confirmScore({ value: 1, confidence: 0.999 }, { value: null, confidence: 0 }).value).toBe(1)
  })
})

/**
 * A score box broken up by what is drawn over it.
 *
 * On the 448x343 2v2 capture from the report, gold's 5 sat on the far side of an
 * avatar tile: the box's colour arrived in five runs (x 40-60, 64-89, 115-131,
 * 137-138, 143-155, all rows 4-47) and the widest, the coin patch, ended before
 * the numeral. Gold was cropped without its score, so the 5-1 board could not
 * name a winner at all.
 */
describe('a score box whose avatars break up its colour', () => {
  const width = 448
  const height = 343
  const band: [number, number, number, number] = [22, 0, 433, 139]
  const paint = (mask: Uint8Array, columns: [number, number][], top: number, bottom: number) => {
    for (const [from, to] of columns)
      for (let x = from; x < to; x += 1)
        for (let y = top; y <= bottom; y += 1) mask[y * width + x] = 255
  }
  const gold = new Uint8Array(width * height)
  const purple = new Uint8Array(width * height)
  paint(gold, [[40, 61], [64, 90], [115, 132], [137, 138], [143, 156]], 4, 47)
  paint(purple, [[270, 390]], 2, 95)

  test('the run beside the numeral is part of the same box', () => {
    const regions = scoreRegions(gold, purple, band, width)
    // The crop has to reach past the tile at x 115-132 to take in the `5`.
    expect(regions.gold).toEqual([29, 0, 167, 150])
  })

  test('a box that is already one run is unchanged', () => {
    expect(scoreRegions(gold, purple, band, width).purple).toEqual([259, 0, 401, 150])
  })
})

/**
 * A player who never set a handle prints only a display name.
 *
 * The browser engine also fires on the art beside that name, and a token of
 * pure punctuation there used to join the name: the cropped 1v1 capture arrived
 * with "# DeltaRat13" at 60 % confidence instead of "DeltaRat13" at 99 %.
 */
describe('a display name with no handle printed under it', () => {
  test('a stray symbol beside the name does not join it', () => {
    const column = damageColumn(header, rowOne)!
    const lines = [
      line('#', 0.21, [58, 200, 76, 224]),
      line('DeltaRat13', 0.999, [80, 200, 206, 224]),
      line('930', 0.998, [401, 200, 466, 226]),
    ]

    const parsed = parseRow(lines, column, rowOne)
    expect(parsed.username).toBe('DeltaRat13')
    // Dropping the symbol also stops it halving the name's confidence.
    expect(parsed.usernameConfidence).toBeCloseTo(0.999, 3)
    expect(parsed.damage).toBe(930)
  })

  test('a symbol glued to the front of the name is dropped', () => {
    const column = damageColumn(header, rowOne)!
    const lines = [
      line('#DeltaRat13', 0.6, [58, 200, 206, 224]),
      line('930', 0.99, [401, 200, 466, 226]),
    ]

    expect(parseRow(lines, column, rowOne).username).toBe('DeltaRat13')
  })
})

describe('a handle the recogniser split', () => {
  test('is joined back into one username', () => {
    const column = damageColumn(header, rowOne)
    const lines = [
      line('PVPDreadlord', 0.997, [92, 473, 248, 493]),
      line('@destruction_', 0.983, [92, 491, 237, 508]),
      line('lord9', 0.97, [239, 491, 292, 508]),
      line('929', 1, [411, 482, 459, 501]),
      line('5', 0.998, [531, 482, 548, 501]),
    ]

    const parsed = parseRow(lines, column, rowOne)
    expect(parsed.username).toBe('destruction_lord9')
    // The display name above the handle is a different printed line.
    expect(parsed.username).not.toContain('PVPD')
    expect(parsed.damage).toBe(929)
  })

  test('is left alone when nothing follows the handle', () => {
    const column = damageColumn(header, rowOne)
    const lines = [
      line('Burrito', 1, [92, 407, 175, 429]),
      line('@TyggrGMR', 0.99, [92, 427, 179, 445]),
      line('1,737', 0.989, [401, 416, 466, 438]),
      line('6', 0.988, [532, 417, 549, 436]),
    ]

    expect(parseRow(lines, column, rowOne).username).toBe('TyggrGMR')
  })
})
