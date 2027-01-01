import { HAUL, showsPull, sideMass } from '../haul.js'
import { CHALK } from './chalk.js'
import { mix, smooth } from './ease.js'
import { RAIL, rails } from './haultrack.js'
import { drawPiece, join, piece, placed, plankEnds, strap, timber } from './joinery.js'
import { PAINT, paintText } from './sign.js'
import { polar, rect, ring } from './shapes.js'
import { stone } from './tackle.js'

// The siding of the experiment: an empty wagon on an endless rope that a small winch draws, and the spring scale in this rope. All
// places are metres from the start of the great wagon and from the ground.
const { x: X, half: HALF, post: POST } = HAUL.siding, R = 0.13, AXLE = RAIL + R, BASE = 0.5, TOP = 0.5, LINE = 0.38
const SCALE = { y: 1.92, r: 0.34, most: 200 }, CRANK = 0.98, LEFT = X - HALF - 0.09
const PEDESTAL = { solids: [[[-0.1, 0.34], [0.1, 0.34], [0.045, AXLE - 0.03], [-0.045, AXLE - 0.03]]], bolts: [[0, AXLE, 0.026]] }
const HEAD = { solids: [rect(HALF - 0.045, 0.3, HALF + 0.01, TOP - 0.01), rect(HALF, LINE - 0.018, HALF + 0.07, LINE + 0.018)], bolts: [[HALF - 0.018, 0.34], [HALF - 0.018, 0.45]] }
const EMPTY = piece(join(
  timber([-HALF + 0.03, 0.39], [HALF - 0.03, 0.39], 0.14, { seed: 231, wear: 0.03, flat: 1 }), plankEnds(-HALF, HALF, TOP, 0.045, 10, 233),
  HEAD, placed(HEAD, 0, -1), placed(PEDESTAL, -BASE), placed(PEDESTAL, BASE),
))
const TRACK = piece(rails(LEFT - 0.05, POST - 0.35, 237))
const STAND = piece(join(
  timber([POST, -0.3], [POST, SCALE.y + 0.42], 0.11, { seed: 241, wear: 0.05, end: 0.09, count: 3, knots: 3 }),
  strap(POST - 0.065, LINE - 0.07, POST + 0.065, LINE + 0.07, [[POST, LINE]]), strap(POST - 0.062, CRANK - 0.05, POST + 0.062, CRANK + 0.05),
  { solids: [stone(POST - 0.14, 0.02, 0.18, 0.13, 41), stone(POST + 0.15, 0.01, 0.2, 0.12, 43)] },
  timber([LEFT - 0.02, -0.25], [LEFT - 0.02, 0.56], 0.09, { seed: 243, wear: 0.05, end: 0.08 }),
))
const CASE = piece({ solids: [ring(0, 0, SCALE.r, 36)], lines: [ring(0, 0, SCALE.r - 0.012, 36), ring(0, 0, SCALE.r - 0.04, 36)], bolts: Array.from({ length: 6 }, (_, i) => polar(SCALE.r - 0.026, (i / 6 + 0.25) * Math.PI * 2)) })
const IRON = piece({
  solids: [[[-0.2, 0], [0.2, 0], [0.21, 0.04], [0.17, 0.3], [0.06, 0.34], [-0.06, 0.34], [-0.17, 0.3], [-0.21, 0.04]], ring(0, 0.4, 0.085)],
  lines: [[[-0.18, 0.07], [0.18, 0.07]], ring(0, 0.4, 0.045, 14)],
})
// The scale goes from the lower left over the top to the lower right.
const angleOf = (newtons) => Math.PI * (1.2 - (1.4 * newtons) / SCALE.most)

function drawScale(pen, { pull, seen }) {
  pen.frame(POST, SCALE.y, 0, () => {
    drawPiece(pen, CASE)
    for (let n = 0; n <= SCALE.most; n += 20) pen.line([polar(n % 100 ? 0.235 : 0.2, angleOf(n)), polar(0.27, angleOf(n))], n % 100 ? 0.011 : 0.02, PAINT)
    // Chalk keeps what the pointer has shown.
    for (const mark of seen) pen.line([polar(0.275, angleOf(mark.pull)), polar(SCALE.r + 0.07, angleOf(mark.pull))], 0.03, CHALK)
    pen.line([[0, -0.24], [0, -0.13]], 0.02, PAINT)
    pen.line([polar(-0.05, angleOf(pull)), polar(0.23, angleOf(pull))], 0.02, PAINT)
    pen.disc(0, 0, 0.034)
    pen.bolts([[0, 0]], 0.013)
    paintText(pen, 'Н', 0, -0.19, 0.12)
  })
}
export const sidingGrip = ({ haul: { side } }) => ({ x: HAUL.x + POST + 0.17 * Math.cos(-side.s * 9), y: HAUL.y + CRANK + 0.17 * Math.sin(-side.s * 9) })
export function drawSiding(pen, { q, side }) {
  if (!pen.sees(HAUL.x + LEFT - 0.4, HAUL.x + POST + 0.6)) return
  const x = X + side.s, turn = -side.s / R, taut = smooth(side.pull / showsPull(q, side))
  drawPiece(pen, TRACK)
  drawPiece(pen, STAND)
  // The upper strand draws, the lower one comes back round the wheel at the far end.
  const sag = (from, to, y, deep) => Array.from({ length: 9 }, (_, i) => [from + ((to - from) * i) / 8, y - deep * 4 * (i / 8) * (1 - i / 8)])
  pen.rope(sag(x + HALF + 0.06, POST, LINE, 0.05 * (1 - taut)), 0.02, -side.s)
  pen.rope(sag(LEFT, x - HALF - 0.06, LINE, 0.03), 0.02, side.s)
  pen.rope(sag(LEFT, POST, LINE - 0.16, 0.05), 0.014, side.s)
  for (const at of [LEFT, POST]) pen.wheel(at, LINE - 0.08, 0.08, turn, { spokes: 4, rim: 0.24, hub: 0.34 })
  // From the wheel a rod goes up to the spring in the case; the crank turns the wheel.
  pen.line([[POST - 0.03, LINE], [POST - 0.03, SCALE.y - SCALE.r]], 0.016)
  pen.frame(POST, CRANK, -side.s * 9, () => {
    pen.line([[0, 0], [0.17, 0]], 0.032)
    pen.disc(0, 0, 0.05)
    pen.disc(0.17, 0, 0.034)
    pen.bolts([[0, 0], [0.17, 0]], 0.014)
  })
  drawScale(pen, side)
  pen.frame(x, 0, 0, () => {
    for (const at of [-BASE, BASE]) {
      pen.line(ring(at, AXLE, R + 0.004, 24), 0.024)
      pen.wheel(at, AXLE, R, turn, { spokes: 6, rim: 0.2 })
    }
    drawPiece(pen, EMPTY)
    paintText(pen, `${sideMass(side)} кг`, 0, 0.395, 0.13)
    pen.edge([[-HALF, TOP - 0.005], [HALF, TOP - 0.005]], 0.01)
  })
  // The iron waits behind the end of the siding.
  const on = smooth(side.iron)
  pen.frame(mix(LEFT - 0.42, x, on), mix(0, TOP, on) + Math.sin(on * Math.PI) * 0.45, 0, () => drawPiece(pen, IRON))
}
export const SCALE_AT = { x: POST, y: SCALE.y }
