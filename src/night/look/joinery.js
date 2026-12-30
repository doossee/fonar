import { TAU } from '../units.js'
import { INK, random, rgba, rough } from './parts.js'
import { arc, areaOf, follow, rect } from './shapes.js'

// The timber, iron and springs that everything on rails is built from.

function inside(points, x, y) {
  let odd = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd
  }
  return odd
}
// Tells whether a point lies in one of the shapes; `but` is the number of the shape to leave out.
function cover(shapes) {
  const bounds = shapes.map((points) => {
    const xs = points.map(([x]) => x), ys = points.map(([, y]) => y)
    return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  })
  return (x, y, but = -1) => shapes.some((points, i) => {
    const [x0, x1, y0, y1] = bounds[i]
    return i !== but && x > x0 && x < x1 && y > y0 && y < y1 && inside(points, x, y)
  })
}

// The stretches of a line where `keep` holds.
function stretches(line, keep) {
  const runs = [[]]
  const visit = (point, straight) => {
    const run = runs.at(-1)
    if (!keep(...point)) {
      if (run.length) runs.push([])
    } else if (straight && run.length > 1) run[run.length - 1] = point
    else run.push(point)
  }
  visit(line[0], false)
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1], [bx, by] = line[i], steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 0.012))
    for (let k = 1; k <= steps; k++) visit([ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps], k > 1)
  }
  return runs.filter((run) => run.length > 1)
}
const within = (line, shape) => stretches(line, cover([shape]))

// A part is { solids, lines, bolts }: `solids` are filled, `lines` lie inside them, `bolts` are [x, y, radius].
// Puts parts together, given from the back to the front: what stands in front hides the lines behind it.
export function join(...parts) {
  const lines = [], bolts = []
  parts.forEach((part, i) => {
    const hidden = cover(parts.slice(i + 1).flatMap((p) => p.solids ?? []))
    lines.push(...(part.lines ?? []).flatMap((line) => stretches(line, (x, y) => !hidden(x, y))))
    bolts.push(...(part.bolts ?? []).filter(([x, y]) => !hidden(x, y)))
  })
  return { solids: parts.flatMap((p) => p.solids ?? []), lines, bolts }
}
// The same part standing at `x`; `side` -1 turns it round.
export function placed({ solids = [], lines = [], bolts = [] }, x, side = 1) {
  const move = (points) => points.map(([px, ...rest]) => [x + px * side, ...rest])
  return { solids: solids.map(move), lines: lines.map(move), bolts: move(bolts) }
}

// The edges of all solids that no other solid covers, cut short, so that the light can fade along them.
function outline(solids) {
  const edges = [], covered = cover(solids)
  solids.forEach((points, own) => points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length], d = Math.hypot(bx - ax, by - ay), parts = Math.ceil(d / 0.13)
    const nx = (by - ay) / d, ny = (ax - bx) / d, at = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t]
    for (let k = 0; k < parts; k++) {
      const [x, y] = at((k + 0.5) / parts)
      if (!covered(x + nx * 0.003, y + ny * 0.003, own)) edges.push({ a: at(k / parts), b: at((k + 1) / parts), x, y, nx, ny })
    }
  }))
  return edges
}
// Makes a part ready for drawing. `lit` is false for what always hangs out of reach of the lantern.
export function piece({ solids = [], lines = [], bolts = [] }, lit = true) {
  const ink = new Path2D(), inner = new Path2D()
  // All outlines turn the same way, otherwise two parts that overlap would cut a hole into each other.
  const turned = solids.map((points) => (areaOf(points) < 0 ? [...points].reverse() : points))
  for (const points of turned) follow(ink, points, true)
  for (const points of lines) follow(inner, points)
  for (const [x, y, r = 0.012] of bolts) {
    inner.moveTo(x + r / 2, y)
    inner.arc(x, y, r / 2, 0, TAU)
  }
  return { ink, inner, edges: lit ? outline(turned) : [] }
}
const SHADES = 9
export function drawPiece(pen, { ink, inner, edges }, width = 0.011) {
  const { g } = pen, light = pen.lamp(), shades = []
  g.fillStyle = INK
  g.fill(ink)
  pen.tracePath(inner, width)
  for (const { a, b, x, y, nx, ny } of edges) {
    const lx = light.x - x, ly = light.y - y, d = Math.hypot(lx, ly) || 1
    if (d > light.reach) continue
    const shade = Math.floor(pen.glow(x, y) * Math.max(0, (nx * lx + ny * ly) / d) * SHADES)
    if (shade) (shades[shade] ??= []).push(a, b)
  }
  g.lineWidth = 0.014
  shades.forEach((ends, shade) => {
    g.strokeStyle = rgba(light.color, (0.8 * (shade + 0.5)) / SHADES)
    g.beginPath()
    ends.forEach(([x, y], i) => (i % 2 ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.stroke()
  })
}

// The stump of a branch: its place along the timber and its height as a share; it starts inside the wood.
const STUMP = [[-0.05, 0], [-0.02, 0.7], [-0.012, 1], [0.016, 1.1], [0.024, 0.6], [0.06, 0]]
// A timber from `a` to `b`, cut with an axe: its sides wander a little and show the stumps of `knots` branches.
// The side given in `flat` (1 is the left one when looking from `a` to `b`) stays true: something stands or rolls on it.
export function timber([ax, ay], [bx, by], w, { seed = 1, wear = 0.05, flat = 0, end = w, count = 2, knots = 0 } = {}) {
  const d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d, steps = Math.max(2, Math.round(d / 0.24))
  const at = (s, up) => [ax + ux * s - uy * up, ay + uy * s + ux * up], half = (s) => (w + ((end - w) * s) / d) / 2
  const side = (sign) => Array.from({ length: steps + 1 }, (_, i) => {
    const s = (d * i) / steps
    return at(s, sign * half(s) * (1 + (sign === flat ? 0 : rough(s * 1.9 + sign * 3, seed) * wear * 2)))
  })
  const next = random(Math.round(seed * 131) + 7), lines = []
  for (let i = 0; i < count; i++) {
    const level = ((i + 0.5) / count) * 1.5 - 0.75
    for (let s = d * next() * 0.2; s < d - 0.15;) {
      const to = Math.min(d - 0.04, s + 0.25 + next() * 1.1), line = []
      for (let k = s; k < to; k += 0.12) line.push(at(k, half(k) * (level + rough(k * 2.3 + i * 5, seed) * 0.16)))
      if (line.length > 1) lines.push(line)
      s = to + 0.1 + next() * 0.7
    }
  }
  const stumps = Array.from({ length: knots }, (_, i) => {
    const s = (d * (i + 0.2 + next() * 0.6)) / knots, sign = next() > 0.5 ? 1 : -1, out = 0.014 + next() * 0.014
    return STUMP.map(([along, share]) => at(s + along, sign * (half(s) + (share ? out * share : -0.012))))
  })
  return { solids: [[...side(-1), ...side(1).reverse()], ...stumps], lines }
}
// An iron band round an upright or lying timber: it stands a little proud of the wood.
export function strap(x0, y0, x1, y1, bolts = []) {
  const e = 0.006, lying = [y0 + e, y1 - e].map((y) => [[x0, y], [x1, y]]), upright = [x0 + e, x1 - e].map((x) => [[x, y0], [x, y1]])
  return { solids: [rect(x0, y0, x1, y1)], lines: x1 - x0 > y1 - y0 ? lying : upright, bolts }
}
// The end of a bolt with its nut, standing out from an edge at `y`; `up` is -1 when it looks down.
export const nut = (x, y, up = 1) => ({
  solids: [rect(x - 0.017, y - up * 0.01, x + 0.017, y + up * 0.014), rect(x - 0.008, y, x + 0.008, y + up * 0.027)],
})
// Planks seen from their ends, side by side, with their tops on one level. The rings of the wood curve up or down,
// depending on which side of the tree the plank was sawn from.
export function plankEnds(x0, x1, top, h, count, seed) {
  const next = random(seed), solids = [], lines = [], shares = Array.from({ length: count }, () => 0.75 + next() * 0.5)
  const unit = (x1 - x0) / shares.reduce((sum, v) => sum + v, 0)
  for (let i = 0, x = x0; i < count; x += shares[i++] * unit) {
    const w = shares[i] * unit, a = x + 0.004, b = a + w - 0.008, low = top - h * (0.86 + next() * 0.14), dip = next() * 0.005
    solids.push([[a, low], [b, low], [b, top - dip], [b - 0.012, top], [a + 0.012, top], [a, top - dip * 0.5]])
    const up = next() > 0.4 ? 1 : -1, deep = h * (1 + next() * 3), heart = [a + w * next(), top - h * 0.5 - up * deep]
    const wood = rect(a + 0.008, low + 0.004, b - 0.008, top - 0.007), growth = (r) => arc(...heart, r, up * 0.37, up * 2.77, 50)
    for (const r of [deep - h * 0.2, deep + h * 0.22 * next()]) lines.push(...within(growth(r), wood))
  }
  return { solids, lines }
}

// A coil spring seen from the side: the turns in front are thick, those behind them thin.
export function drawSpring(pen, x0, x1, y, r, turns, width) {
  const { g } = pen, pitch = (x1 - x0) / turns, front = [], back = []
  for (let i = 0; i < turns; i++) {
    const x = x0 + i * pitch
    front.push([[x, y - r], [x + pitch * 0.5, y + r]])
    back.push([[x + pitch * 0.5, y + r], [x + pitch, y - r]])
  }
  g.lineCap = 'round'
  for (const line of back) pen.line(line, width * 0.6)
  for (const line of front) pen.line(line, width)
  pen.trace(front, width * 0.3)
  g.lineCap = 'butt'
}
