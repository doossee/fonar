import { TAU } from '../units.js'
// Outlines are lists of points. Everything that is put together from parts takes its simple shapes from here.

// Positive when the outline goes round counter-clockwise.
export const areaOf = (points) => points.reduce((sum, [x, y], i) => {
  const [x2, y2] = points[(i + 1) % points.length]
  return sum + x * y2 - x2 * y
}, 0)
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
// The other half of something with two equal sides; it goes round the same way.
export const mirror = (points) => points.map(([x, y]) => [-x, y]).reverse()
export const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r]
// Points of an arc from one angle to another, in either direction.
export const arc = (x, y, r, from, to, steps) => Array.from({ length: steps + 1 }, (_, i) => {
  const a = from + ((to - from) * i) / steps
  return [x + Math.cos(a) * r, y + Math.sin(a) * r]
})
export const ring = (x, y, r, steps = 14) => arc(x, y, r, 0, TAU, steps)

export function follow(path, points, closed = false) {
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
  if (closed) path.closePath()
}
// One path for many lines. Closed outlines are all turned the same way, or overlapping ones would cut holes in each other.
export function pathOf(lines, closed = false) {
  const path = new Path2D()
  for (const points of lines) follow(path, closed && areaOf(points) < 0 ? [...points].reverse() : points, closed)
  return path
}
