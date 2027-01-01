import { turnsOf } from '../tasks/wheel.js'
import { WHEEL, pressOf } from '../wheel.js'
import { UPPER } from '../world.js'
import { crankHandle, drawCrank } from './crank.js'
import { clamp, near } from './ease.js'
import { drawLeaves } from './leaves.js'
import { wind } from './parts.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'
import { drawBar, drawHeight, drawMast, drawNets, drawSacks } from './wheelmast.js'
import { PULLEY, drawBucketFront, drawHand, drawRound } from './wheelround.js'
import { drawBelt, drawCap, drawHours, drawLegs, drawMotor, drawWay } from './wheelstand.js'
import { drawTrial } from './wheeltrial.js'

const { x: X, y: Y } = WHEEL, GROUND = UPPER - Y
// What the moving parts remember between two pictures: how far the cord is drawn, the hook and the rod of the catch, the key under the bucket.
const records = new WeakMap()
function recall({ wheel, tasks }, time) {
  const goals = { cord: tasks.wheel.state === 'set' ? 0 : 1, hook: wheel.plan?.clacked && wheel.state === 'runs' ? 1 : 0, thrown: wheel.slack > 0 ? 1 : 0, key: wheel.state === 'ready' ? 1 : 0 }
  if (!records.has(wheel)) records.set(wheel, { time, ...goals })
  const m = records.get(wheel), dt = clamp(time - m.time, 0, 0.1)
  for (const key in goals) m[key] = near(m[key], goals[key], 13, dt)
  return Object.assign(m, { time })
}

const CORD = { x: 0.62, y: -1.52, long: 0.42 }
export const cordGrip = ({ wheel }) => ({ x: X + CORD.x, y: Y + tasselGrip(CORD.y, CORD.long, TUG * (records.get(wheel)?.cord ?? 0)) })
const forceTurn = ({ spring }) => spring * 0.05, hourTurn = ({ hand }) => hand * 6
export const forceGrip = ({ wheel }) => crankHandle(X + WHEEL.force, UPPER, forceTurn(wheel))
export const hourGrip = ({ wheel }) => crankHandle(X + WHEEL.hour, UPPER, hourTurn(wheel))

// The crank of the force turns a rod along the ground, and a key at its end turns the ring of the catch while the bucket stands over it.
function drawKey(pen, turn, up) {
  const y = GROUND + 0.055, from = WHEEL.force, to = -0.64
  pen.line([[from, y], [to, y]], 0.03)
  for (const x of [from + 0.7, -3.3, -2.0, to - 0.12]) pen.rect(x - 0.035, GROUND - 0.01, 0.07, 0.085)
  pen.trace([0, 1, 2, 3, 4, 5].map((i) => from + 0.4 + i * 0.68).map((x) => [[x, y + 0.012 * Math.sin(turn)], [x + 0.2, y + 0.012 * Math.sin(turn + 0.6)]]), 0.007)
  pen.line([[to, y], [to, y + 0.06 + up * 0.14]], 0.03)
  pen.line([[to - 0.035, y + 0.06 + up * 0.14], [to + 0.035, y + 0.06 + up * 0.14]], 0.02)
}
const HUB_CHAIN = 0.14, POST_CHAIN = 1.75
function drawHourChain(pen, turn) {
  const from = [WHEEL.hour, GROUND + POST_CHAIN], d = Math.hypot(...from), nx = -from[1] / d, ny = from[0] / d
  for (const side of [-1, 1]) pen.chain([[from[0] + nx * 0.06 * side, from[1] + ny * 0.06 * side], [nx * HUB_CHAIN * side, ny * HUB_CHAIN * side]], side * turn * 0.05, 0.045)
}
const bucketAngle = ({ angle, speed }, late) => angle - speed * late

// The wheel behind the hero.
export function drawWheel(pen, { sim, late, time }) {
  const { wheel, tasks, gateWheel } = sim, attempt = tasks.wheel
  drawTrial(pen, sim.trial)
  if (!pen.sees(X - 7.4, X + 5)) return
  const m = recall(sim, time), run = wheel.run * PULLEY
  drawLegs(pen)
  pen.frame(X, Y, 0, () => {
    drawNets(pen, wheel)
    drawMotor(pen, run)
    drawHeight(pen, wheel)
    drawMast(pen, wheel)
    drawSacks(pen, gateWheel)
    drawKey(pen, forceTurn(wheel), m.key)
  })
  pen.frame(X, Y, bucketAngle(wheel, late), () => drawRound(pen, { press: pressOf({ ...wheel, q: wheel.state === 'runs' ? wheel.q : { bucket: wheel.q.bucket - 35 } }), spring: wheel.spring, thrown: m.thrown, open: wheel.open }))
  drawWay(pen, turnsOf(wheel.q))
  pen.frame(X, Y, 0, () => {
    drawBelt(pen, run, wheel.slack)
    drawHourChain(pen, hourTurn(wheel))
    drawCrank(pen, WHEEL.force, GROUND, forceTurn(wheel), ['защёлка', `${attempt.set} Н`])
    drawCrank(pen, WHEEL.hour, GROUND, hourTurn(wheel), ['крюк у', `цифры ${attempt.second}`], { chain: POST_CHAIN })
  })
  drawCap(pen)
  pen.frame(X, Y, 0, () => {
    // The cord hangs from the brace of the legs.
    pen.line([[CORD.x, CORD.y + 0.02], [0.05, -0.1]], 0.011)
    drawTassel(pen, CORD.x, CORD.y, CORD.long, TUG * m.cord, wind(time, X) * 0.014)
  })
}
// What is on the viewer's side of the hero: the boards of the bucket, the hand with its hook, the bar and the leaves.
export function drawWheelFront(pen, { sim, late, time }) {
  if (!pen.sees(X - 7.4, X + 5)) return
  const { wheel } = sim, m = recall(sim, time)
  pen.frame(X, Y, bucketAngle(wheel, late), () => drawBucketFront(pen, wheel.open, `${wheel.q.bucket} кг`))
  pen.frame(X, Y, 0, () => {
    drawHand(pen, wheel.hand, m.hook)
    drawBar(pen, wheel)
  })
  // The chosen number stands on the hand that points at it.
  drawHours(pen, sim.tasks.wheel.second)
  drawLeaves(pen)
}
