import { TAU } from '../units.js'
import { SLOPE, liftSeat } from '../slope.js'
import { mix, smooth } from './ease.js'
import { drawMotor, hanger } from './haul.js'
import { grain, hewn, part, stamp, stone, tangent } from './tackle.js'
import { arc, polar, rect } from './shapes.js'

const { topX, floor: FLOOR, height: HEIGHT, liftX, half: HALF, rise: RISE } = SLOPE
const HEAD = FLOOR + HEIGHT
const BEAM = FLOOR + RISE + 3.5
// The rope runs up between the two timbers of the mast.
const RUN = topX + 0.01
const NECK = { x: RUN - 0.12, y: HEAD + 0.25, r: 0.12 }
const NEAR = { x: RUN + 0.16, y: BEAM - 0.3, r: 0.16 }
const FAR = { x: liftX - 0.16, y: BEAM - 0.3, r: 0.16 }
// The shoes of the lift slide on a rod beside the mast and on a post at the edge of the upper bank.
const GUIDE = 98, POLE = 99.885
const STOP = { y: FLOOR + RISE + 2.09, w: 0.09, reach: 0.38, springs: [liftX - 0.52, liftX + 0.52], ends: [topX + 0.115, POLE] }
const ROOF = 1.79
const HOOK = 0.38
// How far the light frame of the lift leans after a blow, per metre of its height; the floor stays under the rider.
const LEAN = 0.008
const within = (v) => Math.max(0, Math.min(1, v))

const TIMBERS = [hewn([topX - 0.105, 1.5], [topX - 0.105, BEAM + 0.02], 0.08, 0.072, 2), hewn([topX + 0.115, 1.5], [topX + 0.115, BEAM + 0.02], 0.072, 0.068, 8)]
const MAST = part(({ shape, rod, line }) => {
  TIMBERS.forEach(shape)
  line(...grain([topX - 0.105, 1.95], [topX - 0.105, BEAM], 0.07, 3), ...grain([topX + 0.115, 1.95], [topX + 0.115, BEAM], 0.06, 9))
  rod([[topX + 0.12, BEAM - 0.95], [topX + 0.75, BEAM + 0.02]], 0.06)
  shape(stone(topX - 0.24, FLOOR + 0.02, 0.24, 0.16, 3))
})
// The irons that hold the timbers together: one carries the pin on which the slope hangs, one the beam of the windlass.
const JIB = HEAD + 1.35
const IRONS = part(({ shape, rod, line, rivets }) => {
  for (const y of [2.12, 3.5, HEAD, JIB, 7.6]) {
    shape(rect(topX - 0.155, y - 0.045, topX + 0.16, y + 0.045))
    line([[topX - 0.15, y - 0.045], [topX + 0.155, y - 0.045]], [[topX - 0.15, y + 0.045], [topX + 0.155, y + 0.045]])
    rivets([[topX - 0.105, y], [topX + 0.115, y]], 0.012)
    if (y < STOP.y) shape(rect(topX + 0.15, y - 0.014, GUIDE + 0.009, y + 0.014))
  }
  rod([[GUIDE, FLOOR], [GUIDE, STOP.y]], 0.018)
})
const BAR = hewn([topX - 0.62, BEAM + 0.085], [POLE + 0.36, BEAM + 0.085], 0.17, 0.155, 5)
const GALLOWS = part(({ shape, rod, line, rivets }) => {
  shape(BAR)
  // The gap between the post and the worn wall behind it is packed with earth.
  shape(rect(POLE, FLOOR - 0.12, POLE + 0.08, FLOOR + RISE - 0.05))
  line(...grain([topX - 0.6, BEAM + 0.085], [POLE + 0.3, BEAM + 0.085], 0.15, 4))
  shape(hewn([POLE, 1.7], [POLE, BEAM + 0.02], 0.084, 0.07, 6))
  rod([[POLE, BEAM - 0.6], [POLE - 0.4, BEAM + 0.02]], 0.045)
  for (const x of [topX, POLE]) {
    shape(rect(x - 0.05, BEAM - 0.05, x + 0.05, BEAM + 0.19))
    rivets([[x, BEAM + 0.04], [x, BEAM + 0.13]], 0.012)
  }
  for (const { x, y } of [NEAR, FAR]) {
    shape([[x - 0.03, y - 0.03], [x + 0.03, y - 0.03], [x + 0.045, BEAM + 0.01], [x - 0.045, BEAM + 0.01]])
    rivets([[x, y]], 0.014)
  }
  // Pads on which the lift comes to rest.
  for (const x of [98.3, 99.6]) shape(rect(x - 0.1, 1.7, x + 0.1, FLOOR - SLOPE.h))
})

const UPPER = 3.62, LOWER = 3.6
// The upper half of the slope hangs on the pin and ends at -UPPER; the running surface is y = 0.
const BOOM = part(({ shape, disc, rod, line, ring, rivets }) => {
  shape([[-UPPER, 0], [-UPPER, -0.1], [-UPPER + 0.4, -0.155], [-1.8, -0.162], [-0.42, -0.15], [-0.2, -0.1], [-0.2, 0]])
  line([[-UPPER + 0.1, -0.026], [-0.2, -0.026]], ...grain([-UPPER + 0.2, -0.09], [-0.5, -0.09], 0.12, 7))
  rod([[-0.62, -0.07], [-0.14, -0.05], [0, 0]], 0.056)
  disc(0, 0, 0.07)
  ring(0, 0, 0.03)
  ring(0, 0, 0.056)
  rivets([[-0.55, -0.07], [-0.4, -0.063], [-0.25, -0.056]])
  shape(rect(-UPPER + 0.03, -0.185, -UPPER + 0.1, 0))
  line([[-UPPER + 0.03, -0.18], [-UPPER + 0.03, -0.01]], [[-UPPER + 0.1, -0.18], [-UPPER + 0.1, -0.01]])
  rivets([[-UPPER + 0.065, -0.155], [-UPPER + 0.065, -0.05]])
})
// The lower half slides in the upper one and is drawn from its foot upwards.
const SLIDE = part(({ shape, line, rivets }) => {
  shape([[0.06, -0.02], [0.12, -0.085], [LOWER, -0.09], [LOWER, 0], [0.06, 0]])
  line([[0.1, -0.024], [LOWER, -0.024]], ...grain([0.3, -0.055], [LOWER, -0.055], 0.06, 11))
  shape(rect(LOWER - 0.08, -0.182, LOWER - 0.03, 0))
  rivets([[LOWER - 0.055, -0.17]], 0.007)
})
const WHEEL = 0.1
// The rope of the windlass holds the cart by the upper edge of its front.
const HITCH = [0.365, 0.43]
const CARGO = [stone(-0.22, 0.52, 0.27, 0.23, 1), stone(0.02, 0.51, 0.25, 0.21, 2), stone(0.21, 0.46, 0.18, 0.16, 3), stone(-0.1, 0.66, 0.24, 0.18, 4), stone(-0.32, 0.47, 0.16, 0.16, 6)]
const HULL = [[-0.32, 0.17], [0.27, 0.17], [0.34, 0.45], [0.31, 0.46], [-0.4, 0.5], [-0.42, 0.49]]
const CART = part(({ shape, rod, disc, bore, line, rivets }) => {
  CARGO.forEach(shape)
  line([[-0.26, 0.6], [-0.2, 0.53], [-0.22, 0.47]], [[-0.13, 0.72], [-0.08, 0.66]], [[0.03, 0.58], [0.08, 0.53]])
  shape(HULL)
  shape([[-0.38, 0.12], [0.36, 0.12], [0.36, 0.175], [-0.38, 0.175]])
  line([[-0.36, 0.42], [0.31, 0.39]], [[-0.34, 0.28], [0.28, 0.27]], [[-0.34, 0.175], [0.33, 0.175]])
  for (const [x, lean] of [[-0.2, -0.045], [0.14, 0.035]]) {
    line([[x - 0.02, 0.19], [x - 0.02 + lean, 0.47]], [[x + 0.02, 0.19], [x + 0.02 + lean, 0.47]])
    rivets([[x + lean * 0.2, 0.22], [x + lean * 0.85, 0.42]])
  }
  rod([[0.34, 0.145], [0.39, 0.145]], 0.03)
  disc(0.42, 0.14, 0.034)
  bore(0.42, 0.14, 0.015)
  rod([[0.29, 0.4], HITCH], 0.03)
  disc(...HITCH, 0.028)
  bore(...HITCH, 0.012)
})

// The windlass winds the loaded cart up again; the empty lift is far too light for it and only keeps its own rope tight.
const WINCH = { x: topX - 0.39, y: JIB - 0.352, r: 0.15, rim: 0.185, tooth: 0.032, teeth: 14 }
// A roller on the mast leads the rope down along the slope: straight from the drum it would lift the cart off its rails.
const LEAD = { x: topX - 0.235, y: HEAD + 0.6, r: 0.05 }
// The rope passes both on the right and leaves the one and meets the other at the angle `at`; `long` is the way between them.
const LED = (() => {
  const dx = WINCH.x - LEAD.x, dy = WINCH.y - LEAD.y, d = Math.hypot(dx, dy), wider = WINCH.r - LEAD.r
  return { at: Math.atan2(dy, dx) - Math.acos(-wider / d), long: Math.sqrt(d ** 2 - wider ** 2) }
})()
// The pawl touches the rim at the angle `at` and stands square to the spoke there, so that `at` is also how far it leans.
// Out of the teeth it hangs on a cord that comes through an eye in the beam.
const PAWL = { x: WINCH.x + 0.045, y: WINCH.y + 0.285, at: 0.766, long: 0.174, clear: 0.42, eye: [WINCH.x + 0.2, JIB - 0.052] }
// While the cart runs down the motor is drawn up from the rim, so that the drum turns freely.
const DRIVE = { at: 2.23, up: 0.02 }
const ARM = part(({ shape, rod, disc, line, rivets }) => {
  const end = WINCH.x - 0.27, from = [topX - 0.12, JIB], to = [end, JIB]
  shape(hewn(from, to, 0.086, 0.08, 14))
  line(...grain(from, to, 0.06, 15))
  rod([[end + 0.05, JIB + 0.03], [topX - 0.1, JIB + 0.42]], 0.02)
  shape(rect(end + 0.02, JIB - 0.05, end + 0.08, JIB + 0.052))
  for (const x of [-0.206, -0.076]) rod([[WINCH.x + x, JIB], [WINCH.x + x, WINCH.y + 0.29]], 0.014)
  shape([[PAWL.x - 0.026, JIB], [PAWL.x + 0.032, JIB], [PAWL.x + 0.014, PAWL.y - 0.014], [PAWL.x - 0.014, PAWL.y - 0.014]])
  rivets([[end + 0.05, JIB], [topX - 0.22, JIB]])
  disc(...PAWL.eye, 0.014)
  // The arm of the roller is bolted to the mast.
  rod([[topX - 0.11, LEAD.y], [LEAD.x, LEAD.y]], 0.026)
  shape(rect(topX - 0.15, LEAD.y - 0.05, topX - 0.06, LEAD.y + 0.05))
  rivets([[topX - 0.105, LEAD.y + 0.03], [topX - 0.105, LEAD.y - 0.03]], 0.008)
})
const HANGER = hanger(WINCH.x, WINCH.y, JIB)
const RATCHET = part(({ shape, rod, disc, bore, ring }) => {
  const { r, rim, tooth, teeth } = WINCH
  shape(Array.from({ length: teeth }, (_, i) => (i / teeth) * TAU).flatMap((a) => [polar(rim, a), polar(rim + tooth, a)]))
  bore(0, 0, r - 0.014)
  for (let i = 0; i < 4; i++) rod([[0, 0], polar(r, (i / 4) * TAU)], 0.026)
  disc(0, 0, 0.042)
  ring(0, 0, 0.026)
  ring(0, 0, rim - 0.012)
})
const CATCH = part(({ shape, disc, ring }) => {
  const tip = -PAWL.long
  const claw = [[0.012, tip - 0.014], [-0.045, tip - 0.004], [-0.045, tip + 0.01], [-0.012, tip + 0.02]]
  shape([[-0.013, 0], [0.013, 0], [0.018, tip * 0.8], ...claw])
  disc(0, 0, 0.022)
  ring(0, 0, 0.009)
})
// `hold` 0..1 tells how far the windlass has taken hold: at 1 the pawl lies in the teeth, the motor presses on the rim
// and the rope is taut. `jerk` is how far the rope swings when it is caught.
function drawWinch(pen, moment, hitch, hold, jerk) {
  const { x, y, r, rim, tooth, teeth } = WINCH, { free, contact } = tangent(hitch, LEAD, -1), [dx, dy] = polar(LEAD.r, contact)
  // The rope that has left the drum tells how far the drum has turned.
  const out = free + LEAD.r * (LED.at - contact) + LED.long
  const angle = -out / r, pitch = TAU / teeth, hop = 1 - ((((PAWL.at - angle) % pitch) + pitch) % pitch) / pitch
  if (moment.state === 'back') moment.driven += angle - moment.angle
  moment.angle = angle
  stamp(pen, ARM)
  drawMotor(pen, { x, y, rim: rim + (1 - hold) * DRIVE.up }, DRIVE.at, moment.driven * rim)
  const slack = (1 - hold) * (0.03 + free * 0.02)
  pen.rope([
    ...string(hitch, [LEAD.x + dx, LEAD.y + dy], jerk - slack), ...arc(LEAD.x, LEAD.y, LEAD.r, contact, LED.at, 5),
    ...arc(x, y, r, LED.at, LED.at + TAU * 0.8, 18),
  ], 0.026)
  pen.wheel(LEAD.x, LEAD.y, LEAD.r - 0.012, -out / LEAD.r, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.frame(x, y, angle, () => stamp(pen, RATCHET))
  stamp(pen, HANGER)
  const lean = PAWL.at + mix(PAWL.clear, (hop * tooth) / PAWL.long, hold), tip = PAWL.long - 0.02
  pen.line([[PAWL.x + Math.sin(lean) * tip, PAWL.y - Math.cos(lean) * tip], PAWL.eye], 0.01)
  pen.frame(PAWL.x, PAWL.y, lean, () => stamp(pen, CATCH))
}

// Thin laths, light as a basket: crossed cords keep the frame square.
const CABIN = part(({ shape, rod, disc, bore, line, rivets }) => {
  const { h } = SLOPE, x = HALF - 0.018, ring = ROOF + HOOK - 0.11
  for (let i = 0; i < 8; i++) shape(rect(-HALF + i * 0.2204, h / 2 - 0.03, -HALF + i * 0.2204 + 0.212, h / 2))
  shape(rect(-HALF, -h / 2, HALF, -h / 2 + 0.026))
  for (const at of [-0.84, -0.42, 0, 0.42, 0.84]) shape(rect(at - 0.03, -h / 2, at + 0.03, h / 2 - 0.02))
  for (const side of [-1, 1]) {
    shape(rect(side * x - 0.017, 0, side * x + 0.017, ROOF - 0.01))
    rod([[side * 0.82, ROOF], [0, ring - 0.03]], 0.014)
    rod([[-side * (x - 0.01), h / 2 + 0.01], [side * (x - 0.01), ROOF - 0.05]], 0.011)
    for (const y of [0.16, 1.62]) shape(rect(Math.min(side * x, side * (HALF + 0.07)), y - 0.02, Math.max(side * x, side * (HALF + 0.07)), y + 0.02))
  }
  shape(rect(-HALF - 0.02, ROOF - 0.036, HALF + 0.02, ROOF))
  disc(0, 0.92, 0.022)
  disc(0, ring, 0.036)
  bore(0, ring, 0.02)
  // The hook at the end of the rope.
  rod([[0, ring + 0.11], [0, ring + 0.07], ...arc(-0.006, ring + 0.024, 0.042, 1.3, -2.9, 12)], 0.015)
  disc(0, ring + 0.11, 0.024)
  line([[-HALF, ROOF - 0.018], [HALF, ROOF - 0.018]])
  rivets([-0.84, -0.42, 0, 0.42, 0.84].map((at) => [at, 0]), 0.007)
})

// The simulation does not tell how long the lift has been in its state, nor how far the motor has driven the drum.
const moments = new WeakMap()
function momentOf({ sim, time }) {
  const { state } = sim.lift, moment = moments.get(sim) ?? { driven: 0, angle: 0 }
  if (moment.state !== state) Object.assign(moment, { before: moment.state, state, from: time })
  moments.set(sim, moment)
  return moment
}
function holdOf({ state, before }, since) {
  if (state === 'back') return smooth(since / 0.2)
  return before === 'back' ? 1 - smooth(since / 0.35) : 0
}
// The seconds for which the simulation keeps `lift.weak` when the cart cannot lift the load.
const STRAIN = 2.5
const strain = ({ weak }) => within((STRAIN - weak) * 8) * within(weak * 3)
// How much the rope trembles, about -1..1: under a load it cannot lift, or after a blow against the stop.
function tremble({ lift }, stopped) {
  if (lift.weak) return Math.sin(lift.weak * 75) * strain(lift)
  return stopped < 2 ? Math.min(1.5, lift.hit / SLOPE.softHit) * Math.exp(-3.5 * stopped) * Math.sin(34 * stopped) : 0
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
// The rope from the cart to the lift. What the cart takes from it on the slope, the lift gives back on the other side.
function drawRope(pen, eye, hook, shake) {
  const { contact } = tangent(eye, NECK, -1), up = [RUN, NEAR.y], top = NEAR.y + NEAR.r
  pen.rope([
    eye, ...arc(NECK.x, NECK.y, NECK.r, contact, 0, 6),
    ...string([RUN, NECK.y], up, shake * 0.022), ...arc(NEAR.x, NEAR.y, NEAR.r, Math.PI, Math.PI / 2, 6),
    ...string([NEAR.x, top], [FAR.x, top], shake * 0.008), ...arc(FAR.x, FAR.y, FAR.r, Math.PI / 2, 0, 6),
    ...string([liftX, FAR.y], hook, shake * 0.026),
  ], 0.03)
}

// The bar of the stop in two halves, each drawn from the bolt that holds it; whole, they meet along the tear.
const TEAR = [[0.04, 0.5], [-0.05, 0.24], [0.03, 0.08], [-0.03, -0.14], [0.05, -0.3], [-0.01, -0.5]]
const HALVES = STOP.ends.map((end, i) => part(({ shape, line, rivets }) => {
  const outer = i ? 0.045 : -0.045, h = STOP.w / 2, middle = liftX - 0.1 - end
  shape([[outer, h], ...TEAR.map(([dx, k]) => [middle + dx - i * 0.01, k * STOP.w]), [outer, -h]])
  line(...grain([Math.min(outer, middle), 0], [Math.max(outer, middle), 0], 0.08, 5 + i))
  rivets([[0, 0]], 0.014)
}))
const CHIPS = [[-1.1, 1.6, 9], [-0.4, 2.3, -14], [0.5, 1.9, 11], [1.2, 1.2, -8], [0.1, 0.6, 16]]
// The springs give way under the lift; a blow they cannot bear breaks the bar above them.
function drawStops(pen, { hit }, stopped, roof, shake) {
  const broken = stopped < Infinity && hit > SLOPE.softHit, natural = STOP.y - STOP.w / 2 - STOP.reach
  const bent = broken ? 0.22 * (1 - Math.exp(-11 * stopped) * Math.cos(17 * stopped)) : shake * 0.01
  const top = -STOP.w / 2, low = top - STOP.reach + (broken ? 0 : Math.max(0, roof - natural)), nut = low + STOP.reach + STOP.w + 0.03
  STOP.ends.forEach((end, i) => pen.frame(end, STOP.y, i ? -bent : bent, () => {
    const x = STOP.springs[i] - end
    stamp(pen, HALVES[i])
    pen.coil(x, top, x, low + 0.03, 0.06, 6, 0.018)
    pen.rect(x - 0.1, low, 0.2, 0.03)
    // The spindle of the spring comes out above the bar as far as the spring is pressed.
    pen.line([[x, low], [x, nut + 0.02]], 0.02)
    pen.rect(x - 0.035, nut, 0.07, 0.03)
  }))
  if (!broken) return
  for (const [vx, vy, spin] of CHIPS) {
    const x = liftX - 0.1 + vx * stopped, y = STOP.y + 0.1 + vy * stopped - 4.9 * stopped ** 2, c = Math.cos(spin * stopped) * 0.045, s = Math.sin(spin * stopped) * 0.045
    pen.line([[x - c, y - s], [x + c, y + s]], 0.014)
  }
}
// A bolt under the lug of the mast holds the empty lift down; the rider draws it by a cord with a grip.
const CRANK = { x: -0.8, y: 0.335, arm: 0.09, shoot: 0.055 }, GRIP = 1.14
// The place where a hand holds that grip.
export const liftGrip = ({ lift }) => ({ x: liftX + SLOPE.cord, y: liftSeat(lift).y + GRIP - drawn(lift) * CRANK.shoot })
function drawn({ state, s, weak }) {
  if (state === 'ready') return weak ? strain({ weak }) : 0
  return within(s * 100) * within(1.6 - s * 5)
}
function drawBolt(pen, pull, sway) {
  const { x, y, arm, shoot } = CRANK, out = pull * shoot, c = Math.sqrt(arm ** 2 - out ** 2), top = ROOF - 0.05
  pen.line([[x + out, y - c], [x, y], [x + c, y + out]], 0.016)
  pen.line([[x + out, y - arm], [x + out - 0.18, y - arm]], 0.022)
  const long = top - GRIP + out, hung = [SLOPE.cord + Math.sin(sway) * long, top - Math.cos(sway) * long]
  pen.line([[x + c, y + out], [x + arm, top], [SLOPE.cord, top], hung], 0.009)
  pen.line([[hung[0] - 0.05, hung[1] - 0.05 * sway], [hung[0] + 0.05, hung[1] + 0.05 * sway]], 0.026)
}

// The cart on the slope that can be made steeper, and the lift it pulls up.
export function drawSlope(pen, stage) {
  if (!pen.sees(topX - 8, liftX + 4)) return
  const { sim, poses } = stage, { lift } = sim, cabin = poses.get(sim.liftBody)
  const foot = poses.get(sim.things.find((t) => t.id === 'foot').body), reach = Math.max(SLOPE.near, Math.min(SLOPE.far, topX - foot.x))
  const slope = Math.atan2(HEIGHT, reach), c = Math.cos(slope), s = Math.sin(slope)
  const moment = momentOf(stage), since = stage.time - moment.from, stopped = lift.state === 'stopped' ? since : Infinity
  const shake = tremble(sim, stopped), roof = cabin.y + ROOF, lean = lift.weak ? 0 : shake * LEAN
  // A cart that strains in vain stretches the rope a little.
  const travel = cabin.y + SLOPE.h / 2 - FLOOR + 0.016 * (lift.weak && strain(lift))
  const on = (x, y) => [topX + x * c - y * s, HEAD + x * s + y * c], cart = -SLOPE.cartAt - travel
  stamp(pen, GALLOWS)
  pen.edge([[topX - 0.6, BEAM + 0.17], [POLE + 0.35, BEAM + 0.165]], 0.012)
  stamp(pen, MAST)
  TIMBERS.forEach((points) => pen.rim(points, 0.012))
  drawRope(pen, on(cart + 0.42, 0.14), [liftX + lean * (ROOF + HOOK), roof + HOOK], shake)
  stamp(pen, IRONS)
  drawStops(pen, lift, stopped, roof, shake)
  for (const [wheel, turn] of [[NECK, -1], [NEAR, 1], [FAR, 1]]) pen.wheel(wheel.x, wheel.y, wheel.r, (turn * travel) / wheel.r, { spokes: 5 })
  const jerk = lift.state === 'back' ? 0.025 * Math.exp(-3.5 * since) * Math.sin(38 * since) : 0
  drawWinch(pen, moment, on(cart + HITCH[0], HITCH[1]), holdOf(moment, since), jerk)
  pen.frame(topX - reach, FLOOR, slope, () => stamp(pen, SLIDE))
  pen.frame(topX, HEAD, slope, () => {
    stamp(pen, BOOM)
    pen.edge([[-Math.hypot(HEIGHT, reach) + 0.35, -0.004], [-0.1, -0.004]], 0.014)
  })
  pen.frame(...on(cart, 0), slope + shake * 0.006, () => {
    for (const x of [-0.2, 0.2]) pen.wheel(x, WHEEL, WHEEL + 0.022, travel / WHEEL, { spokes: 4, rim: 0.3 })
    stamp(pen, CART)
    for (const points of [...CARGO, HULL]) pen.rim(points, 0.012)
  })
  pen.frame(cabin.x, cabin.y, 0, () => {
    pen.g.transform(1, 0, lean, 1, 0, 0)
    stamp(pen, CABIN)
    drawBolt(pen, drawn(lift), stopped < 4 ? 0.16 * Math.exp(-1.4 * stopped) * Math.sin(5.4 * stopped) : 0)
  })
}
