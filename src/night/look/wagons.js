import { GATE1, TERRACE } from '../world.js'
import { WAGONS } from '../wagons.js'
import { drawClamp, drawHaulLine, haulOf, RAIL, STRANDS, strung } from './haul.js'
import { drawPiece, drawSpring, join, nut, piece, placed, plankEnds, strap, timber } from './joinery.js'
import { mirror, rect, ring } from './shapes.js'
import { random } from './parts.js'
import { part, stamp } from './tackle.js'

// The track starts at a ledge of the ground, crosses a pit and ends at the bank before the gate.
// Its rails begin behind the sheave of the haul rope.
const LEDGE = 42, PIT = 51, BANK = GATE1.x - 0.2, RAILS = LEDGE + 0.33

// One rail on sleepers all the way; over the pit a stringer carries them on two bents that stand in the water.
const BENTS = [54.2, 57.6], BRACED = { from: -0.58, to: -2.8 }, GIRT = -1.69
const CORBEL = join(
  {
    solids: [[[-0.5, 1.31], [0.5, 1.31], [0.36, 1.225], [-0.36, 1.225]], rect(-0.1, 1.11, 0.1, 1.235)],
    lines: [ring(0, 1.17, 0.025, 10), ring(0, 1.17, 0.05, 12)],
    bolts: [[-0.3, 1.265], [0.3, 1.265], [0, BRACED.from, 0.02]],
  },
  nut(-0.22, 1.225, -1), nut(0.22, 1.225, -1), strap(-0.088, 0.9, 0.088, 0.94), strap(-0.092, -0.5, 0.092, -0.46),
)
const bent = (x, i) => placed(join(
  timber([0, 1.18], [0, -4], 0.14, { seed: 21 + i, wear: 0.08, end: 0.19, count: 3, knots: 5 }), CORBEL,
), x)
const sleepers = () => {
  const next = random(17), solids = [], bolts = []
  for (let x = LEDGE + 0.4; x < BANK - 0.1; x += 0.5) {
    const [a, b, c, d] = Array.from({ length: 4 }, () => (next() - 0.5) * 0.016)
    solids.push([[x - 0.065 + a, 1.425], [x + 0.065 + b, 1.425 + c * 0.5], [x + 0.065 + d, 1.507], [x - 0.065 + c, 1.507]])
    bolts.push([x - 0.02, 1.49], [x + 0.02, 1.49])
  }
  return { solids, bolts }
}
// Two braces, never quite alike, bolted together where they meet.
function cross([a, b], i) {
  const next = random(50 + i), off = () => (next() - 0.5) * 0.14, w = 0.05 + next() * 0.015
  return join(
    timber([a, BRACED.from + off()], [b, BRACED.to + off()], w, { seed: 30 + i, wear: 0.12, count: 1 }),
    timber([a, BRACED.to + off()], [b, BRACED.from + off()], 0.055, { seed: 37 + i, wear: 0.12, count: 1, knots: 2 }),
  )
}
const FISHPLATE = { solids: [rect(-0.17, 1.51, 0.17, 1.542)], bolts: [-0.12, -0.05, 0.05, 0.12].map((x) => [x, 1.526]) }
const TRACK = piece(join(
  ...[[PIT - 0.5, BENTS[0]], BENTS, [BENTS[1], BANK + 0.5]].map(cross),
  ...BENTS.map(bent),
  timber([PIT - 0.5, GIRT], [BANK + 0.5, GIRT], 0.075, { seed: 6, wear: 0.09, count: 1, knots: 4 }),
  { bolts: BENTS.map((x) => [x, GIRT, 0.02]) },
  timber([PIT - 0.25, 1.366], [BANK + 0.2, 1.366], 0.128, { seed: 4, wear: 0.05, flat: 1 }),
  sleepers(),
  { solids: [rect(RAILS, 1.505, BANK + 0.1, RAIL)] },
  ...WAGONS.joints.map((x) => placed(FISHPLATE, x)),
))

// The terrace with the boxes. The other wagon rolls under it, between its slender posts.
const FLOOR = TERRACE.top, POSTS = [42.86, 44.9, 46.95], BELL = { x: 42.4, y: 2.745 }
// A pier of field stones, laid without mortar.
function pier(from, to, y0, y1, seed) {
  const next = random(seed), solids = []
  for (let y = y0; y < y1;) {
    const h = y1 - y < 0.15 ? y1 - y : 0.075 + next() * 0.055
    for (let x = from - next() * 0.05; x < to - 0.05;) {
      const w = Math.min(to + next() * 0.05 - x, 0.13 + next() * 0.2), b = x + w - 0.005, top = y + h - 0.004
      const [c, d, e, f, k, l] = Array.from({ length: 6 }, () => 0.006 + next() * 0.024)
      const right = [[b - d, y], [b, y + e], [b - f * 0.3, top - k], [b - f, top]]
      const left = [[x + l, top], [x + c * 0.2, top - d], [x, y + k], [x + c, y]]
      solids.push([...right, ...left])
      x += w
    }
    y += h
  }
  return { solids }
}
const HANGER = {
  solids: [[[-0.1, 2.82], [0.1, 2.82], [0.095, 2.79], [0.04, 2.725], [-0.04, 2.725], [-0.095, 2.79]]],
  bolts: [[0, BELL.y, 0.03], [-0.066, 2.795], [0.066, 2.795]],
}
// An iron angle over the last plank, where boxes and feet go over the edge.
const ANGLE = {
  solids: [[
    [-0.1, FLOOR - 0.012], [-0.1, FLOOR + 0.006], [0.006, FLOOR + 0.006], [0.012, FLOOR - 0.01],
    [0.012, FLOOR - 0.135], [-0.002, FLOOR - 0.135], [-0.002, FLOOR - 0.012],
  ]],
  bolts: [[-0.06, FLOOR - 0.003]],
}
const brace = (x, side) => timber([x, 2.3], [x + side * 0.46, 2.84], 0.05, { seed: x + side, count: 1 })
const DECK = piece(join(
  brace(POSTS[0], 1), brace(POSTS[1], -1), brace(POSTS[1], 1), brace(POSTS[2], -1),
  ...POSTS.map((x, i) => timber([x, 1.3], [x, 2.76], 0.085, { seed: 40 + i, wear: 0.07, end: 0.075, knots: 1 })),
  ...POSTS.map((x) => ({ solids: [rect(x - 0.09, 2.735, x + 0.09, 2.815)], bolts: [[x, 2.77]] })),
  pier(40.3, 40.72, 2.36, 2.81, 3), pier(41.48, 41.94, 2.36, 2.81, 5),
  placed(HANGER, BELL.x), ...[43.5, 44.3, 45.5, 46.35].map((x) => nut(x, 2.8, -1)),
  timber([TERRACE.x0 + 0.03, 2.852], [TERRACE.x1, 2.852], 0.104, { seed: 14, wear: 0.05, flat: 1 }),
  plankEnds(TERRACE.x0, TERRACE.x1, FLOOR, 0.05, 44, 8), placed(ANGLE, TERRACE.x1),
))

const bellSide = [
  [0.028, -0.05], [0.052, -0.055], [0.078, -0.065], [0.094, -0.083], [0.1, -0.11], [0.103, -0.15], [0.109, -0.195],
  [0.119, -0.24], [0.134, -0.28], [0.155, -0.313], [0.176, -0.333], [0.18, -0.345], [0.17, -0.352], [0.13, -0.349],
]
const CAST = piece({
  solids: [
    [...bellSide, ...mirror(bellSide)],
    [[-0.045, -0.035], [0.045, -0.035], [0.038, 0.035], [-0.038, 0.035]], rect(-0.024, -0.06, 0.024, -0.03),
  ],
  lines: [
    [[-0.1, -0.1], [0.1, -0.1]], [[-0.101, -0.116], [0.101, -0.116]],
    [[-0.135, -0.285], [0.135, -0.285]], [[-0.148, -0.303], [0.148, -0.303]],
    [[-0.084, -0.13], [-0.09, -0.2], [-0.11, -0.262]],
  ],
})
const TONGUE = piece({ solids: [[[-0.008, -0.2], [0.008, -0.2], [0.011, -0.36], [-0.011, -0.36]], ring(0, -0.366, 0.028)] })

// The striker: the wagon pushes its tail aside, and the hammer on the other end of the lever swings to the bell.
const STRIKER = { x: 42.11, y: 2.2 }, STRUCK = 0.36, SPRUNG = 0.26
const TAIL = piece({
  solids: [[[-0.017, 0.02], [0.017, 0.02], [0.012, -0.48], [-0.012, -0.48]], ring(0, -0.5, 0.032), ring(0, 0, 0.034)],
  bolts: [[0, 0, 0.026], [0, -0.25, 0.012]],
})
const HAMMER = piece({
  solids: [
    [[-0.015, 0], [0.015, 0], [0.01, 0.2], [-0.01, 0.2]],
    [[-0.036, 0.178], [0.03, 0.172], [0.036, 0.18], [0.036, 0.246], [0.03, 0.254], [-0.036, 0.248]],
  ],
  lines: [[[-0.02, 0.178], [-0.02, 0.248]]],
})
const STOP = piece(join(
  timber([LEDGE + 0.05, 1.3], [LEDGE + 0.05, 1.9], 0.1, { seed: 2, wear: 0.05 }), strap(LEDGE - 0.05, 1.8, LEDGE + 0.106, 1.84),
  { solids: [[[LEDGE - 0.05, 2.15], [STRIKER.x + 0.02, 2.185], [STRIKER.x + 0.02, 2.215], [LEDGE - 0.05, 2.25]]] },
))
const tailAngle = (wagonAt) => Math.atan(Math.max(0.027, Math.min(0.178, wagonAt - 0.063 - STRIKER.x)) / 0.41)
function drawBell(pen, since, tail) {
  const swing = 0.18 * Math.exp(-since * 0.75) * Math.sin(since * 6.6), late = Math.max(0, since - 0.1)
  const tongue = Math.max(swing - 0.33, Math.min(swing + 0.33, 0.26 * Math.exp(-late * 0.6) * Math.sin(late * 6.2)))
  const sprung = SPRUNG * (1 - (since < 3 ? Math.exp(-since * 5) * Math.cos(since * 26) : 0))
  pen.frame(BELL.x, BELL.y, tongue, () => drawPiece(pen, TONGUE))
  pen.frame(BELL.x, BELL.y, swing, () => drawPiece(pen, CAST))
  drawPiece(pen, STOP)
  pen.frame(STRIKER.x, STRIKER.y, tail - tailAngle(0) - STRUCK + sprung, () => drawPiece(pen, HAMMER))
  pen.frame(STRIKER.x, STRIKER.y, tail, () => drawPiece(pen, TAIL))
}

// The signal wire: the tail of the striker pulls it, and it runs over small pulleys along the track up to the gate.
// No pulley stands where the wagons touch: that place has to stay clear.
const WIRE = RAIL + 0.215, PULLEY = 0.032, CORNER = 60.62, UPRIGHT = CORNER + PULLEY
const PULLEYS = [43.4, 45.3, POSTS[2], 51.4, 53.4, 55.4, 57.4, 59.4]
const eye = (tail) => [STRIKER.x + Math.sin(tail) * 0.25, STRIKER.y - Math.cos(tail) * 0.25]
const SLACK = eye(tailAngle(99))[0]
const stake = (x, half, foot, hub) => ({ solids: [rect(x - half, foot, x + half, hub), ring(x, hub, PULLEY)], bolts: [[x, hub]] })
const STAKES = piece(join(
  ...PULLEYS.map((x) => stake(x, 0.008, x < PIT ? 1.3 : 1.48, WIRE - PULLEY)), stake(CORNER, 0.012, 1.48, WIRE + PULLEY),
), false)
const TIGHTENER = part(({ shape, hole }) => {
  shape(rect(-0.09, -0.02, 0.09, 0.02))
  hole(rect(-0.07, -0.01, 0.07, 0.01))
})
function drawWire(pen, since, tail) {
  const from = eye(tail), pulled = SLACK - from[0]
  const knots = [from, ...PULLEYS.map((x) => [x, WIRE]), [CORNER, WIRE], [UPRIGHT, WIRE + PULLEY]]
  const shake = (x, i) => {
    const late = since - (x - LEDGE) / 90
    return late > 0 && late < 3 ? 0.04 * Math.exp(-late * 1.7) * Math.sin(late * 34 + i) : 0
  }
  pen.line([...strung(knots, () => 0.018 - pulled * 0.15, shake), [UPRIGHT, GATE1.bottom + 6.42]], 0.011)
  // The open tighteners in the wire show how far it has been pulled.
  pen.frame(58.4 - pulled, WIRE - 0.012, 0, () => stamp(pen, TIGHTENER))
  pen.frame(UPRIGHT, 2.9 - pulled, Math.PI / 2, () => stamp(pen, TIGHTENER))
  drawPiece(pen, STAKES)
}

// In front of the gate a spring throws the wagon back.
const SPRING = { long: 0.24, y: WAGONS.top - 0.11 }
function drawGateSpring(pen, wagonTo) {
  const x = Math.min(BANK - 0.012, Math.max(BANK - SPRING.long, wagonTo)), { y } = SPRING
  pen.rect(BANK - 0.02, y - 0.11, 0.05, 0.2)
  if (BANK - x > 0.05) {
    pen.rect(x, y - 0.012, BANK - x, 0.024)
    drawSpring(pen, x + 0.02, BANK - 0.02, y, 0.05, 4, 0.02)
  }
  pen.rect(x, y - 0.065, 0.02, 0.13)
}

const records = new WeakMap()
// Seconds since the bell was struck; the simulation itself counts only while the gate is open.
function sinceStroke(sim, time) {
  if (!sim.wagons.rung) records.delete(sim)
  else if (!records.has(sim)) records.set(sim, time)
  return time - (records.get(sim) ?? -99)
}
// The track of the two wagons, the terrace with the boxes and the bell.
export function drawTrack(pen, { sim, poses, time, late }) {
  if (!pen.sees(TERRACE.x0, BANK)) return
  const since = sinceStroke(sim, time), tail = tailAngle(poses.get(sim.otherBody).x - WAGONS.half)
  drawHaulLine(pen, haulOf(sim, time, late), poses.get(sim.ownBody).x, poses.get(sim.otherBody).x, time)
  drawPiece(pen, TRACK)
  drawWire(pen, since, tail)
  drawBell(pen, since, tail)
  drawPiece(pen, DECK)
  drawGateSpring(pen, poses.get(sim.ownBody).x + WAGONS.half + 0.05)
}

// A wagon in its own frame: x from the middle, y from the surface of the floor.
const R = 0.12, AXLE = RAIL + R - WAGONS.top, BASE = 0.55
const HEADSTOCK = {
  solids: [
    [[0.842, -0.2], [0.9, -0.2], [0.9, -0.028], [0.842, -0.028]],
    [[0.89, -0.13], [0.93, -0.13], [0.932, -0.162], [0.95, -0.15], [0.95, -0.07], [0.932, -0.058], [0.93, -0.09], [0.89, -0.09]],
  ],
  bolts: [[0.87, -0.06], [0.87, -0.165]],
}
const PEDESTAL = {
  solids: [[[-0.1, -0.15], [-0.052, -0.2], [-0.04, AXLE - 0.03], [0.04, AXLE - 0.03], [0.052, -0.2], [0.1, -0.15]]],
  bolts: [[0, AXLE, 0.03], [-0.06, -0.162], [0.06, -0.162]],
}
const wagon = (seed) => join(
  timber([-0.86, -0.1], [0.86, -0.1], 0.118, { seed, wear: 0.03, flat: 1 }),
  plankEnds(-WAGONS.half, WAGONS.half, 0, 0.042, 12, seed),
  HEADSTOCK, placed(HEADSTOCK, 0, -1),
  ...[-0.3, 0.3].map((x) => strap(x - 0.02, -0.164, x + 0.02, -0.036, [[x, -0.1]])),
  placed(PEDESTAL, -BASE), placed(PEDESTAL, BASE),
)
const OWN = piece(wagon(31))
// The bar the hero pushes against stands at the right end of the other wagon.
const OTHER = piece(join(wagon(37), {
  solids: [
    [[0.815, -0.05], [0.845, -0.05], [0.845, 0.46], [0.872, 0.57], [0.842, 0.58], [0.815, 0.47]], ring(0.855, 0.585, 0.036),
    [[0.48, 0], [0.515, 0], [0.83, 0.34], [0.82, 0.375]], rect(0.44, -0.01, 0.55, 0.014),
  ],
  bolts: [[0.83, 0.02], [0.83, 0.34], [0.855, 0.585, 0.024]],
}))
const frameOf = (points) => [...points, points[0]]
const PLATE = piece({ solids: [rect(-0.105, -0.152, 0.105, -0.045)], lines: [frameOf(rect(-0.097, -0.145, 0.097, -0.057))] }, false)
// `home` is the direction in which the rope takes the wagon back, `shut` tells how far its clamp has closed on the strand.
function drawWagon(pen, shape, { x }, travelled, mass, { home, strand, shut }) {
  if (!pen.sees(x - 1.2, x + 1.2)) return
  pen.frame(x, WAGONS.top, 0, () => {
    drawClamp(pen, home, strand - WAGONS.top, shut)
    for (const end of [-1, 1]) {
      pen.line(ring(end * BASE, AXLE, R + 0.004, 24), 0.024)
      pen.wheel(end * BASE, AXLE, R, -travelled / R, { spokes: 6, rim: 0.2 })
    }
    drawPiece(pen, shape)
    drawPiece(pen, PLATE)
    pen.engrave(mass, 0, -0.104, 0.075)
    pen.edge([[-WAGONS.half, -0.005], [WAGONS.half, -0.005]], 0.01)
  })
}
export function drawWagons(pen, { sim, poses, time, late }) {
  const own = poses.get(sim.ownBody), other = poses.get(sim.otherBody), { shut } = haulOf(sim, time, late)
  drawWagon(pen, OTHER, other, other.x - WAGONS.otherX, WAGONS.mass.other, { home: 1, strand: STRANDS.other, shut: shut.other })
  drawWagon(pen, OWN, own, own.x - WAGONS.ownX, WAGONS.mass.own, { home: -1, strand: STRANDS.own, shut: shut.own })
}
