import { number } from '../lessons.js'
import { STAR } from '../star.js'
import { star as TASK } from '../tasks/star.js'
import { UPPER } from '../world.js'
import { HUB, crankHandle, drawTurner } from './crank.js'
import { smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { MAST } from './mast.js'
import { wind } from './parts.js'
import { ARM, GROUND, POLE } from './rig.js'
import { arc, rect } from './shapes.js'
import { drawSign } from './sign.js'
import { drawTassel } from './tassel.js'

// The step on the left pole, seen from the star: an iron runner on rollers whose tongue points to the height, a small board to sit on
// that folds down on its hinge, and over it an arm from which the cord hangs. A chain from the crank on the mast draws it up.
const X = -POLE.x, ARMED = { x: STAR.cord.x, y: STAR.cord.y + 0.15, cord: 0.1 }, CHAIN = 0.075
const RUNNER = piece(join(
  { solids: [rect(0.02, -0.13, 0.085, 0.16), [[0.03, 0.15], [0.075, 0.15], [0.075, ARMED.y - 0.05], [0.115, ARMED.y - 0.018], [ARMED.x + 0.02, ARMED.y - 0.018], [ARMED.x + 0.02, ARMED.y + 0.016], [0.05, ARMED.y + 0.016], [0.03, ARMED.y - 0.01]]] },
  { solids: [rect(-0.05, -0.11, 0.07, -0.05), rect(-0.05, 0.055, 0.07, 0.115)], bolts: [[-0.034, -0.08], [0.052, -0.08], [-0.034, 0.085], [0.052, 0.085]] },
  // The tongue: its tip lies on the marks of the pole.
  { solids: [[[0.08, -0.028], [0.08, 0.028], [-0.03, 0]]] },
))
const SEAT = piece(join(
  timber([-0.36, -0.018], [0.02, -0.018], 0.05, { seed: 91, wear: 0.04, count: 1 }),
  strap(-0.36, -0.048, -0.32, 0.012), strap(-0.1, -0.048, -0.02, 0.012, [[-0.06, -0.018]]),
  { solids: [[[-0.25, -0.04], [-0.21, -0.04], [-0.01, -0.15], [-0.03, -0.17]]] },
))
const TOP = ARM.y - 0.1
const turnOf = (seat) => (TASK.dial.from - seat) * 5
export const stepGrip = ({ star }) => crankHandle(STAR.x + STAR.crank, UPPER, turnOf(star.seat))
const foldOf = (fold) => 1.45 * smooth(fold / 0.45) + 0.1 * Math.sin(Math.min(1, fold) * 14) * (1 - fold) * (fold > 0.4 ? 1 : 0)
// On a phone the picture goes down after the flight and the plates of the bank would slide under the buttons, so they fade for that time.
const PHONE = 60
export const plateSeen = (pen, { state, y }) => (state === 'flight' && pen.scale() < PHONE ? 1 - smooth((-y - 0.2) / 1.2) : 1)
export function drawStep(pen, { star, tasks }, pulled, time) {
  const { seat, fold } = star, along = X + CHAIN, foot = -MAST.x + 0.02
  // Up the mast, along under its arm and down to the runner.
  pen.chain([[foot + 0.17, GROUND + HUB.y], [foot + 0.17, TOP - 0.05]], seat, 0.05)
  pen.chain([[foot + 0.2, TOP + 0.035], [along - 0.04, TOP + 0.035]], seat, 0.05)
  pen.chain([[along, TOP], [along, seat + 0.14]], seat, 0.05)
  for (const [x, r] of [[foot + 0.22, 0.05], [along - 0.045, 0.045]]) {
    pen.shape(rect(x - 0.016, TOP, x + 0.016, ARM.y))
    pen.wheel(x, TOP - 0.01, r, seat / r, { spokes: 3, rim: 0.3, hub: 0.4 })
  }
  drawTurner(pen, foot - 0.02, GROUND + HUB.y, turnOf(seat))
  pen.g.save()
  pen.g.globalAlpha *= plateSeen(pen, star)
  drawSign(pen, -MAST.x, 0, ['высота', `${number(tasks.star.set, 2)} м`], { seed: 23, size: 0.24, middle: GROUND + 1.95 })
  pen.g.restore()
  pen.frame(X, seat, 0, () => {
    pen.frame(-0.02, -0.075, foldOf(fold), () => drawPiece(pen, SEAT))
    drawPiece(pen, RUNNER)
    pen.line(arc(-0.02, -0.09, 0.022, 0, Math.PI * 2, 10), 0.012)
    drawTassel(pen, ARMED.x, ARMED.y - 0.01, ARMED.cord, pulled, wind(time, STAR.x) * 0.012)
  })
}
