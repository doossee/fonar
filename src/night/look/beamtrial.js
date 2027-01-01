import { BEAM, TRIAL } from '../beam.js'
import { UPPER } from '../world.js'
import { drawIron, middleOf } from './beamirons.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { PAINT, paintText } from './sign.js'
import { rect } from './shapes.js'
import { stone } from './tackle.js'

// The small beam of the experiment: a peg every 20 cm, and irons that E hangs from peg to peg. Metres from the foot of its post.
const X = BEAM.x + BEAM.trial
export const SMALL = { y: 1.86, half: 0.9 }
const HOOK = 0.1, SHELF = { x: -0.44, y: 0.72 }
const POST = piece(join(
  timber([0, -0.3], [0, SMALL.y + 0.1], 0.1, { seed: 41, wear: 0.05, end: 0.075, knots: 3 }),
  { solids: [stone(-0.13, 0.01, 0.17, 0.12, 6), stone(0.15, 0.01, 0.2, 0.13, 9)] },
  strap(-0.054, 0.03, 0.054, 0.12, [[0, 0.075]]), strap(-0.046, SMALL.y - 0.32, 0.046, SMALL.y - 0.25),
  timber([0, 0.42], [SHELF.x + 0.08, SHELF.y - 0.03], 0.04, { seed: 43 }),
  { solids: [rect(SHELF.x - 0.14, SHELF.y - 0.03, 0.03, SHELF.y)], bolts: [[-0.02, SHELF.y - 0.015]] },
))
const PEGS = [-4, -3, -2, -1, 1, 2, 3, 4].map((n) => n * 0.2)
const STAFF = piece(join(
  timber([-SMALL.half, 0], [SMALL.half, 0], 0.075, { seed: 44, wear: 0.03, count: 2 }),
  ...[-1, 1].map((side) => strap(side * (SMALL.half - 0.02) - 0.022, -0.044, side * (SMALL.half - 0.02) + 0.022, 0.044)),
  // Every peg is a hook under the staff.
  ...PEGS.map((x) => ({ solids: [rect(x - 0.007, -0.075, x + 0.007, -0.03), rect(x - 0.02, -0.085, x + 0.02, -0.072)] })),
  { solids: [[[-0.075, -0.045], [0.075, -0.045], [0.05, 0.075], [-0.05, 0.075]], [[-0.012, 0.07], [0.012, 0.07], [0.005, 0.2], [-0.005, 0.2]]], bolts: [[0, 0, 0.03], [-0.045, -0.025], [0.045, -0.025]] },
))
const IRONS = { left: { w: 0.19, h: 0.26, seed: 5 }, more: { w: 0.13, h: 0.13, seed: 6 }, right: { w: 0.165, h: 0.165, seed: 7 } }
function drawLoad(pen, x, y, { w, h, seed }, kg) {
  pen.frame(x, y, 0, () => {
    pen.line([[0, HOOK], [0, -0.01]], 0.012)
    drawIron(pen, w, h, seed)
    paintText(pen, `${kg}`, 0, middleOf(h), Math.min(0.2, h * 0.95))
  })
}
// Where an iron hangs on the tilted staff, `at` centimetres from the middle, below 0 on the left.
function hookAt({ tilt }, at) {
  const m = at / 100, c = Math.cos(tilt), s = Math.sin(tilt)
  return { x: m * c - 0.08 * s, y: SMALL.y - m * s - 0.08 * c - HOOK }
}
export const trialGrip = ({ beam: { trial } }) => {
  const { x, y } = hookAt(trial, trial.at)
  return { x: X + x, y: UPPER + y - 0.18 }
}
export function drawBeamTrial(pen, { beam: { trial } }) {
  if (!pen.sees(X - 1.5, X + 1.5)) return
  pen.frame(X, UPPER, 0, () => {
    drawPiece(pen, POST)
    // The needle over the pin points to this mark while the staff is level.
    pen.line([[0, SMALL.y + 0.1], [0, SMALL.y + 0.29], [0.0, SMALL.y + 0.31]], 0.03)
    pen.line([[0, SMALL.y + 0.235], [0, SMALL.y + 0.3]], 0.014, PAINT)
    const { left, more, right } = TRIAL, near = hookAt(trial, -left.at), far = hookAt(trial, -more.at), moved = hookAt(trial, trial.at)
    // Between two pegs the iron is lifted a little by the hand.
    const lift = Math.sin(Math.min(1, trial.time / 0.4) * Math.PI) * 0.05, k = trial.more
    drawLoad(pen, near.x, near.y, IRONS.left, left.kg)
    drawLoad(pen, SHELF.x + (far.x - SHELF.x) * k, SHELF.y + 0.23 + (far.y - SHELF.y - 0.23) * k, IRONS.more, more.kg)
    drawLoad(pen, moved.x, moved.y + lift, IRONS.right, right.kg)
    pen.frame(0, SMALL.y, -trial.tilt, () => drawPiece(pen, STAFF))
  })
}
