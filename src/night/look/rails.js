import { CART, cartSeat } from '../cart.js'
import { number } from '../lessons.js'
import { EYE, drawGangway, drawHook, drawPost, drawRack } from './cartpost.js'
import { smooth } from './ease.js'
import { wind } from './parts.js'
import { drawSign } from './sign.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'
import { drawPiece, drawSpring, join, piece, placed, plankEnds, strap, timber } from './joinery.js'
import { mirror, rect, ring } from './shapes.js'

// The overhead line of chapter 3: a rail on chairs on a slender timber, hung from posts by iron stays. An endless rope
// pulls the trolley; it comes back inside the beam and turns round a sheave at either end.
const FROM = CART.x - 1.6, TO = CART.x + CART.wall + 1.1
const RUN = CART.railY + 0.14, R = 0.13, AXLE = RUN + R, BEAM = { low: 4.25, mid: 4.31, high: 4.37 }, COLLAR = 5.85
const POSTS = [0, 1, 2, 3].map((i) => FROM + 0.35 + i * 5.95)
// The first post stands at the very beginning and holds the beam on one side only; the last one reaches to the end.
const STAYS = POSTS.flatMap((x, i) => [...(i ? [[x, x - 1.75]] : []), [x, i === 3 ? TO - 0.42 : x + 1.75]])

// A post comes down from above, passes behind the beam and ends below it.
const pole = (x, i) => placed(join(
  timber([0, BEAM.low - 0.1], [0, 26], 0.1, { seed: 3 + i, wear: 0.06, end: 0.08, knots: 16 }),
  { solids: [[[-0.05, BEAM.low - 0.09], [0.05, BEAM.low - 0.09], [0.028, BEAM.low - 0.14], [-0.028, BEAM.low - 0.14]]] },
  strap(-0.065, COLLAR - 0.05, 0.065, COLLAR + 0.05, [[0, COLLAR]]),
), x)
const GUSSET = [
  [0, BEAM.high - 0.02], [0.17, BEAM.high - 0.02], [0.15, BEAM.high + 0.03], [0.075, RUN + 0.04], [0.06, RUN + 0.17], [0, RUN + 0.17],
]
const BRACKET = join(
  { solids: [GUSSET, mirror(GUSSET)], bolts: [[0, RUN + 0.1], [0, RUN + 0.02]] },
  strap(-0.115, BEAM.low - 0.006, 0.115, BEAM.high + 0.004, [[-0.08, BEAM.mid], [0.08, BEAM.mid], [0, BEAM.mid]]),
)
const LUG = { solids: [[[-0.07, BEAM.high], [0.07, BEAM.high], [0.03, RUN + 0.06], [-0.03, RUN + 0.06]]] }
const CHAIR = {
  solids: [[[-0.06, BEAM.high - 0.01], [0.06, BEAM.high - 0.01], [0.035, RUN - 0.02], [-0.035, RUN - 0.02]]],
  bolts: [[-0.03, BEAM.high - 0.03], [0.03, BEAM.high - 0.03]],
}
const FISHPLATE = {
  solids: [rect(-0.18, BEAM.high - 0.01, 0.18, RUN - 0.01)],
  bolts: [-0.14, -0.05, 0.05, 0.14].map((x) => [x, RUN - 0.045]),
}
const SCARF = join(
  { lines: [[[-0.17, BEAM.high], [-0.12, 4.33], [0.12, 4.29], [0.17, BEAM.low]]] },
  strap(-0.24, BEAM.low - 0.008, -0.19, BEAM.high + 0.006), strap(0.19, BEAM.low - 0.008, 0.24, BEAM.high + 0.006),
)
// The iron shoe at the end of the beam holds the axle of the sheave.
const SHOE = {
  solids: [[
    [-0.24, BEAM.low - 0.008], [0.02, BEAM.low - 0.008], [0.05, BEAM.low + 0.05], [0.035, RUN + 0.02],
    [0, RUN + 0.036], [-0.035, RUN + 0.02], [-0.1, BEAM.high + 0.008], [-0.24, BEAM.high + 0.008],
  ]],
  bolts: [[-0.19, BEAM.mid], [-0.1, BEAM.mid]],
}
const along = (part, ...metres) => metres.map((m) => placed(part, CART.x + m))
const LINE = piece(join(
  ...POSTS.map(pole),
  timber([FROM, BEAM.mid], [TO, BEAM.mid], BEAM.high - BEAM.low, { seed: 5, wear: 0.05 }),
  { solids: [rect(FROM, RUN - 0.032, TO, RUN)] },
  ...along(CHAIR, ...Array.from({ length: 21 }, (_, m) => m - 1)),
  ...along(FISHPLATE, ...CART.joints), ...along(SCARF, 5.5, 11.5, 17.2),
  ...POSTS.map((x) => placed(BRACKET, x)), ...STAYS.map(([, x]) => placed(LUG, x)),
  placed(SHOE, FROM, -1), placed(SHOE, TO),
), false)

const between = ([ax, ay], [bx, by], t) => [ax + (bx - ax) * t, ay + (by - ay) * t]
// An iron rod between two eyes. The turnbuckle at `t` is what makes it tight; one sees through it.
function drawRod(pen, a, b, width, t, size) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, half = size / d
  const at = (k, side = 0) => {
    const [x, y] = between(a, b, k)
    return [x - uy * side, y + ux * side]
  }
  pen.line([a, at(t - half)], width)
  pen.line([at(t + half), b], width)
  for (const side of [-1, 1]) pen.line([at(t - half, side * size * 0.24), at(t + half, side * size * 0.24)], size * 0.17)
  for (const end of [-1, 1]) pen.line([at(t + end * half - 0.018 / d), at(t + end * half + 0.018 / d)], size * 0.62)
  if (width > 0.025) pen.trace([[at(0.02), at(t - half)], [at(t + half), at(0.98)]], 0.008)
}

function drawLine(pen, travel) {
  for (const [x, to] of STAYS)
    if (pen.sees(Math.min(x, to), Math.max(x, to))) drawRod(pen, [x + Math.sign(to - x) * 0.05, COLLAR], [to, RUN + 0.03], 0.02, 0.72, 0.07)
  drawPiece(pen, LINE)
  pen.edge([[FROM, RUN - 0.006], [TO, RUN - 0.006]], 0.012)
  for (const x of [FROM, TO]) pen.wheel(x, RUN, R, -travel / R, { spokes: 5 })
  pen.line([[FROM, AXLE], [TO, AXLE]], 0.018)
  for (let x = CART.x + travel - 18; x < TO - 0.2; x += 3) if (x > FROM + 0.2) pen.line([[x - 0.07, AXLE], [x + 0.07, AXLE]], 0.032)
}

// The trolley, in its own place along the rail.
const HUB = 4.735, KING = 4.045, JAW = 0.045
const bow = (lift) => Array.from({ length: 13 }, (_, i) => -0.45 + i * 0.075).map((x) => [x, AXLE + 0.055 * (1 - (x / 0.45) ** 2) + lift])
const AXLE_BOX = {
  solids: [[
    [-0.04, AXLE - 0.045], [0.04, AXLE - 0.045], [0.04, AXLE + 0.03], [0.022, AXLE + 0.052], [-0.022, AXLE + 0.052], [-0.04, AXLE + 0.03],
  ]],
  bolts: [[0, AXLE, 0.03]],
}
const STIRRUP = [
  [-0.206, AXLE + 0.04], [-0.206, 4.12], [-0.19, 4.07], [-0.12, 4.045], [0.12, 4.045], [0.19, 4.07], [0.206, 4.12], [0.206, AXLE + 0.04],
  [0.174, AXLE + 0.04], [0.174, 4.12], [0.162, 4.1], [0.11, 4.082], [-0.11, 4.082], [-0.162, 4.1], [-0.174, 4.12], [-0.174, AXLE + 0.04],
]
const TROLLEY = piece(join(
  { solids: [[...bow(-0.022), ...bow(0.026).reverse()]] },
  placed(AXLE_BOX, -0.45), placed(AXLE_BOX, 0.45),
  { solids: [[[-0.075, AXLE + 0.06], [0.075, AXLE + 0.06], [0.03, HUB + 0.03], [-0.03, HUB + 0.03]], STIRRUP, ring(0, KING, 0.036)] },
  // The clamp that holds the trolley to the rope.
  { solids: [rect(-0.09, AXLE - 0.024, 0.09, AXLE + 0.024)], bolts: [[-0.06, AXLE], [0.06, AXLE]] },
), false)
// A brake pad: a wooden block in an iron holder that slides between the two straps.
const pad = (up) => piece({
  solids: [[[-0.15, 0], [0.15, 0], [0.13, up * 0.045], [-0.13, up * 0.045]], rect(-0.19, up * 0.028, 0.19, up * 0.05)],
  bolts: [[-0.09, up * 0.018], [0.09, up * 0.018]],
}, false)
const UPPER = pad(1), LOWER = pad(-1)
const yokeHalf = [
  [0, -0.125], [0.2, -0.115], [0.4, -0.088], [0.49, -0.08], [0.505, -0.055],
  [0.49, -0.03], [0.4, -0.024], [0.1, 0.002], [0.045, 0.03], [0, 0.034],
]
const YOKE = piece({
  solids: [[...yokeHalf, ...mirror(yokeHalf)]],
  lines: [[[-0.4, -0.056], [-0.1, -0.035], [0.1, -0.035], [0.4, -0.056]]],
  bolts: [[-0.45, -0.055, 0.03], [0.45, -0.055, 0.03]],
}, false)
const WEIGHT = piece({
  solids: [
    [[-0.75, -0.011], [0.02, -0.024], [0.2, -0.014], [0.216, 0], [0.2, 0.014], [0.02, 0.024], [-0.75, 0.011]],
    ring(-0.66, 0, 0.088, 20),
  ],
  lines: [ring(-0.66, 0, 0.062, 18), [[-0.66, 0.015], [-0.66, 0.08]]],
  bolts: [[0, 0, 0.024]],
}, false)
const leverAngle = (raise) => 0.05 - raise * 0.61

function drawTrolley(pen, x, travel, raise, tilt) {
  for (const side of [-1, 1]) {
    pen.wheel(x + side * 0.45, AXLE, R, -travel / R, { spokes: 6, rim: 0.2 })
    pen.line(ring(x + side * 0.45, AXLE, R + 0.004, 24), 0.026)
  }
  const gap = JAW * raise
  pen.frame(x, 0, 0, () => {
    drawPiece(pen, TROLLEY)
    pen.rect(-0.014, RUN + gap, 0.028, HUB - RUN - gap)
  })
  pen.frame(x, RUN + gap, 0, () => drawPiece(pen, UPPER))
  pen.frame(x, BEAM.low - gap, 0, () => drawPiece(pen, LOWER))
  pen.frame(x, KING, tilt, () => drawPiece(pen, YOKE))
  pen.frame(x, HUB, leverAngle(raise), () => drawPiece(pen, WEIGHT))
}

// The gondola, in the frame of its floor; heights are those of the world.
const LOW = CART.top - CART.h
const END = join(
  // A low sill at either end, so that nothing rolls off; the rider steps over it.
  { solids: [[[0.8, 0.88], [0.872, 0.88], [0.87, 0.962], [0.856, 0.974], [0.812, 0.972], [0.8, 0.958]]], lines: [[[0.812, 0.93], [0.862, 0.932]]] },
  // The iron band that holds it runs from under the floor over its top.
  {
    solids: [[
      [0.862, LOW + 0.01], [0.892, LOW + 0.01], [0.894, 0.972], [0.882, 0.99], [0.81, 0.988],
      [0.794, 0.976], [0.794, 0.95], [0.804, 0.95], [0.812, 0.972], [0.862, 0.97],
    ]],
    bolts: [[0.878, 0.93]],
  },
)
const LOOP = { solids: [ring(0, 0.945, 0.034), rect(-0.012, 0.88, 0.012, 0.93)], lines: [ring(0, 0.945, 0.02, 10)] }
const DECK = piece(join(
  timber([-0.875, 0.819], [0.875, 0.819], 0.078, { seed: 9, wear: 0.03, flat: 1 }),
  plankEnds(-CART.half, CART.half, CART.top, 0.046, 12, 11),
  ...[-0.62, 0.17, 0.62].map((x) => strap(x - 0.02, LOW, x + 0.02, 0.862, [[x, 0.82]])),
  END, placed(END, 0, -1), placed(LOOP, -0.8), placed(LOOP, 0.8),
))
// The place where a hand holds the cord of the gondola.
const CORD = 0.74
const pulledAt = ({ state, time }) => (state === 'run' ? TUG * smooth(time / 0.14) : state === 'stopped' ? TUG : 0)
export function cartGrip({ cart }) {
  return { x: cartSeat(cart).x + CART.cord, y: tasselGrip(EYE.bar, CORD, pulledAt(cart)) }
}
const TRIP = { y: 0.808, long: 0.145, r: 0.026, latched: 1.46 }
const ARM = piece({
  solids: [[[-0.018, 0.02], [0.018, 0.02], [0.012, -0.12], [-0.012, -0.12]], ring(0, -TRIP.long, TRIP.r, 14)],
  bolts: [[0, -TRIP.long, 0.014], [0, 0, 0.018]],
})

function drawDeck(pen, x, { trip }) {
  pen.frame(x, 0, 0, () => {
    drawPiece(pen, DECK)
    pen.g.lineCap = 'round'
    pen.line([[-0.88, 0.822], [-0.945, 0.82], [-0.985, 0.838], [-0.988, 0.88]], 0.024)
    pen.g.lineCap = 'butt'
    pen.edge([[-CART.half, CART.top - 0.005], [CART.half, CART.top - 0.005]], 0.01)
  })
  pen.frame(x, TRIP.y, -trip, () => drawPiece(pen, ARM))
}
// The rods carry the floor. The wire beside the right one lets the weight of the brake down when the arm is tripped.
function drawHangers(pen, x, trolley, { raise }, tilt) {
  const c = Math.cos(tilt), s = Math.sin(tilt), a = leverAngle(raise)
  const pin = (side) => [trolley + side * 0.45 * c + 0.055 * s, KING + side * 0.45 * s - 0.055 * c]
  const eyeOf = (side) => [x + side * 0.8, 0.965]
  for (const side of [-1, 1]) drawRod(pen, pin(side), eyeOf(side), 0.03, 0.36, 0.11)
  // A bar between them carries the eye for the hook, and the cord.
  const level = (side) => between(pin(side), eyeOf(side), (KING - EYE.bar) / (KING - 0.965))
  pen.line([level(-1), level(1)], 0.03)
  pen.line(ring(x, EYE.y, EYE.r, 16), 0.024)
  pen.shape([[x - 0.045, EYE.bar - 0.022], [x + 0.045, EYE.bar - 0.022], [x + 0.02, EYE.bar + 0.045], [x - 0.02, EYE.bar + 0.045]])
  pen.bolts([level(-1), level(1), [x, EYE.bar]], 0.012)
  const rod = (t) => between(pin(1), eyeOf(1), t)
  const beside = (t) => {
    const [px, py] = rod(t)
    return [px - 0.05, py - 0.006]
  }
  pen.line([[trolley + Math.cos(a) * 0.2, HUB + Math.sin(a) * 0.2], beside(0.05), beside(0.97), [x + 0.745, 0.88]], 0.012)
  for (const t of [0.05, 0.6, 0.93]) {
    pen.line([rod(t), beside(t)], 0.016)
    pen.disc(...beside(t), 0.016)
  }
  const [bx, by] = beside(0.52 - (1 - raise) * 0.04)
  pen.line([[bx, by - 0.05], [bx - 0.012, by + 0.05]], 0.042)
}

// What the moving parts remember between two pictures; a new world starts with a new record.
const records = new WeakMap()
const STEP = 1 / 120
const STILL = { v: 0, lead: 0, pull: 0, raise: 0, fall: 0, free: 0, trip: 0, swing: 0, press: 0, spring: 0, knock: 9, hook: 0, drop: 0, plank: 0, sink: 0 }
// The hand needs this long to reach the cord.
const GRASP = 0.12
function recall(sim, time, shoe) {
  const { cart } = sim, rel = shoe - cartSeat(cart).x
  if (!records.has(sim)) records.set(sim, { ...STILL, hook: cart.hooked ? 1 : 0, plank: cart.hooked ? 1 : 0, time, rel })
  const m = records.get(sim), left = Math.max(0, Math.min(0.1, time - m.time)), jump = cart.v - m.v
  // The rail stops with the rope, the wall stops only the floor: then the trolley runs on.
  if (Math.abs(jump) > 1) m.pull += cart.hit ? Math.min(1.5, -jump * 0.3) : jump * 0.3
  if (rel < 0.07 && m.rel >= 0.07 && cart.v > 0) m.knock = 0
  for (let t = left; t > 1e-6; t -= STEP) settle(m, cart, m.rel + ((rel - m.rel) * (left - t)) / left, Math.min(t, STEP))
  return Object.assign(m, { time, v: cart.v, rel })
}
function settle(m, cart, rel, dt) {
  // In the experiment the arm is folded up: the gondola passes the shoe, and a tether draws it back.
  const latched = cart.braked, closed = cart.state === 'ready' || latched
  const pushed = cart.state !== 'run' ? 0 : latched ? -cart.q.b * Math.min(1, cart.v) : cart.q.a
  m.pull += (25 * (pushed * 0.09 - m.lead) - 4 * m.pull) * dt
  m.lead += m.pull * dt
  // The weight falls freely and jumps once on the shut pads; it is raised by hand, evenly.
  m.free = closed ? 0 : m.free + dt
  m.fall = closed ? m.fall - 45 * dt : m.free > GRASP ? 5 : 0
  m.raise = Math.min(1, m.raise + m.fall * dt)
  if (m.raise < 0) Object.assign(m, { raise: 0, fall: m.fall < -2 ? -m.fall * 0.3 : 0 })
  m.swing += (90 * ((latched ? TRIP.latched : 0) - m.trip) - 6 * m.swing) * dt
  m.trip += m.swing * dt
  const side = cart.state === 'trial' || cart.state === 'home' ? 0 : Math.sign(m.rel - rel)
  for (let i = 0; i < 40 && side && blocked(m.trip, rel); i++) Object.assign(m, { trip: m.trip + 0.04 * side, swing: 0 })
  const needed = Math.max(0, cart.post + cart.s - CART.wall + BUFFER.long)
  m.spring += (-1500 * m.press - 9 * m.spring) * dt
  m.press += m.spring * dt
  if (m.press < needed) Object.assign(m, { press: needed, spring: cart.v })
  m.knock += dt
  // The hook falls on its chain and jumps once in the eye.
  m.drop = cart.hooked ? m.drop + 30 * dt : 0
  m.hook = Math.max(0, m.hook + m.drop * dt)
  if (cart.hooked && m.hook > 1) Object.assign(m, { hook: 1, drop: m.drop > 2 ? -m.drop * 0.25 : 0 })
  // The board on the ledge tips over and jumps once on the floor of the gondola.
  m.sink = cart.hooked ? m.sink + (2 + 22 * m.plank) * dt : 0
  m.plank = Math.max(0, m.plank + m.sink * dt)
  if (cart.hooked && m.plank > 1) Object.assign(m, { plank: 1, sink: m.sink > 1.5 ? -m.sink * 0.2 : 0 })
}

// The brake shoe carries a springy rod with a knob; the knob knocks the arm under the floor.
const KNOB = { y: 0.462, r: 0.05 }
function blocked(trip, rel) {
  const x = -Math.sin(trip) * TRIP.long - rel, y = TRIP.y - Math.cos(trip) * TRIP.long - 0.25 - KNOB.y
  return Math.hypot(x, y) < KNOB.r + TRIP.r
}
const FOOT = piece({
  solids: [rect(-0.08, 0.2, 0.08, 0.272), [[-0.045, 0.265], [0.045, 0.265], [0.022, 0.31], [-0.022, 0.31]]],
  bolts: [[-0.06, 0.261], [0.06, 0.261]],
})
function drawRodOfShoe(pen, { x, y, angle }, knock) {
  const bend = 0.035 * Math.exp(-knock * 4) * Math.cos(knock * 34) * (knock < 3 ? 1 : 0)
  pen.frame(x, y, angle, () => {
    drawPiece(pen, FOOT)
    pen.line([[0, 0.28], [bend * 0.35, 0.36], [bend, KNOB.y]], 0.026)
    pen.disc(bend, KNOB.y, KNOB.r)
    pen.rimRound(bend, KNOB.y, KNOB.r, 0.014)
  })
}

const WALL = CART.x + CART.wall + CART.half, BUFFER = { y: 0.84, r: 0.085, long: 0.3 }
const SOCKET = piece({
  solids: [rect(WALL - 0.022, 0.6, WALL + 0.05, 1.08), rect(WALL - 0.05, 0.785, WALL, 0.895)],
  bolts: [[WALL - 0.011, 0.65], [WALL - 0.011, 1.03]],
})
const FACE = [[0.045, -0.12], [0.045, 0.12], [0.02, 0.135], [0.006, 0.07], [0, 0], [0.006, -0.07], [0.02, -0.135]]
function drawBuffer(pen, press) {
  const x = WALL - BUFFER.long + press, { y, r } = BUFFER, face = FACE.map(([dx, dy]) => [x + dx, y + dy])
  drawPiece(pen, SOCKET)
  if (press > BUFFER.long - 0.05) return
  pen.rect(x, y - 0.016, WALL - x, 0.032)
  drawSpring(pen, x + 0.045, WALL - 0.02, y, r, 5, 0.026)
  pen.shape(face)
  pen.rim(face, 0.014)
}
export function drawGondola(pen, { sim, poses, time }) {
  if (!pen.sees(FROM - 1, TO + 1)) return
  const { x } = poses.get(sim.cartBody) ?? cartSeat(sim.cart), shoe = poses.get(sim.things.find((t) => t.id === 'shoe').body)
  const m = recall(sim, time, shoe.x), trolley = x + m.lead, tilt = 0.28 * m.lead
  drawRack(pen, sim)
  drawLine(pen, trolley - CART.x)
  drawPost(pen, sim, x, time)
  drawHook(pen, m.hook)
  drawBuffer(pen, m.press)
  drawGangway(pen, m.plank)
  drawRodOfShoe(pen, shoe, m.knock)
  if (!pen.sees(x - 1.5, x + 1.5)) return
  drawTrolley(pen, trolley, trolley - CART.x, m.raise, tilt)
  drawHangers(pen, x, trolley, m, tilt)
  drawDeck(pen, x, m)
  const { cart } = sim, sway = wind(time, x) * 0.012 - m.lead * 0.5
  drawTassel(pen, x + CART.cord, EYE.bar, CORD, pulledAt(cart), sway)
  pen.frame(trolley, KING, tilt, () => {
    for (const side of [-0.3, 0.3]) pen.chain([[side, -0.09], [side, -0.24]], 0, 0.05)
    drawSign(pen, 0, -0.22, ['разгон', `${number(cart.q.a)} м/с²`], { seed: 5, size: 0.22 })
  })
}
