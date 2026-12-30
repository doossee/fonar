import { TAU } from '../units.js'
import { STAR } from '../star.js'
import { UPPER } from '../world.js'
import { flowing } from './craft.js'
import { canvas } from './forest.js'
import { steps } from './lines.js'
import { tube } from './outline.js'
import { INK, random, rough, wind } from './parts.js'
import { JOINTS, WALLS, drawRim, starPull, wallAt } from './pitwall.js'
import { pathOf } from './shapes.js'

// What grows at the edges of the pit of the star, what hangs from its walls and what floats before them. All of it leans to the star.
const chance = random(2209)
const pick = (a, b) => a + chance() * (b - a)
const [LEFT, RIGHT] = WALLS

// A line that comes out of the wall at (x, y) at an angle from the plumb and then hangs as the earth and the star pull it: `soft` is
// how soon it gives way, `wild` how much it winds. Its places are counted from its beginning, each with the angle there.
function hanging(x, y, angle, long, soft, wild) {
  const seed = pick(0, 50), count = Math.ceil(long / 0.022), step = long / count, line = [[0, 0, angle]]
  for (let i = 1; i <= count; i++) {
    const [px, py] = line.at(-1), s = i * step, down = Math.atan(starPull(x + px, y + py))
    const a = down + (angle - down) * Math.exp(-s / soft) + rough((s / long) * 2.6, seed) * wild * Math.min(1, s / 0.1)
    line.push([px + Math.sin(a) * step, py - Math.cos(a) * step, a])
  }
  return line
}
// Another one that leaves such a line at one of its places.
const branch = (x, y, [px, py, a], turn, long, soft) => hanging(x + px, y + py, a + turn, long, soft, 0.4).map(([u, v, b]) => [px + u, py + v, b])
const thinning = (line, r, knots) => tube(line.map(([x, y], i) => {
  const t = i / (line.length - 1)
  return [x, y, r * (1 - t) ** 0.75 * (1 + knots * rough(t * 7, r * 900)) + 0.0011]
}))
const hung = (x, y, long, line, parts, fine) => ({ x, y, long, path: pathOf(parts, true), hairs: flowing(fine), tip: line.at(-1), phase: pick(0, TAU), pull: 0 })
// A single thread of moss; a long one has a second tip.
function moss(wall, y, long) {
  const x = wallAt(wall, y) + wall.into * 0.03, out = -wall.into, r = 0.0045
  const line = hanging(x, y, out * pick(0.7, 1.4), long, 0.045, 0.36), parts = [thinning(line, r, 0.4)]
  if (long > 0.35) parts.push(thinning(branch(x, y, line[Math.floor(line.length * pick(0.3, 0.5))], out * 0.5, long * pick(0.2, 0.32), 0.05), r * 0.6, 0))
  return hung(x, y, long, line, parts, [])
}
// A root is stiff at first. It sends off a few thinner ones, and each of these lets go a fine hair.
function root(wall, y, angle, long, r) {
  const x = wallAt(wall, y) + wall.into * 0.04, line = hanging(x, y, -wall.into * angle, long, long * 0.34, 0.42), parts = [thinning(line, r, 0.22)], fine = []
  for (const [i, at] of steps(0.24, 0.8, 3).entries()) {
    const side = i % 2 ? 1 : -1, twig = branch(x, y, line[Math.floor(line.length * at)], side * pick(0.5, 0.95), long * pick(0.2, 0.36) * (1.2 - at * 0.5), 0.1)
    parts.push(thinning(twig, r * (0.62 - at * 0.3), 0.2))
    fine.push(branch(x, y, twig[Math.floor(twig.length * 0.5)], -side * pick(0.4, 0.8), long * 0.12, 0.06))
  }
  return hung(x, y, long, line, parts, fine)
}
// By the line of the wall. There are nine on each, as many as on every other wall: dew falls from every third root of the whole way.
export const HANGING = new Map([
  [LEFT.line, [
    root(LEFT, 1.7, 1.25, 0.86, 0.016), root(LEFT, 1.62, 1.05, 0.5, 0.009), root(LEFT, 0.98, 1.4, 0.62, 0.012),
    moss(LEFT, 1.8, 0.34), moss(LEFT, 1.77, 0.16), moss(LEFT, 1.45, 0.42), moss(LEFT, 0.72, 0.52), moss(LEFT, 0.3, 0.2), moss(LEFT, -0.12, 0.3),
  ]],
  [RIGHT.line, [
    root(RIGHT, 1.74, 1.1, 0.58, 0.011), root(RIGHT, 1.42, 1.35, 0.98, 0.017), root(RIGHT, 0.6, 1.5, 0.44, 0.008),
    moss(RIGHT, 1.81, 0.22), moss(RIGHT, 1.35, 0.3), moss(RIGHT, 1.27, 0.6), moss(RIGHT, 0.44, 0.2), moss(RIGHT, -0.5, 0.38), moss(RIGHT, -0.55, 0.18),
  ]],
])

// The grass at the edge leans over it, the more the nearer it is to the star. The land moves it with its own. The mast stands free.
export const TUFTS = WALLS.flatMap(({ x, into }) => Array.from({ length: 38 }, () => {
  const at = x + into * pick(0, 1) ** 1.7 * 0.62, h = pick(0.06, 0.19) + pick(0, 1) ** 4 * 0.24
  return { x: at, top: UPPER, h, bend: (starPull(at, UPPER) * 2 + pick(-0.18, 0.34) * -into) * h, w: 0.004 + h * 0.021 }
})).filter(({ x }) => WALLS.every((wall) => Math.abs(Math.abs(x - wall.x) - 0.4) > 0.13))

// A broken stone has long faces and short ones.
function shard(r, flat) {
  const parts = Array.from({ length: 7 }, () => pick(0.35, 1.65)), whole = parts.reduce((sum, part) => sum + part), turn = pick(0, TAU)
  let way = 0
  return parts.map((part) => {
    const a = turn + ((way += part) / whole) * TAU, d = r * pick(0.86, 1.08)
    return [Math.cos(a) * d, Math.sin(a) * d * flat]
  })
}
const moved = (points, x, y) => points.map(([px, py]) => [x + px, y + py])
// Rubble lies in the hollows, and where a molten wave ends drops of rock froze while the star pulled them.
const rubble = ({ into, beds }) => beds.filter(({ deep }) => deep > 0.1).flatMap(({ x, y, deep, dip }) =>
  [[0.15, 0.035], [0.52, 0.02]].map(([at, r]) => moved(shard(r * pick(0.7, 1.1), 0.7), x - into * deep * at, y + deep * at * dip + r * 0.35)))
function drop(wall, lip) {
  const y = lip + pick(-0.05, 0.09), long = pick(0.05, 0.2), line = hanging(wallAt(wall, y), y, 0, long, 0.05, 0.1), last = line.length - 1
  const round = (t) => 0.003 + 0.013 * (1 - t) ** 2 + 0.004 * Math.exp(-(((t - 0.86) / 0.14) ** 2))
  return moved(tube(line.map(([px, py], i) => [px, py, round(i / last)])), wallAt(wall, y) + wall.into * 0.012, y)
}
const drops = (wall) => wall.lips.flatMap((lip) => Array.from({ length: 1 + Math.floor(pick(0, 2.6)) }, () => drop(wall, lip)))
const SOLIDS = pathOf(WALLS.flatMap((wall) => [...rubble(wall), ...drops(wall)]), true)

// A few stones that the star has torn off and robbed of their weight hang in the air and slowly turn. How far one is from the
// wall, its height, its size and how flat it is.
const STONES = [
  [LEFT, 0.3, 1.02, 0.045, 0.62], [LEFT, 0.6, -0.42, 0.028, 0.8], [LEFT, 0.36, -1.32, 0.075, 0.7], [LEFT, 0.46, 0.26, 0.12, 0.36],
  [RIGHT, 0.5, 1.06, 0.03, 0.75], [RIGHT, 0.34, 0.2, 0.062, 0.55], [RIGHT, 0.55, -1.62, 0.05, 0.8], [RIGHT, 0.42, -0.74, 0.14, 0.34],
]
const floating = STONES.map(([{ x, into }, out, y, r, flat], i) => ({
  x: x - into * out, y, path: pathOf([shard(r, flat)], true), phase: pick(0, TAU), turn: (i % 2 ? 0.006 : -0.004) / r,
}))
const LIT = 'rgb(188,195,194)'
export function drawFloating(pen, time) {
  if (!pen.sees(LEFT.x, RIGHT.x)) return
  const { g } = pen
  for (const { x, y, path, phase, turn } of floating) {
    const px = x + Math.sin(time * 0.31 + phase) * 0.014 + wind(time, x) * 0.004, py = y + Math.sin(time * 0.43 + phase * 2) * 0.024
    const far = Math.hypot(STAR.x - px, STAR.y - py), dx = (STAR.x - px) / far, dy = (STAR.y - py) / far
    // The black shape lies on a bright one, a little farther from the star: so its lit side gets a rim that swells and fades.
    for (const [color, back] of [[LIT, 0], [INK, 0.009]]) {
      g.save()
      g.translate(px - dx * back, py - dy * back)
      g.rotate(phase + time * turn)
      g.fillStyle = color
      g.fill(path)
      g.restore()
    }
  }
}

// The mist in the pit gets darker and thicker with the depth; it comes over the walls and over whoever is lost in it.
const VEIL = { side: 1.5, top: -1.9, low: -12, sharp: 14 }
const veil = (() => {
  const wide = STAR.wall * 2 + VEIL.side * 2, high = VEIL.top - VEIL.low, image = canvas(wide * VEIL.sharp, high * VEIL.sharp), g = image.getContext('2d')
  g.scale(VEIL.sharp, VEIL.sharp)
  const down = g.createLinearGradient(0, 0, 0, high)
  for (const [deep, grey, alpha] of [[0, 128, 0], [0.9, 116, 0.12], [2, 84, 0.42], [3.2, 52, 0.74], [4.6, 27, 0.93], [6.4, 12, 1], [high, 6, 1]])
    down.addColorStop(deep / high, `rgba(${grey - 3},${grey + 3},${grey + 1},${alpha})`)
  g.fillStyle = down
  g.fillRect(0, 0, wide, high)
  g.globalCompositeOperation = 'destination-in'
  const across = g.createLinearGradient(0, 0, wide, 0), soft = VEIL.side / wide
  for (const [stop, alpha] of [[0, 0], [soft * 0.6, 0.35], [soft * 1.15, 1]])
    for (const at of [stop, 1 - stop]) across.addColorStop(at, `rgba(0,0,0,${alpha})`)
  g.fillStyle = across
  g.fillRect(0, 0, wide, high)
  return image
})()

const joints = flowing(JOINTS)
export function drawPitEdges(pen) {
  if (!pen.sees(LEFT.x - 3, RIGHT.x + 3)) return
  const { g } = pen
  pen.tracePath(joints, 0.011, 0.8)
  drawRim(g)
  g.fillStyle = INK
  g.fill(SOLIDS)
  g.save()
  g.scale(1, -1)
  g.drawImage(veil, LEFT.x - VEIL.side, -VEIL.top, STAR.wall * 2 + VEIL.side * 2, VEIL.top - VEIL.low)
  g.restore()
}
