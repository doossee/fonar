import { number } from '../lessons.js'
import { UPPER } from '../world.js'
import { TRIAL, ragAt } from '../wheeltrial.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { INK } from './parts.js'
import { drawPlate, halfOfPlate } from './plate.js'
import { drawSign } from './sign.js'
import { rect } from './shapes.js'
import { stone } from './tackle.js'

// The small wheel of the experiment, measured from the foot of its post. The post stands beside it and holds the axle on an arm.
const { x: X, y: H, r: R } = TRIAL, TOP = 2.35, SIDE = 0.78, HANDLE = { x: -0.7, y: 0.84, r: 0.13 }
const POST = piece(join(
  timber([SIDE, -0.3], [SIDE, TOP - 0.1], 0.1, { seed: 81, end: 0.07, knots: 3, wear: 0.06 }),
  strap(SIDE - 0.06, 0.03, SIDE + 0.06, 0.11, [[SIDE, 0.07]]),
  { solids: [stone(SIDE - 0.14, 0.02, 0.17, 0.12, 5), stone(SIDE + 0.13, 0.01, 0.15, 0.1, 6)] },
  timber([SIDE + 0.12, H], [-0.06, H], 0.06, { seed: 84, end: 0.05 }),
  strap(SIDE - 0.06, H - 0.05, SIDE + 0.06, H + 0.05, [[SIDE, H]]),
  timber([HANDLE.x, -0.2], [HANDLE.x, HANDLE.y + 0.07], 0.07, { seed: 83, end: 0.06 }),
))
const STONE = piece({ solids: [stone(0, 0, 0.17, 0.15, 12)], lines: [[[-0.05, 0.03], [0, 0], [0.04, 0.03]], [[0, 0], [-0.01, -0.04]]] })
const SCOOP = piece(join({
  solids: [rect(-0.12, -0.1, 0.12, -0.078), rect(-0.12, -0.1, -0.1, 0.02), rect(0.1, -0.1, 0.12, 0.02)], bolts: [[-0.11, -0.03], [0.11, -0.03]],
}))
const turnOf = ({ angle }) => angle * 2.2 + 0.7
export const trialGrip = ({ trial }) => {
  const a = turnOf(trial)
  return { x: X + HANDLE.x + Math.cos(a) * HANDLE.r, y: UPPER + HANDLE.y + Math.sin(a) * HANDLE.r }
}
const SPEED_PLATE = { half: 0.27, high: 0.21, size: 0.17 }
// Where the plate with the speed begins, in metres from the post of `TRIAL`.
export const speedPlateFrom = (scale) => SIDE - halfOfPlate(scale, SPEED_PLATE)
export function drawTrial(pen, trial) {
  if (!pen.sees(X - 1.6, X + 1.8)) return
  pen.frame(X, UPPER, 0, () => {
    drawPiece(pen, POST)
    drawSign(pen, SIDE, 0, [`сейчас ${number(trial.force)} Н`, `внизу ${number(trial.most)} Н`], { seed: 23, size: 0.2, middle: TOP })
    drawPlate(pen, SIDE, 0.55, `${number(TRIAL.v)} м/с`, SPEED_PLATE)
    const a = turnOf(trial)
    // A cord round both wheels.
    pen.line([[HANDLE.x - 0.03, HANDLE.y + 0.065], [-0.05, H + 0.09]], 0.013)
    pen.line([[HANDLE.x + 0.05, HANDLE.y - 0.05], [0.04, H - 0.09]], 0.013)
    pen.wheel(HANDLE.x, HANDLE.y, 0.07, a, { spokes: 3, rim: 0.3, hub: 0.4 })
    pen.line([[HANDLE.x, HANDLE.y], [HANDLE.x + Math.cos(a) * HANDLE.r, HANDLE.y + Math.sin(a) * HANDLE.r]], 0.03)
    pen.disc(HANDLE.x + Math.cos(a) * HANDLE.r, HANDLE.y + Math.sin(a) * HANDLE.r, 0.028)
    pen.wheel(0, H, R + 0.09, trial.angle + Math.PI / 8, { spokes: 8, rim: 0.075, hub: 0.12 })
    pen.frame(0, H, trial.angle, () => {
      // The scales: a spring from the hub holds the scoop, and stretches a little more the harder it is pulled.
      const more = Math.max(0, trial.force - 9.8) * 0.0022
      pen.coil(0, -0.06, 0, -R + 0.13 - more, 0.032, 6, 0.014)
      pen.line([[-0.11, -R + 0.02 - more], [0, -R + 0.13 - more], [0.11, -R + 0.02 - more]], 0.013)
      pen.frame(0, -R - more, 0, () => {
        drawPiece(pen, STONE)
        drawPiece(pen, SCOOP)
      })
    })
    // The rag is tied to the rim on the other side.
    const { x, y } = ragAt(trial.angle)
    pen.frame(x, H + y, trial.angle, () => {
      pen.shape([[-0.09, -0.035], [0.08, -0.04], [0.1, 0.02], [0.05, 0.055], [-0.02, 0.045], [-0.1, 0.03]])
      pen.trace([[[-0.06, 0.02], [0.05, 0.03]], [[-0.03, -0.03], [-0.02, 0.035]]], 0.008)
    })
    pen.g.fillStyle = INK
    pen.g.beginPath()
    for (const { x: dx, y: dy } of trial.flying) {
      pen.g.moveTo(dx + 0.022, H + dy)
      pen.g.arc(dx, H + dy, 0.022, 0, Math.PI * 2)
    }
    pen.g.fill()
  })
}
