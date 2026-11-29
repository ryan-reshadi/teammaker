import { describe, expect, test } from 'bun:test'
import {
  analyze,
  damageColumn,
  parseRow,
  type Hsv,
  type TextLine,
} from '../src/client/ocr/layout'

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
