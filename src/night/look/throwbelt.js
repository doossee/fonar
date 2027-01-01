import { HALF, THROW } from '../throw.js'
import { number } from '../lessons.js'
import { raisedBelt } from './belts.js'
import { ARM, cordPost, drawCordPost, postGrip } from './cordpost.js'
import { crankHandle, drawCrank } from './crank.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { rect, ring } from './shapes.js'
import { stone } from './tackle.js'

// The raised belt with its drive, the bolt before the box, the crank and the post of the cord. All places are metres from the end of
// the belt, heights are counted from its running surface.
export const GROUND = -0.9
const BELT = raisedBelt(THROW.tail, 0), { drum } = BELT
const FRAME = -0.36
const trestle = (x, seed) => [
  timber([x - 0.24, GROUND - 0.16], [x - 0.07, FRAME + 0.02], 0.07, { seed, wear: 0.06 }), timber([x + 0.24, GROUND - 0.16], [x + 0.07, FRAME + 0.02], 0.07, { seed: seed + 1, wear: 0.06 }),
  timber([x - 0.17, GROUND + 0.2], [x + 0.17, GROUND + 0.2], 0.045, { seed: seed + 2, count: 1 }), timber([x - 0.17, FRAME], [x + 0.17, FRAME], 0.06, { seed: seed + 3, count: 1 }),
]
const STAND = piece(join(
  ...[-3.2, -2.05, -0.95].flatMap((x, i) => trestle(x, 60 + i * 5)),
  // The last trestle stands on the edge of the pit and leans out under the end of the belt.
  timber([-0.62, GROUND - 0.2], [-0.12, -0.33], 0.075, { seed: 81 }), strap(-0.2, -0.36, -0.05, -0.3, [[-0.12, -0.33]]),
))

// The driving wheel turns all the time with the speed that the crank has set. Its strap grips when a roller comes down on it.
const DRIVE = { x: -4.05, y: -0.42, r: 0.36, small: 0.1 }
const BEARING = piece(join(
  timber([DRIVE.x - 0.3, GROUND - 0.1], [DRIVE.x - 0.02, DRIVE.y], 0.075, { seed: 90 }), timber([DRIVE.x + 0.3, GROUND - 0.1], [DRIVE.x + 0.02, DRIVE.y], 0.075, { seed: 91 }),
  { solids: [ring(DRIVE.x, DRIVE.y, 0.062)], bolts: [[DRIVE.x, DRIVE.y, 0.02]] },
  { solids: [stone(DRIVE.x - 0.34, GROUND + 0.02, 0.2, 0.13, 4), stone(DRIVE.x + 0.36, GROUND + 0.02, 0.18, 0.12, 9)] },
))
function drawDrive(pen, { wheel }, grip) {
  const { x, y, r, small } = DRIVE, dx = drum.x - x, dy = drum.y - y, d = Math.hypot(dx, dy), nx = -dy / d, ny = dx / d
  const side = (s, sag) => {
    const from = [x + nx * r * s, y + ny * r * s], to = [drum.x + nx * small * s, drum.y + ny * small * s]
    return [from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - sag], to]
  }
  const upper = side(1, 0.05 * (1 - grip) + 0.03 * grip)
  pen.line(upper, 0.022)
  pen.line(side(-1, 0.05 * (1 - grip)), 0.022)
  pen.trace([upper], 0.007)
  // The roller on its arm.
  const [px, py] = upper[1], hinge = [px + 0.02, py + 0.42]
  pen.line([hinge, [px, py + 0.055 + 0.07 * (1 - grip)]], 0.024)
  pen.wheel(px, py + 0.055 + 0.07 * (1 - grip), 0.05, grip * wheel * 8, { spokes: 3, rim: 0.35 })
  pen.line([hinge, [THROW.tail + 0.28, -0.02]], 0.02)
  pen.bolts([hinge], 0.012)
  for (const s of [-1, 1]) pen.chain([[x + s * 0.075, y], [x + s * 0.075, GROUND]], s * wheel * 0.2, 0.045)
  pen.wheel(x, y, r, -wheel / r, { spokes: 6, rim: 0.16, hub: 0.22 })
  drawPiece(pen, BEARING)
  pen.wheel(drum.x, drum.y, small, -(wheel * grip) / small, { spokes: 4, rim: 0.3, hub: 0.3 })
}

// The bolt is an iron bar that stands before the box, in a guide on two posts beside the belt.
const BOLT = { x: HALF - THROW.run + 0.045, high: 1.06, up: 0.52 }
const GUIDE = piece(join(
  timber([BOLT.x + 0.075, -0.45], [BOLT.x + 0.075, BOLT.high], 0.07, { seed: 97, end: 0.055, wear: 0.05 }),
  strap(BOLT.x - 0.035, 0.56, BOLT.x + 0.12, 0.61, [[BOLT.x + 0.075, 0.585]]), strap(BOLT.x - 0.035, 0.86, BOLT.x + 0.12, 0.91, [[BOLT.x + 0.075, 0.885]]),
  { solids: [rect(BOLT.x - 0.03, BOLT.high - 0.03, BOLT.x + 0.12, BOLT.high + 0.02)] },
))
const BAR = piece({ solids: [rect(-0.02, 0.02, 0.02, 0.96), rect(-0.035, 0.9, 0.035, 0.94)], lines: [[[-0.008, 0.06], [-0.008, 0.86]]], bolts: [[0, 0.92]] })
export function drawBolt(pen, open) {
  pen.frame(BOLT.x, open * BOLT.up, 0, () => drawPiece(pen, BAR))
  drawPiece(pen, GUIDE)
  pen.wheel(BOLT.x + 0.01, BOLT.high + 0.06, 0.05, -open * 9, { spokes: 3, rim: 0.3, hub: 0.4 })
}
const CLEAT = piece({ solids: [[[-0.05, 0], [0.012, 0], [0.012, 0.15], [-0.012, 0.17], [-0.03, 0.15]], [[-0.13, 0], [-0.03, 0], [-0.03, 0.1]]], bolts: [[-0.02, 0.06, 0.016]] })
// The cleat lies behind the box and goes round with the belt.
function drawCleat(pen, belt) {
  const [x, y, angle] = BELT.at(-THROW.run - HALF - 0.012 - drum.x + belt)
  pen.frame(x, y, angle, () => pen.frame(0, 0.046, 0, () => drawPiece(pen, CLEAT)))
}
export function drawThrowBelt(pen, thrower, grip) {
  drawPiece(pen, STAND)
  drawCleat(pen, thrower.belt)
  BELT.draw(pen, thrower.belt)
  drawDrive(pen, thrower, grip)
}

const turnOf = (speed) => speed * 2.4
export const throwCrankGrip = (speed) => crankHandle(THROW.edge + THROW.crank, THROW.top + GROUND, turnOf(speed))
export function drawThrowCrank(pen, speed, set) {
  // The crank shifts the strap of the driving wheel by a rod along the ground.
  pen.line([[THROW.crank, GROUND + 0.13], [DRIVE.x - 0.2, GROUND + 0.13]], 0.026)
  for (const x of [THROW.crank + 0.8, THROW.crank + 1.7]) pen.rect(x - 0.03, GROUND - 0.05, 0.06, 0.21)
  drawCrank(pen, THROW.crank, GROUND, turnOf(speed), `${number(set)} м/с`)
}

const POST = cordPost({ seed: 36 })
export const throwCordGrip = (pulled) => postGrip(THROW.edge + THROW.cord, THROW.top + GROUND, pulled)
export function drawThrowCord(pen, pulled, open, time) {
  pen.frame(THROW.cord, GROUND, 0, () => {
    // The wire runs over the post to the bolt.
    pen.line([[ARM.x, ARM.y + 0.03], [0, 2.09], [BOLT.x + 0.01 - THROW.cord, BOLT.high - GROUND + 0.11], [BOLT.x - 0.035 - THROW.cord, BOLT.high - GROUND + 0.06], [BOLT.x - THROW.cord, 0.94 - GROUND + open * BOLT.up]], 0.011)
    drawCordPost(pen, POST, THROW.edge + THROW.cord, pulled, time)
  })
}
