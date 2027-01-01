import { DRUM } from '../drum.js'
import { DRUM_FLOOR, UPPER } from '../world.js'
import { flowing } from './craft.js'
import { mix } from './ease.js'
import { steps } from './lines.js'
import { INK, random, rough } from './parts.js'
import { pathOf, rect } from './shapes.js'

// The shaft in which the drum hangs, and the cliff over it. Both are hewn by hand: nothing grows out of the stone, and nothing
// lies about where the gears turn.
export const LEFT = DRUM.x - DRUM.shaft, RIGHT = DRUM.x + DRUM.shaft
const TOP = DRUM.low + DRUM.bough
const chance = random(641)
const pick = (a, b) => a + chance() * (b - a)
export const bareStone = (x) => x > LEFT - 0.55 && x < RIGHT + 1.1

// The irons of the hoist are bolted to the wall at these heights; there it is dressed flat.
const FLAT = [[0.54, 0.66], [1.02, 1.14], [1.44, 1.56], [1.64, UPPER]]
// Every blow of the pick went downwards and a little into the rock, until the chip broke off: long flat faces and short deep
// ones. Over the drum the rock also split along its own joints and stands even for a while. How deep the wall is, from the foot
// up. As far up as `lean` the child can lean on it, and it stays close to the wall of the physics.
function hewn(low, high, lean) {
  const line = [[0.004, low]]
  for (let y = low + pick(0.05, 0.12); y < high - 0.05;) {
    const flat = FLAT.find(([a, b]) => y > a - 0.04 && y < b)
    if (flat) {
      line.push([0.003, y], [0.005, flat[1]])
      y = flat[1] + 0.02
      continue
    }
    const next = FLAT.find(([a]) => a > y)?.[0] ?? high, size = pick(0, 1) ** 1.6, free = y > lean ? 1.9 : 1
    if (y > lean && pick(0, 1) < 0.34) {
      const even = Math.min(pick(0.3, 0.62), next - y), deep = pick(0.003, 0.02)
      line.push([deep + 0.009, y], [deep, y + 0.035], [deep + pick(-0.003, 0.004), y + even * 0.55], [deep + 0.003, y + even - 0.02])
      y += even
      continue
    }
    const long = Math.min((0.05 + 0.2 * size) * free, next - y), deep = (0.006 + 0.016 * pick(0, 1) ** 1.3) * free
    line.push([deep, y], [deep * pick(0.3, 0.8), y + long * pick(0.25, 0.65)], [0.002 + deep * pick(0, 0.25), y + long * 0.94])
    y += Math.max(0.03, long)
  }
  return line
}
// The stone at the edge has been worn round by feet and ropes. How far a point is in the land, and how far over its level; from
// below.
const SILL = [[0.004, -0.135], [0, -0.1], [0.001, -0.05], [0.011, -0.022], [0.034, -0.007], [0.08, -0.002]]
const LIP = [
  [0.012, -0.178], [-0.006, -0.164], [-0.021, -0.146], [-0.026, -0.1], [-0.02, -0.052], [-0.003, -0.02],
  [0.028, -0.006], [0.07, -0.003], [0.19, -0.009], [0.36, -0.012], [0.55, -0.007], [0.8, 0],
]
const laid = (stone, x, side, top) => stone.map(([u, v]) => [x + side * u, top + v])
const WALLS = [
  [LEFT, [...laid(hewn(DRUM_FLOOR, UPPER + SILL[0][1], UPPER), LEFT, -1, 0), ...laid(SILL.slice(0, 2), LEFT, -1, UPPER)]],
  [RIGHT, [...laid(hewn(DRUM_FLOOR, TOP + LIP[0][1], UPPER + 1.25), RIGHT, 1, 0), ...laid(LIP.slice(0, 3), RIGHT, 1, TOP)]],
]
const at = (a, b) => Math.abs(a - b) < 1e-6
// The wall between the floor and one of the banks, from its foot up.
export const hewnWall = (x) => WALLS.find(([place]) => at(place, x))?.[1]

// The unevenness goes with the shaft wherever it stands.
const own = (x) => x - DRUM.x + 159.95
const floorAt = (x) => DRUM_FLOOR + rough(own(x) * 4.1, 6) * 0.006
// The upper edge of a piece of land; `wild` is how it would be if nobody had worked on it.
export function dressed({ x0, x1 }, wild) {
  if (at(x0, LEFT)) return steps(LEFT, RIGHT, 26).map((x) => [x, floorAt(x)])
  if (at(x1, LEFT)) return [...wild.filter(([x]) => x < LEFT - 0.5), ...laid(SILL.slice(2).toReversed(), LEFT, -1, UPPER)]
  if (at(x0, RIGHT)) return [...laid(LIP.slice(3), RIGHT, 1, TOP), ...wild.filter(([x]) => x > RIGHT + 0.9)]
  return wild
}

// A gutter goes through under the floor; a small iron grating lies over it. Its ends, from the axis of the drum.
const GUTTER = { from: -0.4, to: -0.24 }
const [FROM, TO] = [DRUM.x + GUTTER.from, DRUM.x + GUTTER.to]
const DEPTHS = [[FROM, 0.012], [FROM + 0.008, 0.05], [FROM + 0.03, 0.062], [TO - 0.026, 0.06], [TO - 0.005, 0.044], [TO, 0.012]]
const SLOT = pathOf([DEPTHS.map(([x, deep]) => [x, DRUM_FLOOR - deep])])
// Flat chips on the floor are too low to touch the chain that runs over them.
const chip = (x, half, high) => {
  const y = floorAt(x)
  return [[x - half, y - 0.01], [x - half * 0.8, y + high * 0.7], [x - half * 0.1, y + high], [x + half * 0.7, y + high * 0.55], [x + half, y - 0.01]]
}
const SOLIDS = pathOf([
  ...steps(FROM + 0.02, TO - 0.02, 5).map((x) => rect(x - 0.005, DRUM_FLOOR - 0.034, x + 0.005, DRUM_FLOOR)),
  ...[[-0.74, 0.034, 0.02], [-0.665, 0.018, 0.013], [0.69, 0.028, 0.018], [0.36, 0.02, 0.012]].map(([x, half, high]) => chip(DRUM.x + x, half, high)),
], true)

// Marks of the chisel near the edge: a few blows side by side, each of its own length. The joints round the worn stones.
function blows(x, y, side, count) {
  const lean = pick(1, 1.25)
  return Array.from({ length: count }, (_, i) => {
    const px = x + side * (0.03 + i * pick(0.034, 0.046)), py = y + pick(-0.035, 0.035), long = pick(0.03, 0.085)
    return [[px, py], [px + side * long * 0.26, py - long * 0.5], [px + side * long * Math.cos(lean), py - long * Math.sin(lean)]]
  })
}
const joint = (x0, x1, y, high) => [...steps(x0, x1, 8).map((x) => [x, y + rough(own(x) * 3, 2) * 0.008]), [x1 + (x1 - x0) * 0.015, mix(y, high, 0.5)], [x1, high - 0.02]]
const MARKS = flowing([
  joint(LEFT, LEFT - 0.52, UPPER + SILL[0][1] + 0.004, UPPER), joint(RIGHT, RIGHT + 0.86, TOP + LIP[0][1] + 0.006, TOP),
  ...[[1.3, 3], [0.82, 4], [0.2, 3]].flatMap(([y, count]) => blows(LEFT, y, -1, count)),
  ...[[0.36, 3], [0.9, 4], [1.62, 2], [2.4, 4], [3.1, 3], [3.72, 4], [4.4, 3]].flatMap(([y, count]) => blows(RIGHT, y, 1, count)),
])
export function drawShaftEdges(pen) {
  if (!pen.sees(LEFT, RIGHT)) return
  const { g } = pen
  g.fillStyle = 'rgb(58,65,63)'
  g.fill(SLOT)
  g.fillStyle = INK
  g.fill(SOLIDS)
  pen.tracePath(MARKS, 0.011, 0.75)
}
