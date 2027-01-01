import { COUPLE } from '../couple.js'
import { number } from '../lessons.js'
import { TAU } from '../units.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { polar, rect, ring } from './shapes.js'
import { PAINT, drawSign } from './sign.js'

// The bridge turns like the beam of a scale round an axle in the middle of the ravine. A weight on its drum turns it, and a clock over it
// tells for how long. All places are metres from the axle and from the ground.
const HALF = COUPLE.bridge / 2, AXLE = -0.12, DEEP = -5.4, CLOCK = { y: 3.05, r: 0.56 }, SPROCKET = 0.15, ROUND = 15
const LEG = 0.62
const PIER = piece(join(
  timber([-LEG - 0.35, DEEP], [-0.1, AXLE + 0.12], 0.17, { seed: 601, wear: 0.05, end: 0.12, count: 3, knots: 4 }), timber([LEG + 0.35, DEEP], [0.1, AXLE + 0.12], 0.17, { seed: 602, wear: 0.05, end: 0.12, count: 3, knots: 4 }),
  timber([-0.74, -2.9], [0.74, -2.9], 0.1, { seed: 603, wear: 0.05 }), timber([-0.42, -1.5], [0.42, -1.5], 0.09, { seed: 604, wear: 0.05 }),
  ...[[-0.6, -2.9], [0.6, -2.9], [-0.35, -1.5], [0.35, -1.5]].map(([x, y]) => strap(x - 0.08, y - 0.07, x + 0.08, y + 0.07, [[x, y]])),
))
const MAST = piece(join(
  timber([0, -1.6], [0, CLOCK.y - CLOCK.r + 0.05], 0.13, { seed: 611, wear: 0.05, end: 0.1, count: 3, knots: 3 }), strap(-0.075, 1.72, 0.075, 1.8, [[0, 1.76]]),
  { solids: [ring(0, CLOCK.y, CLOCK.r, 44), rect(-0.06, CLOCK.y + CLOCK.r - 0.02, 0.06, CLOCK.y + CLOCK.r + 0.08), [[-0.2, CLOCK.y + CLOCK.r - 0.03], [0.2, CLOCK.y + CLOCK.r - 0.03], [0, CLOCK.y + CLOCK.r + 0.22]]],
    lines: [ring(0, CLOCK.y, CLOCK.r - 0.03, 44), ring(0, CLOCK.y, CLOCK.r - 0.055, 44)], bolts: Array.from({ length: 8 }, (_, i) => { const [x, y] = polar(CLOCK.r - 0.016, (i + 0.5) / 8 * TAU); return [x, y + CLOCK.y] }) },
))
// The bridge: two rails on a trussed beam with iron at both ends. Its frame lies in the axle, the rails run at `up`.
const UP = COUPLE.rail - AXLE, LOW = -0.42
const SPAN = piece(join(
  timber([-1.1, LOW], [1.1, LOW], 0.075, { seed: 621, wear: 0.04, count: 1 }),
  ...[-1, 1].flatMap((side) => [
    timber([side * 1.1, LOW], [side * (HALF - 0.1), UP - 0.2], 0.07, { seed: 622 + side, wear: 0.04, count: 1 }), timber([side * 1.1, LOW - 0.03], [side * 1.1, UP - 0.16], 0.07, { seed: 625 + side, count: 1 }),
    timber([side * 1.1, LOW + 0.02], [0, UP - 0.2], 0.05, { seed: 628 + side, count: 1 }), strap(side * 1.1 - 0.05, LOW - 0.055, side * 1.1 + 0.05, LOW + 0.055, [[side * 1.1, LOW]]),
  ]),
  timber([-HALF + 0.03, UP - 0.16], [HALF - 0.03, UP - 0.16], 0.13, { seed: 631, wear: 0.02, count: 3 }),
  ...Array.from({ length: 8 }, (_, i) => { const x = -1.72 + i * 0.4914; return { solids: [rect(x - 0.08, UP - 0.12, x + 0.08, UP - 0.055)], bolts: [[x - 0.03, UP - 0.05], [x + 0.03, UP - 0.05]] } }),
  { solids: [rect(-HALF + 0.01, UP - 0.034, HALF - 0.01, UP)] }, ...[-1, 1].map((side) => strap(side * (HALF - 0.08) - 0.06, UP - 0.24, side * (HALF - 0.08) + 0.06, UP - 0.034, [[side * (HALF - 0.08), UP - 0.08], [side * (HALF - 0.08), UP - 0.19]])),
  { solids: [ring(0, 0, 0.17, 24), [[-0.24, UP - 0.2], [0.24, UP - 0.2], [0.09, -0.1], [-0.09, -0.1]]], lines: [ring(0, 0, 0.13, 24)], bolts: [[0, 0, 0.05], [-0.15, UP - 0.16], [0.15, UP - 0.16]] },
))
const WEIGHT = piece({
  solids: [[[-0.17, -0.62], [0.17, -0.62], [0.19, -0.58], [0.19, -0.14], [0.13, -0.06], [-0.13, -0.06], [-0.19, -0.14], [-0.19, -0.58]], ring(0, -0.02, 0.05)],
  lines: [[[-0.18, -0.5], [0.18, -0.5]], [[-0.18, -0.2], [0.18, -0.2]]], bolts: [[-0.13, -0.35], [0.13, -0.35]],
})
const on = (part, r) => [Math.sin(part * TAU) * r, CLOCK.y + Math.cos(part * TAU) * r]
function drawDial(pen, T, clock) {
  const { r } = CLOCK
  for (let s = 0; s < ROUND; s++) pen.line([on(s / ROUND, r - 0.085), on(s / ROUND, r - (s % 5 ? 0.13 : 0.17))], s ? 0.014 : 0.034, PAINT)
  // The one notch is a wedge at the second when the bridge lies level.
  const at = T / ROUND, { g } = pen
  g.fillStyle = PAINT
  g.beginPath()
  for (const [part, far] of [[at - 0.022, r - 0.065], [at + 0.022, r - 0.065], [at, r - 0.25]]) g.lineTo(...on(part, far))
  g.fill()
  const now = clock / ROUND
  pen.line([on(now + 0.5, 0.1), on(now, r - 0.23)], 0.034, PAINT)
  pen.disc(0, CLOCK.y, 0.045)
  pen.traceRing(0, CLOCK.y, 0.024)
}
// `settled` is how far the latched bridge has sunk onto its bearings, 0 to 1.
export function drawBridge(pen, { q, clock, bridge }, settled) {
  const x = q.d + HALF, turned = COUPLE.steep - bridge
  pen.frame(x, 0, 0, () => {
    // An endless chain runs from the axle up to the clock.
    drawPiece(pen, PIER)
    const low = AXLE - 1.5 - turned * SPROCKET * 2.2
    pen.rope([[0.24, AXLE], [0.24, low]], 0.022, turned)
    pen.frame(0.24, low, 0, () => drawPiece(pen, WEIGHT))
    drawPiece(pen, MAST)
    for (const side of [-1, 1]) pen.chain([[side * SPROCKET, AXLE], [side * 0.09, CLOCK.y - CLOCK.r + 0.02]], side * turned * SPROCKET, 0.045)
    drawDial(pen, q.T, Math.min(clock ?? 0, q.T + 9))
    drawSign(pen, 0, 0, ['мост после сцепки', `через ${number(q.T)} с`], { seed: 41, size: 0.24, middle: 2.12 })
    pen.frame(0, AXLE - (COUPLE.dip / 2) * settled, bridge, () => {
      drawPiece(pen, SPAN)
      pen.edge([[-HALF + 0.01, UP - 0.004], [HALF - 0.01, UP - 0.004]], 0.01)
      pen.line([[-HALF + 0.035, UP - 0.24], [-HALF + 0.035, UP]], 0.05, PAINT)
    })
  })
}

// The buffer before the edge falls forward between the rails; the flap behind it stops wheels, and the hook under the edge takes the end
// of the bridge.
const PAD = piece({
  solids: [rect(0, -0.026, 0.33, 0.026), [[0.31, -0.12], [0.375, -0.12], [0.39, 0], [0.375, 0.12], [0.31, 0.12]], ring(0, 0, 0.045)],
  lines: [[[0.05, 0], [0.29, 0]], [[0.325, -0.1], [0.325, 0.1]]], bolts: [[0, 0, 0.024]],
})
const HOOK = piece({ solids: [[[-0.03, -0.02], [0.16, -0.03], [0.19, 0.0], [0.19, 0.07], [0.155, 0.07], [0.15, 0.02], [-0.03, 0.025]], ring(0, 0, 0.04)], bolts: [[0, 0, 0.02]] })
export function drawStop(pen, { q: { d }, buffer, latch }, flap) {
  pen.frame(d - 0.12, -0.22, -1.1 * (1 - latch), () => drawPiece(pen, HOOK))
  pen.frame(d - 0.4, 0.03, 0.05 + buffer * 1.9, () => drawPiece(pen, PAD))
  pen.frame(d - 0.3, 0.06, 0.1 + flap * 0.95, () => pen.shape([[0, -0.02], [0.15, -0.015], [0.15, 0.015], [0, 0.02]]))
}
const WAY = { x: 2.75, y: 2.42 }
const SIGNPOST = piece(timber([WAY.x, -0.3], [WAY.x, WAY.y + 0.1], 0.075, { seed: 641, wear: 0.06, end: 0.065, knots: 2 }))
export function drawWaySign(pen, { q }) {
  drawPiece(pen, SIGNPOST)
  drawSign(pen, WAY.x, 0, ['до моста', `${number(q.d)} м`], { seed: 43, size: 0.24, middle: WAY.y })
}
