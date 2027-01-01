import { SCALES, pressOf } from '../scales.js'
import { TAU } from '../units.js'
import { drawPiece, join, nut, piece, strap, timber } from './joinery.js'
import { drawPlate } from './plate.js'
import { rect, ring } from './shapes.js'
import { PAINT } from './sign.js'
import { stone } from './tackle.js'

// The little lift with scales in its floor: it climbs a toothed post by a wheel, and a big dial stands on it.
const POST = 1.0, HIGH = 3.0, TOOTH = 0.08, PINION = 0.11
const DIAL = { x: -0.62, y: 1.72, r: 0.4 }
const MAST = piece(join(
  timber([POST, -0.35], [POST, HIGH], 0.12, { seed: 55, end: 0.1, knots: 3, wear: 0.05, flat: 1 }),
  strap(POST - 0.068, HIGH - 0.13, POST + 0.066, HIGH - 0.04, [[POST, HIGH - 0.085]]), strap(POST - 0.07, 0.05, POST + 0.07, 0.13, [[POST, 0.09]]),
  { solids: [stone(POST + 0.18, 0.02, 0.24, 0.16, 9), stone(POST + 0.34, 0.01, 0.13, 0.09, 2)] },
  { solids: Array.from({ length: Math.round((HIGH - 0.35) / TOOTH) }, (_, i) => {
    const y = 0.16 + i * TOOTH
    return [[POST - 0.055, y], [POST - 0.092, y + 0.014], [POST - 0.092, y + 0.034], [POST - 0.055, y + 0.048]]
  }) },
))
const FLOOR = piece(join(
  // The plate of the scales lies on two short springs in an iron tray.
  { solids: [rect(-SCALES.half, -0.036, SCALES.half, 0)], lines: [[[-SCALES.half + 0.02, -0.018], [SCALES.half - 0.02, -0.018]]] },
  { solids: [rect(-SCALES.half, -SCALES.h, SCALES.half, -0.06), rect(-SCALES.half, -SCALES.h, -SCALES.half + 0.03, -0.03), rect(SCALES.half - 0.03, -SCALES.h, SCALES.half, -0.03)], bolts: [-0.5, 0, 0.5].map((x) => [x, -0.08]) },
  ...[-0.45, 0, 0.45].map((x) => ({ solids: [rect(x - 0.05, -0.07, x + 0.05, -0.03)] })),
  // The arm that carries the floor runs on the post.
  { solids: [[[0.7, -0.09], [0.93, -0.09], [0.93, 0.62], [0.86, 0.62], [0.84, 0.05], [0.7, -0.02]]], lines: [[[0.9, -0.05], [0.9, 0.58]]], bolts: [[0.885, 0.54], [0.885, 0.05]] },
))
const COLUMN = piece(join(
  { solids: [[[DIAL.x - 0.035, -0.02], [DIAL.x + 0.035, -0.02], [DIAL.x + 0.026, DIAL.y], [DIAL.x - 0.026, DIAL.y]]], lines: [[[DIAL.x - 0.008, 0.1], [DIAL.x - 0.006, 1.25]]] },
  strap(DIAL.x - 0.09, -0.01, DIAL.x + 0.09, 0.045, [[DIAL.x - 0.06, 0.02], [DIAL.x + 0.06, 0.02]]), nut(DIAL.x, DIAL.y + DIAL.r + 0.01),
  { solids: [ring(DIAL.x, DIAL.y, DIAL.r, 34)], lines: [ring(DIAL.x, DIAL.y, DIAL.r - 0.03, 34)] },
))
// The dial begins at 280 N and is drawn out, so that a tenth of the weight of the child turns the pointer by a sixth of a turn.
const REST = pressOf(0), STEP = pressOf(1) - REST, IDLE = -100 / 360
const partOf = (reads) => Math.max(IDLE, ((reads - REST) / STEP) / 6)
const on = (part, r) => [DIAL.x + Math.sin(part * TAU) * r, DIAL.y + Math.cos(part * TAU) * r]
const dialAt = (reads, r = DIAL.r) => on(partOf(reads), r)
const SMALLEST = 12

// `pointer` is what the pointer shows now, `lever` how far the handle has been drawn.
export function drawScales(pen, scales, pointer, lever) {
  drawPiece(pen, MAST)
  pen.frame(0, scales.s, 0, () => {
    pen.wheel(POST - 0.092 - PINION * 0.86, 0.36, PINION, scales.s / PINION, { spokes: 4, teeth: 10, rim: 0.24 })
    drawPiece(pen, FLOOR)
    pen.frame(DIAL.x, 0.98, -0.55 + lever * 1.1, () => {
      pen.line([[0, 0], [0.24, 0]], 0.026)
      pen.disc(0.24, 0, 0.03)
      pen.disc(0, 0, 0.04)
      pen.bolts([[0, 0], [0.24, 0]], 0.01)
    })
    drawPiece(pen, COLUMN)
    drawDial(pen, scales, pointer)
  })
}
export const leverAt = (lever) => [DIAL.x + Math.cos(-0.55 + lever * 1.1) * 0.24, 0.98 + Math.sin(-0.55 + lever * 1.1) * 0.24]
function drawDial(pen, { seen }, pointer) {
  const size = Math.max(0.17, SMALLEST / pen.scale()), half = size * 1.12, high = size * 1.35
  for (const k of [-1, -0.5, 0, 0.5, 1]) pen.line([on(k / 6, DIAL.r - 0.05), on(k / 6, DIAL.r - (k % 1 ? 0.09 : 0.13))], k % 1 ? 0.01 : 0.022, PAINT)
  for (const reads of [REST - STEP, REST, REST + STEP]) {
    const [x, y] = dialAt(reads, DIAL.r + (reads === REST ? high * 0.55 : half * 1.12) + 0.02)
    drawPlate(pen, x, y, `${reads}`, { half, high, size })
  }
  // The chalk marks of the last ride.
  for (const reads of new Set([...seen.up, ...seen.down])) pen.line([dialAt(reads, 0.2), dialAt(reads, DIAL.r - 0.14)], 0.02, '#ffd27a')
  pen.line([on(partOf(pointer) + 0.5, 0.07), on(partOf(pointer), DIAL.r - 0.06)], 0.026, PAINT)
  pen.disc(DIAL.x, DIAL.y, 0.036)
  pen.traceRing(DIAL.x, DIAL.y, 0.02)
}
