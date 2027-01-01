import { number } from '../lessons.js'
import { SLOPE, slopeLength } from '../slope.js'
import { clamp, near, smooth } from './ease.js'
import { wind } from './parts.js'
import { drawPlate } from './plate.js'
import { arc } from './shapes.js'
import { BACK, HITCH, drawBoom, drawCart, drawFoot } from './slopeboom.js'
import { HOOK, ROOF, cordGrip as cordAt, drawCabin } from './slopecabin.js'
import { BEAM, drawBracket, drawDogs, drawMast, drawStop } from './slopemast.js'
import { drawPlank } from './slopeplank.js'
import { drawWinch } from './slopewinch.js'
import { tangent } from './tackle.js'

// The slope whose lower end is moved along the floor, the cart on it and the cabin that it draws up.
const { topX, floor, liftX, rise, strain: STRAIN } = SLOPE
// The rope runs up between the two timbers of the mast.
const RUN = topX + 0.01, NEAR = { x: RUN + 0.16, y: BEAM - 0.3, r: 0.16 }, FAR = { x: liftX - 0.16, y: BEAM - 0.3, r: 0.16 }
// How far the light frame of the cabin leans after a blow, per metre of its height; the floor stays under the rider.
const LEAN = 0.008

// What the moving parts remember between two pictures.
const records = new WeakMap()
function recall({ sim, time }) {
  const { state } = sim.lift, pulled = state === 'ready' ? 0 : 1, hold = state === 'back' ? 1 : 0, dogs = ['stopped'].includes(state) ? 1 : 0
  if (!records.has(sim)) records.set(sim, { time, cord: pulled, hold, dogs, driven: 0, angle: 0 })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  return Object.assign(m, { time, cord: near(m.cord, pulled, 14, dt), hold: near(m.hold, hold, 9, dt), dogs: near(m.dogs, dogs, 22, dt) })
}
export const cordGrip = (sim) => cordAt(sim, records.get(sim)?.cord ?? 0)

// How hard the rope strains in vain, from 0 to 1: it is tight at once and gives up slowly at the end.
const strainOf = ({ state, time }) => (state === 'strains' ? clamp(time * 6) * clamp((STRAIN + 0.35 - time) * 2.4) : 0)
function tremble(lift, stopped) {
  const strained = strainOf(lift)
  if (strained) return Math.sin(lift.time * 71) * strained * 0.9
  return stopped < 2 ? Math.min(1.5, lift.hit / 2.4) * Math.exp(-3.5 * stopped) * Math.sin(34 * stopped) : 0
}
// A stretched rope swings between its ends like a string.
function string([x0, y0], [x1, y1], swing) {
  if (Math.abs(swing) < 0.0005) return [[x0, y0], [x1, y1]]
  const d = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / d, ny = (x1 - x0) / d
  return Array.from({ length: 11 }, (_, i) => {
    const t = i / 10, k = Math.sin(t * Math.PI) * swing
    return [x0 + (x1 - x0) * t + nx * k, y0 + (y1 - y0) * t + ny * k]
  })
}
// The rope from the cart to the cabin. What the cart takes from it on the slope, the cabin gives back on the other side.
function drawRope(pen, neck, eye, hook, shake, travel) {
  const { contact } = tangent(eye, neck, -1), top = NEAR.y + NEAR.r, under = [neck.x + Math.cos(contact) * neck.r, neck.y + Math.sin(contact) * neck.r]
  pen.rope([
    ...string(eye, under, shake * 0.012), ...arc(neck.x, neck.y, neck.r, contact, 0, 6),
    ...string([RUN, neck.y], [RUN, NEAR.y], shake * 0.018), ...arc(NEAR.x, NEAR.y, NEAR.r, Math.PI, Math.PI / 2, 6),
    ...string([NEAR.x, top], [FAR.x, top], shake * 0.01), ...arc(FAR.x, FAR.y, FAR.r, Math.PI / 2, 0, 6),
    ...string([liftX, FAR.y], hook, shake * 0.03),
  ], 0.03, -travel)
}

export function drawSlope(pen, stage) {
  if (!pen.sees(topX - 13, liftX + 4)) return
  const { sim, poses, time } = stage, { lift } = sim, { H } = lift.q, cabin = poses.get(sim.liftBody), m = recall(stage), head = floor + H
  drawPlank(pen, lift, time)
  const angle = Math.atan2(H, lift.foot), c = Math.cos(angle), s = Math.sin(angle), stopped = lift.state === 'stopped' ? lift.time : Infinity
  const shake = tremble(lift, stopped), strained = strainOf(lift), roof = cabin.y + ROOF, lean = strained ? shake * 0.002 : shake * LEAN
  // A cart that strains in vain stretches the rope a little.
  const gone = clamp(cabin.y + SLOPE.h / 2 - floor, 0, rise), travel = gone + 0.018 * strained
  const on = ([x, y]) => [topX + x * c - y * s, head + x * s + y * c], along = ([x, y]) => on([x - SLOPE.cartAt - travel, y])
  // The rope leaves the cart along the boards: the wheel stands as high over them as the cart is hitched.
  const neck = { r: 0.12, x: RUN - 0.12, y: head + 0.25 }
  drawMast(pen)
  drawRope(pen, neck, along(HITCH), [liftX + lean * (ROOF + HOOK), roof + HOOK], shake, travel)
  drawBracket(pen, lift.q)
  drawStop(pen, lift, stopped, roof, shake)
  drawDogs(pen, m.dogs)
  for (const [wheel, turn] of [[neck, -1], [NEAR, 1], [FAR, 1]]) pen.wheel(wheel.x, wheel.y, wheel.r, (-turn * travel) / wheel.r, { spokes: 5 })
  drawWinch(pen, m, { hitch: along(BACK), head, hold: m.hold, hauls: lift.state === 'back' })
  drawBoom(pen, lift, angle)
  drawFoot(pen, lift)
  drawCart(pen, lift, along([0, 0]), angle + shake * 0.005, travel)
  const sway = (stopped < 4 ? 0.09 * Math.exp(-1.4 * stopped) * Math.sin(5.4 * stopped) : 0) + wind(time, liftX) * 0.01
  drawCabin(pen, lift, cabin, { lean, pulled: m.cord, sway })
}
// The plate on the shoe tells its place. While the shoe is held, the hero would hide half of it, and the same number stands overhead.
export function drawFootPlate(pen, { sim: { lift, hold, tasks: { slope } } }) {
  if (hold || !pen.sees(topX - 9, topX)) return
  const size = Math.max(0.17, 12 / pen.scale())
  // A cart that comes right down to the shoe pushes the plate aside, or one would hide the number of the other.
  const left = slopeLength(lift) - SLOPE.cartAt - lift.s, aside = size * 2.2 * smooth(1.9 - left)
  drawPlate(pen, topX - lift.foot - 0.605 - aside, floor + 0.24, `${number(slope.set)} м`, { half: size * 1.45, high: size * 1.4, size })
}
