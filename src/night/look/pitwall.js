import { G } from '../units.js'
import { STAR } from '../star.js'
import { UPPER } from '../world.js'
import { mix, smooth } from './ease.js'
import { steps } from './lines.js'
import { random, rgba, rough } from './parts.js'

// The edges of the pit that the star has made. Above, the rock was split by the blow: its layers dip away from the star and end
// in ledges. Farther down it has melted and run.
const BOTTOM = -12
// The torn edge of the turf. Here and below `u` is the way into the land, and heights are counted from the bank.
const TURF = [[0, -0.01], [-0.03, -0.024], [-0.044, -0.056], [-0.026, -0.094], [-0.008, -0.086], [0.014, -0.124], [0.046, -0.112], [0.072, -0.142]]
// Both walls from the turf down. A ledge: how thick its layer is, how far the wall goes back under it and how far the edge of the
// next layer stands back. A run of molten rock: how long it is, how far it bulges and where it ends.
const COURSES = [
  [
    [0.13, 0.17, 0.01], [0.5, 0.25, 0.075], [0.065, 0.1, 0.03], [0.16, 0.24, 0], [0.78, 0.17, 0.1], { long: 1.35, fat: 0.075, back: 0.12 },
    [0.24, 0.2, 0.05], { long: 0.9, fat: 0.06, back: 0.15 },
  ],
  [
    [0.3, 0.13, 0.05], [0.09, 0.15, -0.005], [0.66, 0.31, 0.09], { long: 0.62, fat: 0.05, back: 0.14 },
    [0.11, 0.12, 0.07], [0.07, 0.17, 0.02], [0.5, 0.19, 0.1], { long: 1.5, fat: 0.085, back: 0.16 },
  ],
]
const EDGES = [{ x: STAR.x - STAR.wall, into: -1 }, { x: STAR.x + STAR.wall, into: 1 }]
const chance = random(3117)
const pick = (a, b) => a + chance() * (b - a)

// How far from the plumb line the star pulls a thing that hangs or stands at a place, as a tangent. Far away nobody can see it.
export function starPull(x, y) {
  const dx = STAR.x - x, dy = STAR.y - y, r = Math.hypot(dx, dy), k = STAR.gm / r ** 3 / G
  return r > 11.5 ? 0 : ((dx * k) / (1 - dy * k)) * smooth((11.5 - r) / 3.5)
}

// The rock splits along upright joints: under its edge a steep face and a short undercut follow each other, back to the hollow.
// Then the upper side of the next layer comes out to an edge of its own.
function ledge(line, tip, top, [thick, hollow, out]) {
  const dip = mix(0.66, 0.36, (UPPER - top) / 2.2), low = top - thick - (hollow - out) * dip
  const faces = Math.max(1, Math.round((thick / 0.17) * pick(0.7, 1.2))), bow = pick(0.8, 2)
  const at = (k) => mix(tip, hollow, k ** bow)
  for (let i = 0, from = 0; i < faces; i++) {
    const to = (i + pick(0.62, 1)) / faces, steep = mix(from, to, pick(0.7, 0.92))
    line.push([mix(at(from), at(to), pick(0, 0.3)), mix(top, low, steep)], [at(to), mix(top, low, to)])
    from = to
  }
  const chip = pick(0.014, 0.042), next = top - thick
  line.push([hollow, low], [mix(hollow, out, 0.55), mix(low, next, 0.5) - pick(0, 0.012)])
  line.push([out + chip, next - chip * 0.5], [out + chip * 0.3, next - chip * 0.8], [out, next - chip * 1.9])
  return { u: hollow, y: low, dip, deep: hollow - out }
}
// Molten rock came down in a slow wave that hangs over a little at its lower end.
function run(line, tip, top, { long, fat, back }) {
  for (let t = 0.03 / long; t < 1; t += 0.04 / long)
    line.push([mix(tip, back, smooth(t * 1.2)) - fat * Math.sin(Math.PI * t ** 1.8) ** 1.2 + rough((top - t * long) * 2.4, fat * 90) * 0.007, top - t * long])
  return line.at(-1)[0]
}
// The wall from its upper edge down, the places where the layers meet, and the lower ends of the molten waves.
function profile(courses) {
  const line = TURF.map(([u, v]) => [u, UPPER + v]), beds = [], lips = []
  let [tip, y] = line.at(-1)
  const flow = (wave) => {
    tip = run(line, tip, y, wave)
    y -= wave.long
    lips.push(y + wave.long * 0.16)
  }
  for (const course of courses) {
    if (course.long) flow(course)
    else {
      beds.push(ledge(line, tip, y, course))
      tip = course[2]
      y -= course[0]
    }
  }
  while (y > BOTTOM + 0.6) flow({ long: pick(0.5, 1.3), fat: pick(0.05, 0.12), back: pick(0.1, 0.19) })
  return { line: [...line, [0.1, BOTTOM]], beds, lips }
}
export const WALLS = EDGES.map(({ x, into }, i) => {
  const { line, beds, lips } = profile(COURSES[i])
  return { x, into, lips, line: line.map(([u, y]) => [x + into * u, y]), beds: beds.map((bed) => ({ ...bed, x: x + into * bed.u })) }
})
export const wallOf = (x) => WALLS.find((wall) => Math.abs(wall.x - x) < 0.01)?.line
export const wallAt = ({ line }, y) => line.reduce((best, point) => (Math.abs(point[1] - y) < Math.abs(best[1] - y) ? point : best))[0]

// Where a layer comes to the wall it has been bent up by the blow: so many metres at a distance from the edge.
const BEND = 0.85
export const upturn = (x) => 0.5 * BEND * EDGES.reduce((sum, edge) => sum + (Math.abs(x - edge.x) < 4 ? Math.exp(-Math.abs(x - edge.x) / BEND) : 0), 0)
// The joints between the layers go down into the land, and cracks run away from the star across them.
export const JOINTS = WALLS.flatMap(({ into, beds, line }) => [
  ...beds.map(({ x, y, dip }) => {
    const long = pick(0.7, 2.4), seed = pick(0, 50)
    return steps(0, long, Math.ceil(long / 0.09)).map((d) => [x + into * d, y - dip * BEND * (1 - Math.exp(-d / BEND)) + rough(d * 1.7, seed) * 0.02])
  }),
  ...Array.from({ length: 5 }, () => {
    let [x, y] = line[Math.floor(pick(0.08, 0.5) * line.length)]
    const away = Math.atan2(y - STAR.y, x - STAR.x) + pick(-0.5, 0.5), crack = [[x, y]]
    for (let k = 0, count = pick(3, 7); k < count && y < UPPER - 0.2; k++) {
      const turn = away + pick(-0.6, 0.6), step = pick(0.05, 0.16)
      x += Math.cos(turn) * step
      y += Math.sin(turn) * step
      crack.push([x, y])
    }
    return crack
  }),
])

const crosses = ([ax, ay], [bx, by], [cx, cy], [dx, dy]) => {
  const side = (px, py, qx, qy, rx, ry) => (qx - px) * (ry - py) - (qy - py) * (rx - px)
  return side(ax, ay, bx, by, cx, cy) * side(ax, ay, bx, by, dx, dy) < 0 && side(cx, cy, dx, dy, ax, ay) * side(cx, cy, dx, dy, bx, by) < 0
}
// The star's light on a wall is one line. It swells where the rock looks to the star and fades where the rock turns away or lies in
// the shadow of a ledge.
const RIM = { every: 0.013, wide: 0.022, low: -7, soft: 6, dark: 0.05 }
function litParts({ line, into }) {
  const at = [0]
  line.slice(1).forEach(([x, y], i) => at.push(at[i] + Math.hypot(x - line[i][0], y - line[i][1])))
  const end = at[line.findIndex(([, y]) => y < RIM.low)]
  const place = (s) => {
    const k = Math.max(1, at.findIndex((a) => a >= s)), t = (s - at[k - 1]) / (at[k] - at[k - 1])
    return [mix(line[k - 1][0], line[k][0], t), mix(line[k - 1][1], line[k][1], t)]
  }
  const dots = steps(0.013, end, Math.round(end / RIM.every)).map((s) => {
    const [x, y] = place(s), [ax, ay] = place(s - 0.012), [bx, by] = place(s + 0.012), d = Math.hypot(bx - ax, by - ay)
    const inside = [(-into * (by - ay)) / d, (into * (bx - ax)) / d], r = Math.hypot(STAR.x - x, STAR.y - y)
    const facing = -(inside[0] * (STAR.x - x) + inside[1] * (STAR.y - y)) / r, from = [x - inside[0] * 0.004, y - inside[1] * 0.004]
    const open = facing > 0 && !line.some((c, k) => k && crosses(from, [STAR.x, STAR.y], line[k - 1], c))
    return { x, y, inside, power: open ? facing ** 3 * (0.82 + 0.4 * rough(s * 2.6, into * 4)) * (STAR.wall / r) ** 1.3 : 0 }
  })
  const shares = steps(-RIM.soft, RIM.soft, RIM.soft * 2).map((k) => [k, (RIM.soft + 1 - Math.abs(k)) / (RIM.soft + 1) ** 2])
  const wide = dots.map((_, i) => RIM.wide * (shares.reduce((sum, [k, share]) => sum + (dots[i + k]?.power ?? 0) * share, 0) - RIM.dark))
  const parts = [[]]
  dots.forEach((dot, i) => {
    if (wide[i] > 0) parts.at(-1).push({ ...dot, wide: wide[i] })
    else if (parts.at(-1).length) parts.push([])
  })
  return parts.filter((part) => part.length > 2)
}
const rim = new Path2D()
for (const part of WALLS.flatMap(litParts)) {
  part.forEach(({ x, y }, k) => (k ? rim.lineTo(x, y) : rim.moveTo(x, y)))
  for (const { x, y, inside, wide } of part.toReversed()) rim.lineTo(x + inside[0] * wide, y + inside[1] * wide)
  rim.closePath()
}
// The light gets weaker with the distance. One gradient serves for all pictures.
let shine = null
export function drawRim(g) {
  if (!shine) {
    shine = g.createRadialGradient(STAR.x, STAR.y, 0, STAR.x, STAR.y, 10)
    for (const [r, alpha] of [[4.9, 0.8], [6, 0.56], [7.6, 0.24], [9.6, 0]]) shine.addColorStop(r / 10, rgba([234, 240, 242], alpha))
  }
  g.fillStyle = shine
  g.fill(rim)
}
