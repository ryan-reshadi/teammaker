/**
 * Relative-coordinate geometry for a RIVALS Tab scoreboard, ported from
 * `ocr/rivals_ocr/layout.py`.
 *
 * Rows are found from the team-colour stripes, never from fixed pixels, so any
 * resolution works. A row's team comes from which colour dominates its stripe.
 * The DMG column is located from the header text; when the header cannot be read
 * the damage is reported as missing instead of guessed.
 *
 * The thresholds below are the server's, unchanged: the port exists so the same
 * rules run on the user's device instead of on a server.
 */

import type { Bitmap, Box } from './image'

// OpenCV hue is 0-179: gold sits near 21, purple near 130.
const GOLD_LOW = [8, 70, 90] as const
const GOLD_HIGH = [38, 255, 255] as const
const PURPLE_LOW = [115, 60, 60] as const
const PURPLE_HIGH = [165, 255, 255] as const
// The score strip prints its numerals in white; nothing else above the table is
// both that bright and that unsaturated.
const SCORE_INK_VALUE = 190
const SCORE_INK_SATURATION = 70

const FULL_NUMBER = /^\d{1,6}$/
const SCORE_NUMBER = /^\d{1,3}$/
/**
 * How sure the recogniser must be before a numeral is taken as a team score.
 *
 * A score box also holds avatars, coin badges and a level bar, and art can come
 * back as a digit: on a cropped 1v1 board the purple box's avatar tile read `2`
 * at 59 %, which was taken as the score and flipped the winner to gold. A numeral
 * read at about a coin flip is refused, so the import asks for both scores rather
 * than accepting a guess that moves elo.
 */
const SCORE_MIN_CONFIDENCE = 0.9
const RANK_NUMBER = /^\d{1,2}$/
/** A character a name can be made of: a letter or a digit, never punctuation. */
const NAME_CHARACTER = /[\p{L}\p{N}]/u
// Icons and colour blocks beside a number are often merged into its detection
// ("▣5"); non-word noise around the digits is ignored, letters are not.
const NUMBER_NOISE = /^[^\w]*(\d[\d,\s.]*)[^\w]*$/

/** A final row cut down to less than this share of a normal row is off screen. */
const CLIPPED_ROW_RATIO = 0.7

export type TeamColor = 'gold' | 'purple'
export type Mask = Uint8Array

export type TextLine = {
  text: string
  confidence: number
  /** x0, y0, x1, y1 in the screenshot's coordinates. */
  box: Box
}

export type Row = {
  index: number
  y0: number
  y1: number
  x0: number
  x1: number
  color: TeamColor | null
  colorConfidence: number
}

export type Layout = {
  rows: Row[]
  panel: Box
  header: Box | null
  score: Box | null
  rowHeight: number
  table: Box
}

export type DamageColumn = {
  center: number
  tolerance: number
  confidence: number
  /** x where the damage column ends: nothing right of it is needed. */
  right: number | null
}

export type RowText = {
  username: string | null
  usernameConfidence: number
  damage: number | null
  damageConfidence: number
  rawDamage: string | null
  empty: boolean
}

export class ScoreboardError extends Error {
  readonly code = 'scoreboard_not_found'
  readonly status = 422
}

export type Hsv = { h: Uint8Array; s: Uint8Array; v: Uint8Array; width: number; height: number }

/** A run of adjacent columns of one team's colour, with the rows it covers. */
type ColourRun = { from: number; to: number; top: number; bottom: number }

/**
 * Whether two runs of colour are pieces of the same score box.
 *
 * A box is a solid rectangle with things drawn on top of it — avatar tiles, a coin
 * badge, the score numeral — so its own colour arrives as several runs, one per
 * gap between those objects. The pieces are the same box because they cover the
 * same rows. Nothing drawn inside a box is taller than the box, so a hole in it is
 * never wider than the box is tall, and that is how far a run is allowed to reach
 * for its neighbour: the next box is the other team's colour, and the round timer
 * between them is neither.
 */
function sameScoreBox(a: ColourRun, b: ColourRun): boolean {
  const shared = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
  if (shared < Math.min(a.bottom - a.top, b.bottom - b.top) * 0.5) return false
  return b.from - a.to <= Math.max(6, a.bottom - a.top + 1)
}

/** RGBA → OpenCV-style HSV (H 0-179, S 0-255, V 0-255). */
export function toHsv(image: Bitmap): Hsv {
  const { width, height, data } = image
  const h = new Uint8Array(width * height)
  const s = new Uint8Array(width * height)
  const v = new Uint8Array(width * height)
  for (let index = 0, p = 0; index < h.length; index += 1, p += 4) {
    const r = data[p]!
    const g = data[p + 1]!
    const b = data[p + 2]!
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const delta = max - min
    v[index] = max
    s[index] = max === 0 ? 0 : Math.round((delta / max) * 255)
    if (delta === 0) {
      h[index] = 0
      continue
    }
    // Standard HSV sector angles: red 0, green 120, blue 240. A blue-dominant
    // pixel is 240 and up, not 180: with the wrong sector every purple stripe in
    // a RIVALS board (hue ~128 here) would land near 98 and vanish.
    let degrees: number
    if (max === r) degrees = 60 * ((g - b) / delta)
    else if (max === g) degrees = 120 + 60 * ((b - r) / delta)
    else degrees = 240 + 60 * ((r - g) / delta)
    const opencv = ((Math.round(degrees / 2) % 180) + 180) % 180
    h[index] = opencv
  }
  return { h, s, v, width, height }
}

function inRange(hsv: Hsv, low: readonly number[], high: readonly number[]): Mask {
  const mask = new Uint8Array(hsv.width * hsv.height)
  for (let index = 0; index < mask.length; index += 1) {
    const hue = hsv.h[index]!
    const sat = hsv.s[index]!
    const val = hsv.v[index]!
    if (
      hue >= low[0]! && hue <= high[0]! &&
      sat >= low[1]! && sat <= high[1]! &&
      val >= low[2]! && val <= high[2]!
    )
      mask[index] = 255
  }
  return mask
}

/** 3×3 dilate (or erode) with edge replication — `MORPH_CLOSE` in two passes. */
function morph(mask: Mask, width: number, height: number, dilate: boolean): Mask {
  const out = new Uint8Array(mask.length)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let value = dilate ? 0 : 255
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = Math.min(height - 1, Math.max(0, y + dy))
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = Math.min(width - 1, Math.max(0, x + dx))
          const sample = mask[yy * width + xx]!
          value = dilate ? (sample > value ? sample : value) : sample < value ? sample : value
        }
      }
      out[y * width + x] = value
    }
  }
  return out
}

/** `MORPH_CLOSE` on each colour mask, then their union. */
export function masks(hsv: Hsv): { gold: Mask; purple: Mask; combined: Mask } {
  const close = (low: readonly number[], high: readonly number[]): Mask =>
    morph(
      morph(inRange(hsv, low, high), hsv.width, hsv.height, true),
      hsv.width,
      hsv.height,
      false,
    )
  const gold = close(GOLD_LOW, GOLD_HIGH)
  const purple = close(PURPLE_LOW, PURPLE_HIGH)
  const combined = new Uint8Array(gold.length)
  for (let index = 0; index < combined.length; index += 1)
    combined[index] = gold[index]! | purple[index]!
  return { gold, purple, combined }
}

type Run = [number, number]

function runs(flags: Uint8Array | boolean[]): Run[] {
  const found: Run[] = []
  let start: number | null = null
  for (let index = 0; index < flags.length; index += 1) {
    const value = Boolean(flags[index])
    if (value && start === null) start = index
    else if (!value && start !== null) {
      found.push([start, index])
      start = null
    }
  }
  if (start !== null) found.push([start, flags.length])
  return found
}

function merge(list: Run[], gap: number): Run[] {
  const merged: Run[] = []
  for (const [y0, y1] of list) {
    const last = merged[merged.length - 1]
    if (last && y0 - last[1] <= gap) last[1] = y1
    else merged.push([y0, y1])
  }
  return merged
}

/** Groups coloured columns, tolerating gaps of up to `gap` pixels. */
function columnSpans(columns: number[], gap: number): Run[] {
  const spans: Run[] = []
  let start: number | null = null
  let last = 0
  for (const index of columns) {
    if (start === null) start = last = index
    else if (index - last <= gap) last = index
    else {
      spans.push([start, last + 1])
      start = last = index
    }
  }
  if (start !== null) spans.push([start, last + 1])
  return spans
}

/** Per-row count of set pixels inside a horizontal slice. */
function rowCounts(mask: Mask, width: number, x0: number, x1: number, y0: number, y1: number): number[] {
  const counts: number[] = new Array(Math.max(0, y1 - y0)).fill(0)
  for (let y = y0; y < y1; y += 1) {
    let count = 0
    for (let x = x0; x < x1; x += 1) if (mask[y * width + x]) count += 1
    counts[y - y0] = count
  }
  return counts
}

/**
 * Share of a band's width one unbroken run of colour has to cover for that
 * scanline to count as part of a player row.
 *
 * A row is painted as a single solid rectangle, while the game world behind the
 * HUD is only the same hue often enough to reach the coverage floor on every
 * line of the screen: on a cropped 1v1 capture the blurred map above the table
 * merged the whole frame into one band, so the header and the DMG column were
 * never located and every damage cell came back blank. Blurred scenery has no
 * such run, because its colour is broken up.
 */
const STRIPE_RUN_SHARE = 0.5

/**
 * How much of a band its solid stripe has to cover before the band is kept as it
 * is.
 *
 * The stripe gate is only there to throw scenery away, and on a board drawn as
 * it should be it keeps every scanline except the ones the name text breaks, so
 * the trimmed box is the same row a pixel or two short. Re-cropping a row by a
 * pixel is not worth a different recognition, so a band that is already almost
 * all stripe is left exactly as the coverage run drew it.
 */
const STRIPE_KEPT_SHARE = 0.8

/** The longest unbroken run of set pixels on one scanline. */
function longestRun(mask: Mask, width: number, y: number): number {
  let best = 0
  let start = -1
  for (let x = 0; x < width; x += 1) {
    if (mask[y * width + x]) {
      if (start === -1) start = x
    } else if (start !== -1) {
      if (x - start > best) best = x - start
      start = -1
    }
  }
  if (start !== -1 && width - start > best) best = width - start
  return best
}

/** The stripe's own rectangle inside a run of scanlines, if there is one. */
function bandBox(combined: Mask, width: number, y0: number, y1: number): Box | null {
  const columns: number[] = []
  const need = Math.max(2, (y1 - y0) * 0.3)
  for (let x = 0; x < width; x += 1) {
    let count = 0
    for (let y = y0; y < y1; y += 1) if (combined[y * width + x]) count += 1
    if (count >= need) columns.push(x)
  }
  if (!columns.length) return null
  const x0 = columns[0]!
  const x1 = columns[columns.length - 1]! + 1
  if (x1 - x0 < width * 0.25) return null
  // A player row is one continuous stripe. The HUD score boxes sit on the same
  // line but far apart, so a band made of separated blobs is not a row.
  const widest = Math.max(
    ...columnSpans(columns, Math.max(2, Math.round(width * 0.01))).map(([a, b]) => b - a),
  )
  if (widest < (x1 - x0) * 0.8) return null
  return [x0, y0, x1, y1]
}

/** The scanlines of a band that hold one wide, solid stripe of colour. */
function stripeRuns(
  combined: Mask,
  width: number,
  height: number,
  y0: number,
  y1: number,
  minimum: number,
): Run[] {
  const flags = new Uint8Array(y1 - y0)
  for (let y = y0; y < y1; y += 1) flags[y - y0] = longestRun(combined, width, y) >= minimum ? 1 : 0
  // The name and damage lines break the run inside an otherwise solid row, so
  // neighbouring qualifying scanlines are joined across a small gap.
  return merge(runs(flags), Math.max(2, Math.round(height * 0.04))).map(
    ([start, end]) => [y0 + start, y0 + end] as Run,
  )
}

function bands(combined: Mask, width: number, height: number): Box[] {
  const counts = rowCounts(combined, width, 0, width, 0, height)
  const flags = new Uint8Array(height)
  const floor = Math.max(6, width * 0.12)
  for (let y = 0; y < height; y += 1) flags[y] = counts[y]! >= floor ? 1 : 0

  const found: Box[] = []
  for (const [y0, y1] of merge(runs(flags), Math.max(1, Math.round(height * 0.003)))) {
    if (y1 - y0 < Math.max(6, Math.round(height * 0.01))) continue
    const box = bandBox(combined, width, y0, y1)
    if (!box) continue
    const minimum = Math.max(2, Math.round((box[2] - box[0]) * STRIPE_RUN_SHARE))
    const solid: Box[] = []
    for (const [start, end] of stripeRuns(combined, width, height, y0, y1, minimum)) {
      if (end - start < Math.max(6, Math.round(height * 0.01))) continue
      const part = bandBox(combined, width, start, end)
      if (part) solid.push(part)
    }
    const covered = solid.reduce((total, part) => total + (part[3] - part[1]), 0)
    // A board whose stripe is broken on every scanline, or one that already fills
    // its band, keeps the band the coverage run drew.
    found.push(...(solid.length && covered < (y1 - y0) * STRIPE_KEPT_SHARE ? solid : [box]))
  }
  return found
}

/** How far two rows of one table can sit apart: player stripes butt together. */
const BAND_GAP_SHARE = 0.5

/**
 * The one contiguous block of bands that is the scoreboard's table.
 *
 * Scenery behind the HUD can be the same hue as a team stripe: on a 788x596 1v1
 * capture the blurred blue world along the top edge passed both the colour and
 * the stripe gates as a 14 px purple band, 289 px above the table. Taken as the
 * first row it put the header and the score strip outside the frame — the header
 * crop collapsed to nothing, so no DMG column was ever located and every damage
 * cell, both scores and the winner came back blank.
 *
 * Player rows butt against each other; a scrolled list has no gap between them.
 * So the table is the tallest block of bands that touch within half a row of
 * each other, and a band further away than that is not part of it.
 */
function tableBands(found: Box[]): Box[] {
  if (found.length <= 1) return found
  const heights = found.map((band) => band[3] - band[1]).sort((a, b) => a - b)
  const reach = Math.max(4, Math.round(heights[Math.floor(heights.length / 2)]! * BAND_GAP_SHARE))
  const blocks: Box[][] = []
  for (const band of found) {
    const last = blocks[blocks.length - 1]
    const previous = last?.[last.length - 1]
    if (last && previous && band[1] - previous[3] <= reach) last.push(band)
    else blocks.push([band])
  }
  let best = blocks[0]!
  let bestHeight = -1
  for (const block of blocks) {
    const height = block.reduce((total, band) => total + (band[3] - band[1]), 0)
    if (height > bestHeight || (height === bestHeight && block.length > best.length)) {
      best = block
      bestHeight = height
    }
  }
  return best
}

/** Splits a striped band where the team colour changes. */
function colorRuns(gold: Mask, purple: Mask, band: Box, width: number): Run[] {
  const [x0, y0, x1, y1] = band
  const goldCounts = rowCounts(gold, width, x0, x1, y0, y1)
  const purpleCounts = rowCounts(purple, width, x0, x1, y0, y1)
  const joinGap = Math.max(2, Math.round((y1 - y0) * 0.04))
  const found: [number, number, 0 | 1][] = []
  for (let offset = 0; offset < goldCounts.length; offset += 1) {
    const goldCount = goldCounts[offset]!
    const purpleCount = purpleCounts[offset]!
    let label: 0 | 1 | null = null
    if (goldCount > 0 && goldCount >= purpleCount * 1.6) label = 0
    else if (purpleCount > 0 && purpleCount >= goldCount * 1.6) label = 1
    if (label === null) continue
    const top = y0 + offset
    const last = found[found.length - 1]
    if (last && last[2] === label && top - last[1] <= joinGap) last[1] = top + 1
    else found.push([top, top + 1, label])
  }
  return found.filter(([start, end]) => end - start >= 6).map(([start, end]) => [start, end])
}

function classify(
  gold: Mask,
  purple: Mask,
  width: number,
  y0: number,
  y1: number,
  x0: number,
  x1: number,
): { color: TeamColor | null; confidence: number } {
  const area = Math.max(1, (y1 - y0) * (x1 - x0))
  let goldCount = 0
  let purpleCount = 0
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const index = y * width + x
      if (gold[index]) goldCount += 1
      if (purple[index]) purpleCount += 1
    }
  }
  const total = goldCount + purpleCount
  if (total < area * 0.08) return { color: null, confidence: 0 }
  if (goldCount >= purpleCount * 1.6) return { color: 'gold', confidence: goldCount / total }
  if (purpleCount >= goldCount * 1.6) return { color: 'purple', confidence: purpleCount / total }
  return { color: null, confidence: Math.max(goldCount, purpleCount) / total }
}

type Component = { x: number; y: number; w: number; h: number; area: number }

/** 8-connected components of a binary mask inside `rows` (top of the screen). */
function components(mask: Mask, width: number, height: number, rows: number): Component[] {
  const seen = new Uint8Array(width * rows)
  const found: Component[] = []
  const stack: number[] = []
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const start = y * width + x
      if (!mask[start] || seen[start]) continue
      let minX = x
      let maxX = x
      let minY = y
      let maxY = y
      let area = 0
      stack.push(start)
      seen[start] = 1
      while (stack.length) {
        const index = stack.pop()!
        const cy = Math.floor(index / width)
        const cx = index - cy * width
        area += 1
        if (cx < minX) minX = cx
        if (cx > maxX) maxX = cx
        if (cy < minY) minY = cy
        if (cy > maxY) maxY = cy
        for (let dy = -1; dy <= 1; dy += 1) {
          const yy = cy + dy
          if (yy < 0 || yy >= rows) continue
          for (let dx = -1; dx <= 1; dx += 1) {
            const xx = cx + dx
            if (xx < 0 || xx >= width) continue
            const next = yy * width + xx
            if (mask[next] && !seen[next]) {
              seen[next] = 1
              stack.push(next)
            }
          }
        }
      }
      found.push({ x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1, area })
    }
  }
  void height
  return found
}

/**
 * The strip that holds the two team scores, when the screenshot has one.
 *
 * The scores are printed in white and are the largest thing printed above the
 * table, so the first band of white text above it is the score strip. Finding it
 * by its colour instead does not work on a real 4v4 capture: the map behind the
 * HUD is gold there too, and the search swallowed the whole upper screen.
 */
function scoreHud(hsv: Hsv, tableTop: number, width: number): Box | null {
  if (tableTop < 8) return null
  const limit = Math.max(8, Math.round(tableTop * 0.4))
  const ink = new Uint8Array(width * hsv.height)
  for (let y = 0; y < limit; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x
      if (hsv.v[index]! >= SCORE_INK_VALUE && hsv.s[index]! <= SCORE_INK_SATURATION) ink[index] = 255
    }
  }
  const boxes = components(ink, width, hsv.height, limit)
    // A score is a tall, narrow glyph. A bright sky is neither.
    .filter((entry) => entry.h >= 24 && entry.w >= 8 && entry.w <= width * 0.15 && entry.area >= 200)
    .map((entry) => [entry.x, entry.y, entry.x + entry.w, entry.y + entry.h] as Box)
  if (!boxes.length) return null
  const x0 = Math.min(...boxes.map((box) => box[0]))
  const y0 = Math.min(...boxes.map((box) => box[1]))
  const x1 = Math.max(...boxes.map((box) => box[2]))
  const y1 = Math.max(...boxes.map((box) => box[3]))
  const pad = Math.max(6, Math.round((y1 - y0) * 0.2))
  return [Math.max(0, x0 - pad), Math.max(0, y0 - pad), Math.min(width, x1 + pad), Math.min(hsv.height, y1 + pad)]
}

/** Each team's coloured score box, read on its own. */
export function scoreRegions(
  gold: Mask,
  purple: Mask,
  band: Box | null,
  width: number,
): Partial<Record<TeamColor, Box>> {
  if (band === null) return {}
  const [x0, y0, x1, y1] = band
  const regions: Partial<Record<TeamColor, Box>> = {}
  for (const [color, mask] of [
    ['gold', gold],
    ['purple', purple],
  ] as const) {
    // A box is at least ~40 px tall; capping the share keeps a plain box found
    // when the band also caught something else, like a bright sky.
    const minimum = Math.max(2, Math.min((y1 - y0) * 0.2, 25))
    // Each run of adjacent columns that hold enough of the colour, with the rows
    // that colour covers on them.
    const runs: ColourRun[] = []
    for (let x = x0; x < x1; x += 1) {
      let count = 0
      let top = -1
      let bottom = -1
      for (let y = y0; y < y1; y += 1) {
        if (!mask[y * width + x]) continue
        count += 1
        if (top < 0) top = y
        bottom = y
      }
      if (count < minimum) continue
      const last = runs[runs.length - 1]
      if (last && last.to === x) {
        last.to = x + 1
        last.top = Math.min(last.top, top)
        last.bottom = Math.max(last.bottom, bottom)
      } else runs.push({ from: x, to: x + 1, top, bottom })
    }
    if (!runs.length) continue
    // The runs of one box are joined back together; taking the widest run alone
    // cut the gold `5` off a 5-1 board, because that run was the coin patch beside
    // it and the score sat right of the avatar tile that split the box.
    const boxes: ColourRun[] = []
    for (const run of runs) {
      const last = boxes[boxes.length - 1]
      if (last && sameScoreBox(last, run)) {
        last.to = run.to
        last.top = Math.min(last.top, run.top)
        last.bottom = Math.max(last.bottom, run.bottom)
      } else boxes.push({ ...run })
    }
    const widest = boxes.reduce((best, box) => (box.to - box.from > best.to - best.from ? box : best), boxes[0]!)
    if (widest.to - widest.from < Math.max(12, width * 0.02)) continue
    const pad = Math.max(3, Math.round((y1 - y0) * 0.08))
    regions[color] = [
      Math.max(0, widest.from - pad),
      Math.max(0, y0 - pad),
      Math.min(width, widest.to + pad),
      Math.min(gold.length / width, y1 + pad),
    ]
  }
  return regions
}

export function analyze(hsv: Hsv): Layout {
  const { width, height } = hsv
  const { gold, purple, combined } = masks(hsv)
  const found = tableBands(bands(combined, width, height))
  if (!found.length) throw new ScoreboardError('No RIVALS scoreboard was found in that screenshot.')

  const rows: Row[] = []
  for (const band of found) {
    const parts = colorRuns(gold, purple, band, width)
    for (const [runY0, runY1] of parts.length ? parts : [[band[1], band[3]] as Run]) {
      const { color, confidence } = classify(gold, purple, width, runY0, runY1, band[0], band[2])
      rows.push({
        index: rows.length,
        y0: runY0,
        y1: runY1,
        x0: band[0],
        x1: band[2],
        color,
        colorConfidence: confidence,
      })
    }
  }

  // Every row crop starts at the same x, so the DMG column located in the header
  // lines up with the numbers in a row crop.
  const x0 = Math.min(...rows.map((row) => row.x0))
  const x1 = Math.max(...rows.map((row) => row.x1))
  for (const row of rows) {
    row.x0 = x0
    row.x1 = x1
  }

  const heights = rows.map((row) => row.y1 - row.y0).sort((a, b) => a - b)
  const rowHeight = Math.max(1, Math.round(heights[Math.floor(heights.length / 2)]!))

  const first = rows[0]!
  // The score strip sits somewhere above the table; everything above the first
  // row is searched, because on a 4v4 capture it floats well down the screen.
  let score = scoreHud(hsv, first.y0, width)
  // The header labels sit just above the first row, below the score strip. The
  // row height is only an estimate here (a colour band can hold several rows), so
  // the strip's own bottom is what keeps the header band small.
  let headerTop = Math.max(0, first.y0 - rowHeight)
  if (score !== null) headerTop = Math.max(headerTop, score[3])
  const header: Box | null = first.y0 - headerTop >= 8 ? [x0, headerTop, x1, first.y0] : null
  if (score === null) score = headerTop >= 8 ? [x0, 0, x1, headerTop] : null

  return {
    rows,
    panel: [x0, 0, x1, rows[rows.length - 1]!.y1],
    header,
    score,
    rowHeight,
    table: [x0, rows[0]!.y0, x1, rows[rows.length - 1]!.y1],
  }
}

function centreY(line: TextLine): number {
  return (line.box[1] + line.box[3]) / 2
}

function clusterCentre(cluster: TextLine[]): number {
  return (Math.min(...cluster.map((line) => line.box[1])) + Math.max(...cluster.map((line) => line.box[3]))) / 2
}

/**
 * Groups recognised lines into one cluster per row of text.
 *
 * A player row prints the display name above its @handle; those two lines sit a
 * couple of pixels apart, while the next player's text starts far below. The gap
 * between lines is what separates rows, not the height of any one line.
 */
function textClusters(lines: TextLine[]): TextLine[][] {
  const tokens = lines.filter((line) => line.text.trim().length > 0)
  if (!tokens.length) return []
  tokens.sort((a, b) => centreY(a) - centreY(b))
  const heights = tokens.map((line) => Math.max(1, line.box[3] - line.box[1])).sort((a, b) => a - b)
  const join = Math.max(4, heights[Math.floor(heights.length / 2)]! * 0.5)
  const clusters: TextLine[][] = []
  for (const line of tokens) {
    const last = clusters[clusters.length - 1]
    if (last && line.box[1] - Math.max(...last.map((entry) => entry.box[3])) <= join) last.push(line)
    else clusters.push([line])
  }
  return clusters
}

/** The smallest distance between two rows of text: one row's height. */
function rowPitch(centres: number[]): number | null {
  const gaps: number[] = []
  for (let index = 0; index + 1 < centres.length; index += 1) {
    const gap = centres[index + 1]! - centres[index]!
    if (gap >= 12) gaps.push(gap)
  }
  return gaps.length ? Math.min(...gaps) : null
}

/**
 * Splits a row band that holds several players, one row per player.
 *
 * Two players on the same team sit on the same colour with no seam between them,
 * so their stripes merge into one tall band: a 4v4 board can show four gold
 * players as a single block. Their text does not merge, because each player has
 * their own name and damage line, so the text decides where one player ends and
 * the next begins.
 */
export function refineRows(rows: Row[], lines: TextLine[]): Row[] {
  const clusters = textClusters(lines)
  const centres = clusters.map(clusterCentre)
  let pitch = rowPitch(centres)
  if (pitch === null) {
    const heights = rows.map((row) => row.y1 - row.y0).sort((a, b) => a - b)
    pitch = heights[Math.floor(heights.length / 2)] ?? 1
  }

  const refined: Row[] = []
  for (const row of rows) {
    const inside = centres.filter((centre) => row.y0 <= centre && centre < row.y1)
    let edges: number[]
    if (inside.length > 1) {
      edges = [row.y0]
      for (let index = 0; index + 1 < inside.length; index += 1)
        edges.push(Math.round((inside[index]! + inside[index + 1]!) / 2))
      edges.push(row.y1)
    } else {
      const span = row.y1 - row.y0
      const parts = Math.max(1, Math.min(Math.round(span / Math.max(1, pitch)), Math.floor(span / 12)))
      const step = span / parts
      edges = Array.from({ length: parts }, (_value, index) => Math.round(row.y0 + index * step))
      edges.push(row.y1)
    }
    for (let index = 0; index + 1 < edges.length; index += 1) {
      const top = edges[index]!
      const bottom = edges[index + 1]!
      if (bottom - top < 6) continue
      refined.push({
        index: refined.length,
        y0: top,
        y1: bottom,
        x0: row.x0,
        x1: row.x1,
        color: row.color,
        colorConfidence: row.colorConfidence,
      })
    }
  }
  return dropClipped(refined)
}

/**
 * A last row cut off by the bottom of the panel is not fully on screen.
 *
 * The list scrolls, so the player at the bottom edge is only half drawn, and half
 * of a row is not a result. It is ignored rather than measured or guessed.
 */
function dropClipped(rows: Row[]): Row[] {
  if (rows.length < 2) return rows
  const heights = rows.map((row) => row.y1 - row.y0).sort((a, b) => a - b)
  const typical = heights[Math.floor(heights.length / 2)]!
  const last = rows[rows.length - 1]!
  return last.y1 - last.y0 < typical * CLIPPED_ROW_RATIO ? rows.slice(0, -1) : rows
}

/** Locates the DMG column from its header label, rejecting EDA and PING. */
export function damageColumn(lines: TextLine[], rowHeight: number): DamageColumn | null {
  for (const line of lines) {
    const key = line.text.toLowerCase().replace(/[^a-z]/g, '')
    if (key !== 'dmg' && key !== 'damage') continue
    const [left, , right] = line.box
    const center = (left + right) / 2
    const half = Math.max((right - left) / 2, rowHeight * 0.3)
    // The next column's label marks where damage ends; everything right of it
    // (EDA, PING) is noise for the rows and is left out of their crop.
    let boundary: number | null = null
    for (const other of lines) {
      const otherKey = other.text.toLowerCase().replace(/[^a-z]/g, '')
      if (!['eda', 'ping', 'kills', 'assists'].includes(otherKey)) continue
      if (other.box[0] <= right) continue
      boundary = boundary === null ? other.box[0] : Math.min(boundary, other.box[0])
    }
    return {
      center,
      tolerance: Math.max(rowHeight * 0.6, half + 4),
      confidence: line.confidence,
      right: boundary === null ? null : boundary - 4,
    }
  }
  return null
}

function digits(text: string): string | null {
  const match = NUMBER_NOISE.exec(text.trim())
  if (!match) return null
  return match[1]!.replace(/[,\s.]/g, '')
}

function cleanNumber(text: string): number | null {
  const compact = digits(text)
  return compact !== null && FULL_NUMBER.test(compact) ? Number(compact) : null
}

function cluster(lines: TextLine[], gap: number): TextLine[][] {
  const ordered = [...lines].sort((a, b) => a.box[0] - b.box[0])
  const groups: TextLine[][] = []
  for (const line of ordered) {
    const last = groups[groups.length - 1]
    const previous = last?.[last.length - 1]
    if (previous && line.box[0] - previous.box[2] <= gap) last!.push(line)
    else groups.push([line])
  }
  return groups
}

/** The widest cluster on the name side: badges and rank columns are narrower. */
function widestGroup(lines: TextLine[], gap: number): TextLine[] {
  const groups = cluster(lines, gap)
  if (!groups.length) return []
  let best = groups[0]!
  let bestWidth = -1
  for (const group of groups) {
    const width = group.reduce((total, line) => total + (line.box[2] - line.box[0]), 0)
    if (width > bestWidth) {
      best = group
      bestWidth = width
    }
  }
  return best
}

/** Joins the tokens of one name, spacing them only at a real word gap. */
function join(lines: TextLine[], prefix = ''): string {
  const parts: string[] = []
  let previous: TextLine | null = null
  for (const line of lines) {
    let text = line.text.trim()
    if (prefix && text.startsWith(prefix)) text = text.slice(prefix.length).trim()
    if (!text) continue
    if (previous) {
      const gap = line.box[0] - previous.box[2]
      const height = Math.max(1, previous.box[3] - previous.box[1])
      if (gap > height * 0.5) parts.push(' ')
    }
    parts.push(text)
    previous = line
  }
  return parts.join('').trim()
}

/**
 * The tokens a recogniser split off the end of a handle.
 *
 * A handle is one word, but the detector can cut it at a glyph it is unsure of:
 * `@destruction_lord9` comes back as `@destruction_` and `lord9`. Only the
 * `@`-prefixed token used to be read, so the rest of the name was dropped and the
 * row carried a truncated handle. Anything on the handle's own printed line,
 * immediately after it, belongs to the handle; the display name above it and any
 * number (the damage column) do not.
 */
function handleTail(head: TextLine[], left: TextLine[], gap: number): TextLine[] {
  const last = head[head.length - 1]
  if (!last) return []
  const height = Math.max(1, last.box[3] - last.box[1])
  const reach = Math.max(gap, height * 2)
  const middle = (line: TextLine) => (line.box[1] + line.box[3]) / 2
  const rest = left
    .filter(
      (line) =>
        !head.includes(line) &&
        !line.text.trim().startsWith('@') &&
        cleanNumber(line.text) === null,
    )
    .sort((a, b) => a.box[0] - b.box[0])
  const tail: TextLine[] = []
  let edge = last.box[2]
  for (const line of rest) {
    if (line.box[0] < edge - 2) continue
    if (line.box[0] - edge > reach) break
    // The same printed line, not merely an overlapping box: the display name
    // above a handle overlaps it by a pixel or two.
    if (Math.abs(middle(line) - middle(last)) > height * 0.6) continue
    tail.push(line)
    edge = line.box[2]
  }
  return tail
}

export function parseRow(lines: TextLine[], column: DamageColumn | null, rowHeight: number): RowText {
  const tokens = lines.filter((line) => line.text.trim().length > 0)
  if (!tokens.length) return { username: null, usernameConfidence: 0, damage: null, damageConfidence: 0, rawDamage: null, empty: true }

  let damage: number | null = null
  let raw: string | null = null
  let damageConfidence = 0
  if (column) {
    const candidates: { confidence: number; value: number; text: string }[] = []
    for (const line of tokens) {
      const value = cleanNumber(line.text)
      if (value === null) continue
      const center = (line.box[0] + line.box[2]) / 2
      if (Math.abs(center - column.center) <= column.tolerance)
        candidates.push({ confidence: line.confidence, value, text: line.text.trim() })
    }
    if (candidates.length) {
      candidates.sort((a, b) => b.confidence - a.confidence)
      damageConfidence = candidates[0]!.confidence
      damage = candidates[0]!.value
      raw = candidates[0]!.text
    }
  }

  // Usernames sit left of the damage column. A rank column is a short integer.
  const limit = column ? column.center - column.tolerance * 0.5 : Number.POSITIVE_INFINITY
  let left = tokens.filter(
    (line) => (line.box[0] + line.box[2]) / 2 < limit && !RANK_NUMBER.test(line.text.trim()),
  )
  if (!left.length) left = tokens.filter((line) => cleanNumber(line.text) === null)
  // A name is letters and digits, so a token with neither is not part of one. The
  // detector also fires on pieces of art on a row — a player's skull avatar came
  // back as a lone `#` — and that token sits on the name's own line, where it
  // joined the username ("# DeltaRat13") and pulled its confidence down to 60 %,
  // so the row arrived unmatched and flagged as a low-confidence read.
  left = left.filter((line) => NAME_CHARACTER.test(line.text))

  // The board prints the display name above the player's Roblox @handle. The
  // roster is indexed by the handle, so the @ line is the username when it is
  // printed; the display name is only used for players who have no handle line.
  const gap = Math.max(rowHeight * 0.6, 8)
  const handles = left.filter((line) => line.text.trim().startsWith('@'))
  let group: TextLine[] = []
  let username: string | null = null
  if (handles.length) {
    const head = widestGroup(handles, gap)
    group = [...head, ...handleTail(head, left, gap)]
    username = join(group, '@') || null
  } else if (left.length) {
    const tallest = Math.max(...left.map((line) => line.box[3] - line.box[1]))
    const primary = left.filter((line) => line.box[3] - line.box[1] >= tallest * 0.75)
    group = widestGroup(primary.length ? primary : left, gap)
    // A `#` the detector glued to the front of the name is not part of the name.
    username = join(group).replace(/^[#\s]+/, '') || null
  }

  const usernameConfidence = group.length
    ? group.reduce((total, line) => total + line.confidence, 0) / group.length
    : 0

  return {
    username,
    usernameConfidence: Math.min(1, Math.max(0, usernameConfidence)),
    damage,
    damageConfidence: damage === null ? 0 : Math.min(1, Math.max(0, damageConfidence)),
    rawDamage: raw,
    empty: false,
  }
}

/**
 * The one score in a team's box: its largest numeral.
 *
 * A box can also hold a coin badge, a level or its team-mates' avatars. Those are
 * drawn smaller than the score, so the tallest numeral wins; a box with no
 * numeral is missing, never zero.
 */
export function readScoreNumber(lines: TextLine[], minHeight = 0): { value: number | null; confidence: number } {
  let best: { height: number; value: number; confidence: number } | null = null
  for (const line of lines) {
    const value = digits(line.text)
    if (value === null || !SCORE_NUMBER.test(value)) continue
    if (line.confidence < SCORE_MIN_CONFIDENCE) continue
    const height = line.box[3] - line.box[1]
    if (height < minHeight) continue
    if (!best || height > best.height || (height === best.height && line.confidence > best.confidence))
      best = { height, value: Number(value), confidence: line.confidence }
  }
  if (!best) return { value: null, confidence: 0 }
  return { value: best.value, confidence: Math.min(1, Math.max(0, best.confidence)) }
}
