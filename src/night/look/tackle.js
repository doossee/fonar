import { TAU } from '../units.js'
import { INK, random, rough } from './parts.js'
import { areaOf, follow } from './shapes.js'

// Where a taut rope from a point meets a pulley: `side` 1 leads it over the pulley, -1 under it.
export function tangent([x, y], wheel, side) {
  const dx = wheel.x - x, dy = wheel.y - y, d = Math.max(wheel.r, Math.hypot(dx, dy))
  return { free: Math.sqrt(d * d - wheel.r ** 2), contact: Math.atan2(dy, dx) + side * (Math.asin(wheel.r / d) + Math.PI / 2) }
}
const along = ([x0, y0], [x1, y1]) => {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1e-6, ux = (x1 - x0) / d, uy = (y1 - y0) / d
  return { d, at: (s, side) => [x0 + ux * s - uy * side, y0 + uy * s + ux * side] }
}
// The outline of a timber hewn by hand from one point to another: its sides wander a little.
export function hewn(from, to, w0, w1 = w0, seed = 1, step = 0.28) {
  const { d, at } = along(from, to), count = Math.max(2, Math.round(d / step))
  const side = (k) => Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    return at(d * t, k * ((w0 + (w1 - w0) * t) / 2 + rough(t * d * 1.4, seed + k * 5) * 0.006))
  })
  return [...side(-1), ...side(1).reverse()]
}
// Broken lines of the grain along a timber.
export function grain(from, to, w, seed = 1, rows = 2) {
  const { d, at } = along(from, to), next = random(Math.round(seed * 131) + 7), lines = []
  for (let i = 0; i < rows; i++) {
    const row = ((i + 0.5) / rows - 0.5) * 0.84
    for (let s = 0.06 + next() * 0.5; s < d - 0.3;) {
      const end = Math.min(d - 0.06, s + 0.25 + next() * 1.2), line = []
      for (let k = s; k <= end; k += 0.12) line.push(at(k, row * w + rough(k * 1.6, seed + row * 9) * w * 0.1))
      lines.push(line)
      s = end + 0.2 + next() * 0.9
    }
  }
  return lines
}
export function stone(x, y, w, h, seed) {
  const next = random(seed * 71 + 5), count = 10, turn = next() * TAU
  return Array.from({ length: count }, (_, i) => {
    const a = turn + ((i + next() * 0.4) / count) * TAU, r = 0.9 + next() * 0.14
    return [x + Math.cos(a) * w * 0.5 * r, y + Math.sin(a) * h * 0.5 * r]
  })
}

// A part that never changes its shape is built once: a black body and the quiet lines cut into it.
// Shapes add up and holes are cut out of one layer, whatever way round their points go.
export function part(build) {
  const body = new Path2D(), lines = new Path2D()
  const layer = (points, side) => follow(body, Math.sign(areaOf(points)) === side ? points : [...points].reverse(), true)
  const circle = (path, x, y, r, back) => {
    path.moveTo(x + r, y)
    path.arc(x, y, r, 0, back ? -TAU : TAU, back)
  }
  build({
    shape: (points) => layer(points, 1),
    hole: (points) => layer(points, -1),
    disc: (x, y, r) => circle(body, x, y, r),
    bore: (x, y, r) => circle(body, x, y, r, true),
    rod: (points, w) => points.slice(1).forEach((to, i) => {
      const { d, at } = along(points[i], to)
      layer([at(-w * 0.3, -w / 2), at(d + w * 0.3, -w / 2), at(d + w * 0.3, w / 2), at(-w * 0.3, w / 2)], 1)
    }),
    line: (...list) => list.forEach((points) => follow(lines, points)),
    ring: (x, y, r) => circle(lines, x, y, r),
    rivets: (points, r = 0.009) => points.forEach(([x, y]) => circle(lines, x, y, r)),
  })
  return { body, lines }
}
export function stamp(pen, { body, lines }, width = 0.011) {
  pen.g.fillStyle = INK
  pen.g.fill(body)
  pen.tracePath(lines, width)
}
