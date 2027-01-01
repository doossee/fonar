import { TAU } from '../units.js'
import { pebbleAt } from '../pebble.js'
import { INK, random, rgba } from './parts.js'
import { follow } from './shapes.js'
import { cross, plus } from './vectors.js'

// The pebble that goes round the star for ever. A small stone with twenty broken faces: an icosahedron
// whose corners lie at different depths. It tumbles, and the star lights the faces that are turned to it.
const next = random(913), GOLD = (1 + Math.sqrt(5)) / 2
const CORNERS = [
  [-1, GOLD, 0], [1, GOLD, 0], [-1, -GOLD, 0], [1, -GOLD, 0], [0, -1, GOLD], [0, 1, GOLD],
  [0, -1, -GOLD], [0, 1, -GOLD], [GOLD, 0, -1], [GOLD, 0, 1], [-GOLD, 0, -1], [-GOLD, 0, 1],
].map(([x, y, z]) => {
  const r = (0.058 + next() * 0.036) / Math.hypot(1, GOLD)
  return [x * r * 1.18, y * r, z * r * 0.88]
})
const FACES = [
  [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
  [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
]
// Every edge: its two corners and the two faces that meet in it.
const EDGES = FACES.flatMap((face, i) => face.map((from, k) => ({ from, to: face[(k + 1) % 3], one: i })))
  .filter(({ from, to }) => from < to).map((edge) => ({ ...edge, other: FACES.findIndex((face, i) => i !== edge.one && face.includes(edge.from) && face.includes(edge.to)) }))
const TUMBLE = 2.3, TRAIL = 0.85, PALE = [236, 242, 240]
// Crumbs that it has lost fly behind it on ways of their own.
const CRUMBS = Array.from({ length: 6 }, (_, i) => ({ behind: 0.09 + i * 0.075 + next() * 0.05, out: (next() - 0.5) * 0.11, r: 0.011 - i * 0.0012 }))

// All is drawn as it is seen from the star. It leaves a trail of light and loses crumbs.
export function drawRound(pen, pebble, time) {
  const { g } = pen, { a, x, y } = pebbleAt(pebble), { q: { r }, round } = pebble, trail = g.createConicGradient(a, 0, 0)
  // Just out of the sling it has no long way behind it yet.
  const long = Math.min(TRAIL, TAU / 4 - a) || 1e-3
  for (const [part, alpha] of [[0, 0.34], [0.4, 0.1], [1, 0]]) trail.addColorStop((part * long) / TAU, rgba(PALE, alpha))
  g.strokeStyle = trail
  g.lineWidth = 0.034
  g.beginPath()
  g.arc(0, 0, r, a, a + long)
  g.stroke()
  if (round > 0.3) {
    g.fillStyle = INK
    for (const { behind, out, r: size } of CRUMBS) {
      g.beginPath()
      g.arc(Math.cos(a + behind) * (r + out), Math.sin(a + behind) * (r + out), size, 0, TAU)
      g.fill()
    }
  }
  drawStone(pen, x, y, time)
}
export function drawStone({ g }, x, y, time) {
  const far = Math.hypot(x, y) || 1, c = Math.cos(time * TUMBLE), s = Math.sin(time * TUMBLE)
  const corners = CORNERS.map(([u, v, w]) => {
    const across = u * c - w * s, deep = u * s + w * c
    return [x + across * 0.8 - v * 0.6, y + across * 0.6 + v * 0.8, deep]
  })
  const body = new Path2D(), rim = new Path2D(), ridges = new Path2D()
  const lit = FACES.map((face) => {
    const [p, q, r] = face.map((i) => corners[i]), n = cross(plus(q, p, -1), plus(r, p, -1))
    if (n[2] < 0) return null
    follow(body, [p, q, r], true)
    return -(n[0] * x + n[1] * y) / Math.hypot(...n) / far
  })
  for (const { from, to, one, other } of EDGES) {
    const a = lit[one], b = lit[other]
    if (a === null && b === null) continue
    if (a === null || b === null) {
      if ((a ?? b) > 0.1) follow(rim, [corners[from], corners[to]])
    } else if (Math.max(a, b) > 0.35 && Math.abs(a - b) > 0.2) follow(ridges, [corners[from], corners[to]])
  }
  g.fillStyle = INK
  g.fill(body)
  g.strokeStyle = rgba(PALE, 0.95)
  g.lineWidth = 0.011
  g.stroke(rim)
  g.strokeStyle = rgba(PALE, 0.32)
  g.lineWidth = 0.006
  g.stroke(ridges)
}
