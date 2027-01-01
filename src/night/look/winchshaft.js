import { number } from '../lessons.js'
import { BUFFER } from '../tasks/winch.js'
import { WINCH } from '../winch.js'
import { clamp, mix, smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { rough } from './parts.js'
import { PAINT, drawSign } from './sign.js'
import { rect } from './shapes.js'
import { grain, stone } from './tackle.js'

// The frame of the shaft with all that is fastened to it. Metres from the middle of the shaft and from the floor of the resting cabin.
export const TOP = 7.2
const POST = 0.985, BEAM = [-3.1, 2.75], BRACE = 6.15
const upright = (side) => join(
  timber([side * POST, -0.4], [side * POST, TOP + 0.02], 0.095, { seed: 71 + side, end: 0.08, knots: 5, wear: 0.045, count: 3 }),
  ...[0.12, 1.7, 3.5, 5.3].map((y) => strap(side * POST - 0.055, y, side * POST + 0.055, y + 0.07, [[side * POST, y + 0.035]])),
)
const FRAME = piece(join(
  timber([-POST, BRACE], [-1.95, TOP], 0.07, { seed: 75, wear: 0.04 }), timber([POST, BRACE + 0.2], [1.75, TOP], 0.07, { seed: 76, wear: 0.04 }),
  upright(-1), upright(1),
  timber([BEAM[0], TOP + 0.08], [BEAM[1], TOP + 0.08], 0.18, { seed: 74, end: 0.16, wear: 0.05, knots: 4, count: 3, flat: 1 }),
  ...[-POST, POST].map((x) => strap(x - 0.06, TOP - 0.05, x + 0.06, TOP + 0.185, [[x, TOP + 0.03], [x, TOP + 0.13]])),
  strap(-1.99, TOP - 0.02, -1.88, TOP + 0.18, [[-1.935, TOP + 0.08]]), strap(1.69, TOP - 0.02, 1.8, TOP + 0.18, [[1.745, TOP + 0.08]]),
  { solids: [stone(-1.17, 0.02, 0.24, 0.17, 3), stone(-1.36, 0.01, 0.15, 0.1, 6)] },
))
const SILL = piece(join(timber([WINCH.sill.x0, WINCH.bank - 0.035], [WINCH.sill.x1 + 0.12, WINCH.bank - 0.035], 0.07, { seed: 78, flat: 1, wear: 0.03 }), strap(1.1, WINCH.bank - 0.075, 1.15, WINCH.bank + 0.004, [[1.125, WINCH.bank - 0.03]])))
export function drawShaft(pen) {
  drawPiece(pen, FRAME)
  drawPiece(pen, SILL)
  pen.edge([[BEAM[0] + 0.05, TOP + 0.17], [BEAM[1] - 0.05, TOP + 0.165]], 0.012)
}

// The height is marked beside the post in white paint, from the floor of the cabin up to the catches.
export function drawHeight(pen, h) {
  const x = -1.16, w = 0.032
  pen.line([[x, 0], [x, h]], 0.034)
  for (const y of [0, h]) {
    pen.line([[x - 0.07, y], [-0.93, y]], 0.036)
    pen.line([[x - 0.06, y], [-0.94, y]], 0.018, PAINT)
  }
  pen.line([[x, 0.02], [x, h - 0.02]], 0.014, PAINT)
  for (const [y, way] of [[0.012, 1], [h - 0.012, -1]]) pen.line([[x - w, y + way * 0.09], [x, y], [x + w, y + way * 0.09]], 0.014, PAINT)
  pen.line([[-1.2, h + 0.24], [-1.84, h + 0.24]], 0.03)
  for (const at of [-1.4, -1.8]) pen.line([[at, h + 0.24], [at, h + 0.16]], 0.012)
  drawSign(pen, -1.62, h + 0.18, ['подхваты', `${number(h)} м`], { seed: 21, size: 0.2 })
}

// A catch: a box that slides on the post on a spring, with a toothed bolt that shoots out of it. The left one; the right one is turned round.
const REACH = 0.135
const BOX = piece(join(
  { solids: [rect(-1.075, -0.12, -0.915, 0.12)], lines: [[[-1.06, 0.085], [-0.93, 0.085]], [[-1.06, -0.085], [-0.93, -0.085]]], bolts: [[-1.05, 0.1], [-0.94, 0.1], [-1.05, -0.1], [-0.94, -0.1]] },
))
const BOLT = piece({
  solids: [[[-1.03, -0.045], [-0.93, -0.045], [-0.905, -0.03], [-0.925, -0.015], [-0.905, 0], [-0.925, 0.015], [-0.905, 0.03], [-0.93, 0.045], [-1.03, 0.045]]], lines: [[[-1.02, 0], [-0.95, 0]]],
})
const FOOT = 0.5
// `out` goes from 0 to 1, `held` is how far the cabin has taken the catches along.
export function drawCatches(pen, h, out, held) {
  for (const side of [1, -1]) pen.flipped(0, h, side, () => {
    pen.coil(-1.0, -FOOT, -1.0, held - 0.12, 0.05, 6, 0.018)
    pen.rect(-1.08, -FOOT - 0.03, 0.17, 0.035)
    pen.frame(out * REACH, held, 0, () => drawPiece(pen, BOLT))
    pen.frame(0, held, 0, () => {
      drawPiece(pen, BOX)
      pen.line([[-1.075, 0.12], [-1.075, -0.12]], 0.02, PAINT)
    })
  })
}

// Two sacks of straw on springs under a bar that is wedged between the posts. `give` is how far the roof of the cabin has pressed them.
const SACK = { x: 0.52, half: 0.24, high: 0.3, spring: 0.95 }
const SACKED = Array.from({ length: 22 }, (_, i) => {
  const a = (i / 22) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), k = (Math.abs(c) ** 3 + Math.abs(s) ** 3) ** (-1 / 3)
  return [c * k * (1 + rough(i, 3) * 0.05), s * k * (1 + rough(i * 1.3, 8) * 0.07)]
})
const BAR = piece(join(
  timber([-1.05, 0], [1.05, 0], 0.1, { seed: 82, wear: 0.04, count: 2 }),
  ...[-1, 1].map((side) => strap(side * POST - 0.07, -0.065, side * POST + 0.07, 0.065, [[side * POST, 0.03], [side * POST, -0.03]])),
))
export function drawSacks(pen, h, give) {
  const low = h + BUFFER + WINCH.roof, bar = low + SACK.high + SACK.spring, flat = clamp(give / 1.1), high = mix(SACK.high, 0.13, smooth(flat * 1.3)), y = low + give + high / 2
  pen.frame(0, bar, 0, () => drawPiece(pen, BAR))
  for (const side of [-1, 1]) {
    const x = side * SACK.x, top = Math.min(bar - 0.05, y + high / 2 + 0.03), wide = SACK.half * (1 + flat * 0.22)
    pen.coil(x, bar - 0.05, x, top, 0.085, 6, 0.022)
    pen.rect(x - 0.17, top - 0.03, 0.34, 0.03)
    const sack = SACKED.map(([a, b]) => [x + a * wide, y + (b * high) / 2])
    pen.shape(sack)
    pen.trace([[[x - wide * 0.7, y + high * 0.1], [x - wide * 0.1, y - high * 0.05], [x + wide * 0.75, y + high * 0.12]], [[x - wide * 0.3, y + high * 0.42], [x - wide * 0.38, y - high * 0.4]], [[x + wide * 0.36, y + high * 0.42], [x + wide * 0.3, y - high * 0.4]]], 0.012)
    // Straw sticks out of the seams.
    pen.line([[x - wide, y + 0.02], [x - wide - 0.07, y + 0.05]], 0.008)
    pen.line([[x + wide, y - 0.03], [x + wide + 0.06, y - 0.06]], 0.008)
    pen.line([[x + wide * 0.4, y - high / 2], [x + wide * 0.5, y - high / 2 - 0.045]], 0.008)
    pen.rim(sack, 0.012)
  }
}

// The bar over the edge of the bank; it is drawn up when the cabin stands there.
export function drawBarrier(pen, up) {
  const x = WINCH.sill.x1 + 0.02, y = WINCH.bank
  pen.line([[x, y - 0.05], [x, y + 0.95]], 0.05)
  pen.frame(x, y + 0.86, up * 1.35, () => {
    pen.line([[0.02, 0], [-0.24, 0]], 0.03)
    pen.trace(grain([-0.2, 0], [0, 0], 0.02, 4), 0.008)
  })
  pen.disc(x, y + 0.86, 0.035)
  pen.bolts([[x, y + 0.86]], 0.011)
}
