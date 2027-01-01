import { COUPLE, markOf, riseAt } from '../couple.js'
import { drawPiece, join, piece, placed, strap, timber } from './joinery.js'
import { random } from './parts.js'
import { rect } from './shapes.js'
import { PAINT } from './sign.js'
import { stone } from './tackle.js'

// The rails of the coupling: the trestle of the hill, the level way and the timber on both sides of the ravine. All places are metres from
// the front of the empty wagon and from the ground.
export const RAIL = COUPLE.rail
const { ravine: [NEAR, FAR], plank: PLANK, dip: DIP, bridge: BRIDGE, zero: ZERO } = COUPLE
const DEEP = -5.4, FOOT = -13.2, STEP = 0.46

// Sleepers and one rail over them, along the line `y(x)`.
function rails(y, x0, x1, seed) {
  const next = random(seed), solids = [], bolts = [], line = []
  for (let x = x0 + 0.16; x < x1 - 0.05; x += STEP) {
    const lean = (y(x + 0.05) - y(x - 0.05)) / 0.1, a = (next() - 0.5) * 0.022, b = (next() - 0.5) * 0.022, on = (dx, up) => [x + dx - lean * up, y(x) + lean * dx + up]
    solids.push([on(-0.085 + a, -0.05), on(0.085 + b, -0.05), on(0.08 + b, 0.06), on(-0.08 + a, 0.062)])
    bolts.push([...on(-0.03, 0.068), 0.012], [...on(0.03, 0.068), 0.012])
  }
  const many = Math.max(1, Math.round((x1 - x0) / 0.3))
  for (let i = 0; i <= many; i++) line.push(x0 + ((x1 - x0) * i) / many)
  solids.push([...line.map((x) => [x, y(x) + RAIL - 0.034]), ...line.toReversed().map((x) => [x, y(x) + RAIL])])
  return { solids, bolts }
}
const FISHPLATE = { solids: [rect(-0.16, 0.066, 0.16, 0.096)], bolts: [-0.11, -0.045, 0.045, 0.11].map((x) => [x, 0.081]) }
const LEVEL = piece(join(rails(() => 0, FOOT, NEAR, 401), ...COUPLE.joints.map((x) => placed(FISHPLATE, x))))
const LAST = piece(rails(() => -DIP, FAR, FAR + 0.55, 403))

const beside = (points, up) => points.map(([x, y]) => [x, y + up])
// The planks lie on stringers, these on bents that stand the closer the higher the hill is.
function hill(q) {
  const y = (x) => riseAt(q, x), high = y(PLANK), parts = [], xs = []
  for (let x = PLANK; x <= FOOT + 0.01; x += 0.25) xs.push(x)
  const line = xs.map((x) => [x, y(x)])
  parts.push({ solids: [[...beside(line, -0.13), ...beside(line, -0.045).reverse()]], lines: [beside(line, -0.09)] })
  const bents = [PLANK + 0.09, -17.75, -16.8, -15.95, -15.2, -14.5].filter((x) => y(x) > 0.16)
  bents.forEach((x, i) => {
    const top = y(x) - 0.12, to = bents[i + 1]
    if (to && y(to) > 0.3) parts.unshift(timber([x, 0.03], [to, y(to) - 0.16], 0.05, { seed: 411 + i, wear: 0.05, count: 1 }))
    parts.push(timber([x, -0.2], [x, top], 0.1, { seed: 421 + i, wear: 0.06, count: 2 }), { solids: [rect(x - 0.11, top - 0.02, x + 0.11, top + 0.05), stone(x - 0.08, 0.01, 0.17, 0.1, 431 + i)], bolts: [[x, top + 0.015]] })
  })
  // A stub keeps the wagon from the edge, and a cleat below is the step.
  parts.push(timber([PLANK + 0.14, high - 0.1], [PLANK + 0.14, high + 0.44], 0.1, { seed: 441, wear: 0.05, end: 0.085 }), strap(PLANK + 0.08, high + 0.26, PLANK + 0.2, high + 0.33, [[PLANK + 0.14, high + 0.295]]))
  if (high > 0.45) parts.push(timber([PLANK - 0.2, high * 0.5], [PLANK + 0.2, high * 0.5], 0.07, { seed: 443, wear: 0.05, flat: 1 }), timber([PLANK - 0.16, -0.1], [PLANK - 0.16, high * 0.5 - 0.02], 0.07, { seed: 444, count: 1 }))
  return piece(join(...parts, rails(y, PLANK + 0.24, FOOT, 405)))
}
// A stretch of the way on piles. `edge` -1 or 1 is the side on which it ends free, at the bridge.
function pier(x0, x1, sunk, edge, seed) {
  const long = x1 - x0, count = Math.max(1, Math.round(long / 1.9)), parts = [], end = edge > 0 ? x1 : x0
  const places = Array.from({ length: count }, (_, i) => end - edge * (0.14 + i * ((long + 0.3) / count)))
  places.forEach((x, i) => {
    const to = places[i + 1]
    if (to !== undefined) for (const [a, b] of [[-0.5, -2.1], [-2.3, -0.4], [-2.5, -4.1]]) parts.unshift(timber([x, a], [to, b], 0.055, { seed: seed + i * 7 - a, wear: 0.05, count: 1 }))
    parts.push(timber([x - edge * 0.1, DEEP], [x, -0.24], 0.17, { seed: seed + 11 + i, wear: 0.05, end: 0.13, count: 3, knots: 4 }), strap(x - 0.085, -0.46, x + 0.085, -0.38, [[x, -0.42]]),
      strap(x - 0.1, -2.3, x + 0.085, -2.2, [[x, -2.25]]))
  })
  parts.push(timber([x0 - 0.05, -0.145 - sunk], [x1 + 0.02, -0.145 - sunk], 0.2, { seed: seed + 31, wear: 0.03, count: 3 }), timber([end - edge * 0.16, -0.95], [end - edge * 0.68, -0.2], 0.07, { seed: seed + 33 }))
  return join(...parts, rails(() => -sunk, x0, x1, seed + 5))
}
const kept = new Map()
function once(key, make) {
  if (kept.size > 12) kept.clear()
  if (!kept.has(key)) kept.set(key, make())
  return kept.get(key)
}

// The white post from which the test ride is measured.
const START = piece(join(
  timber([0, -0.3], [0, 0.95], 0.1, { seed: 451, wear: 0.05, end: 0.09, count: 2 }), strap(-0.058, 0.84, 0.058, 0.92, [[0, 0.88]]),
  { solids: [[[-0.05, 0.94], [0.05, 0.94], [0.015, 1], [-0.015, 1]]] },
))
export function drawCoupleTrack(pen, { q, marked }) {
  drawPiece(pen, once(`hill ${q.v}`, () => hill(q)))
  drawPiece(pen, once(`near ${q.d}`, () => piece(pier(NEAR, q.d, 0, 1, 461))))
  drawPiece(pen, once(`far ${q.d}`, () => piece(pier(q.d + BRIDGE, FAR, DIP, -1, 481))))
  drawPiece(pen, LEVEL)
  drawPiece(pen, LAST)
  pen.edge([[FOOT, RAIL - 0.004], [q.d, RAIL - 0.004]], 0.01)
  pen.frame(ZERO, 0, 0, () => {
    drawPiece(pen, START)
    pen.line([[-0.049, 0.7], [0.05, 0.704]], 0.09, PAINT)
  })
  // Every metre from the empty wagon to the bridge has a dash of paint on the rail, and the edge a longer one.
  for (let x = 0; x < q.d - 0.3; x++) pen.line([[x, RAIL - 0.03], [x, RAIL + 0.002]], 0.05, PAINT)
  pen.line([[q.d - 0.03, -0.24], [q.d - 0.03, RAIL]], 0.05, PAINT)
  if (marked) {
    const x = markOf(q)
    pen.line([[x - 0.012, RAIL + 0.01], [x + 0.008, 0.05], [x - 0.004, -0.1]], 0.045, '#f1f4ee')
  }
}
