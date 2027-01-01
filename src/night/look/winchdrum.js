import { TAU } from '../units.js'
import { WINCH } from '../winch.js'
import { drawMotor } from './haul.js'
import { drawPiece, drawSpring, join, piece, strap, timber } from './joinery.js'
import { arc } from './shapes.js'
import { stone } from './tackle.js'
import { HOOK } from './winchcabin.js'
import { TOP } from './winchshaft.js'

// The winch at the foot of the shaft, its rope over two wheels to the roof of the cabin, and the counterweight at the end of the beam.
const DRUM = { x: WINCH.drum, y: 0.66, r: 0.3, rim: 0.37 }
const RUN = DRUM.x + DRUM.r, WHEEL = 0.17
const NEAR = { x: RUN + WHEEL, y: TOP - 0.24 }, FAR = { x: -WHEEL, y: TOP - 0.24 }, AWAY = { x: RUN - WHEEL, y: TOP - 0.24 }
const PIVOT = { x: DRUM.x - 0.4, y: 0.16 }, LEVER = 1.12
const STAND = piece(join(
  timber([DRUM.x - 0.62, 0.05], [DRUM.x + 0.5, 0.05], 0.11, { seed: 91, wear: 0.04, flat: 1 }),
  timber([DRUM.x - 0.26, 0.05], [DRUM.x, DRUM.y + 0.02], 0.075, { seed: 92 }), timber([DRUM.x + 0.26, 0.05], [DRUM.x, DRUM.y + 0.02], 0.075, { seed: 93 }),
  strap(DRUM.x - 0.06, DRUM.y - 0.05, DRUM.x + 0.06, DRUM.y + 0.07, [[DRUM.x - 0.035, DRUM.y + 0.045], [DRUM.x + 0.035, DRUM.y + 0.045]]),
  { solids: [stone(DRUM.x + 0.55, 0.03, 0.2, 0.14, 5), stone(DRUM.x - 0.72, 0.03, 0.16, 0.12, 4)] },
))
const hanger = ({ x, y }) => ({ solids: [[[x - 0.028, y - 0.035], [x + 0.028, y - 0.035], [x + 0.045, TOP + 0.01], [x - 0.045, TOP + 0.01]]], bolts: [[x, y, 0.02]] })
const HANGERS = piece(join(hanger(NEAR), hanger(FAR), hanger(AWAY)))
const WEIGHT = piece(join(
  { solids: [[[-0.15, -0.5], [0.15, -0.5], [0.16, -0.46], [0.16, -0.13], [0.12, -0.09], [-0.12, -0.09], [-0.16, -0.13], [-0.16, -0.46]]], lines: [[[-0.14, -0.38], [0.14, -0.38]], [[-0.14, -0.25], [0.14, -0.25]]] },
  strap(-0.035, -0.52, 0.035, -0.02, [[0, -0.46], [0, -0.12]]),
))
// The counterweight hangs locked at `LOCKED` until the catches hold the cabin; then it draws, and stands at `LOW` when the cabin is at the bank.
export const LOCKED = 5.3, LOW = 2.15
export function drawCounter(pen, y) {
  const x = AWAY.x - WHEEL
  pen.chain([[x, AWAY.y], [x, y]], y, 0.07)
  pen.wheel(AWAY.x, AWAY.y, WHEEL, y / WHEEL, { spokes: 5 })
  pen.frame(x, y, 0, () => drawPiece(pen, WEIGHT))
}
// `s` is how high the cabin is, `share` how far the crank has drawn the spring, `press` whether the motor presses on the rim, `shake` the
// trembling of a rope that cannot lift its load.
export function drawWinch(pen, { s, share, press, driven, shake }) {
  const { x, y, r, rim } = DRUM, turn = -s / r, lean = 0.05 - share * 0.09 - press * 0.05
  drawPiece(pen, STAND)
  drawMotor(pen, { x, y, rim: rim + (1 - press) * 0.035 }, 2.45, driven)
  pen.wheel(x, y, rim, turn, { spokes: 6, rim: 0.16, hub: 0.18, teeth: 24 })
  pen.wheel(x, y, r - 0.02, turn, { spokes: 6, rim: 0.14, hub: 0.2 })
  // The arm of the clutch: the spring draws it to the crank, and the motor under it presses on the rim.
  pen.frame(PIVOT.x, PIVOT.y, lean, () => {
    pen.line([[0, 0], [0, LEVER]], 0.045)
    pen.trace([[[0.004, 0.06], [-0.004, LEVER - 0.08]]], 0.009)
    pen.disc(0, 0, 0.045)
    pen.disc(0, LEVER, 0.034)
    pen.bolts([[0, 0], [0, LEVER]], 0.012)
  })
  const eye = [PIVOT.x - Math.sin(lean) * LEVER, PIVOT.y + Math.cos(lean) * LEVER], long = 0.16 + share * 0.2, hook = WINCH.crank + 0.05
  drawSpring(pen, eye[0] - 0.03 - long, eye[0] - 0.03, eye[1], 0.055, 7, 0.02)
  pen.line([[hook, eye[1] - 0.05], [eye[0] - 0.03 - long, eye[1]]], 0.014)
  drawRope(pen, s, turn, shake)
  pen.edge([[x - 0.6, 0.106], [x + 0.48, 0.104]], 0.01)
}
function drawRope(pen, s, turn, shake) {
  const { x, y, r } = DRUM, swing = ([x0, y0], [x1, y1]) => Array.from({ length: 9 }, (_, i) => [x0 + (x1 - x0) * (i / 8) + Math.sin((i / 8) * Math.PI) * shake, y0 + (y1 - y0) * (i / 8)])
  pen.line(arc(x, y, r - 0.012, 0, TAU, 26), 0.055)
  pen.rope([
    ...arc(x, y, r, -TAU * 0.92, 0, 26), ...swing([RUN, y], [RUN, NEAR.y]), ...arc(NEAR.x, NEAR.y, WHEEL, Math.PI, Math.PI / 2, 6),
    ...arc(FAR.x, FAR.y, WHEEL, Math.PI / 2, 0, 6), ...swing([0, FAR.y], [0, s + HOOK - 0.02]),
  ], 0.034, s)
  for (const wheel of [NEAR, FAR]) pen.wheel(wheel.x, wheel.y, WHEEL - 0.012, -s / WHEEL, { spokes: 5, rim: 0.2 })
  drawPiece(pen, HANGERS)
}
