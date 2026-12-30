import { INK, LIGHT, random, rgba, rough } from './parts.js'
import { follow, mirror, pathOf } from './shapes.js'

// Outlines go round counter-clockwise, so that every side knows where outside is.
export const both = (points) => [points, mirror(points)]
export const pair = ([x, y]) => [[x, y], [-x, y]]

// A bar of width `w` between two points.
export function bar([ax, ay], [bx, by], w) {
  const d = Math.hypot(bx - ax, by - ay), nx = (-(by - ay) / d) * (w / 2), ny = ((bx - ax) / d) * (w / 2)
  return [[ax - nx, ay - ny], [bx - nx, by - ny], [bx + nx, by + ny], [ax + nx, ay + ny]]
}
// Sides cut with an axe: the corners stay, the edges between them waver.
export function axed(points, depth = 0.003, seed = 1, step = 0.06) {
  return points.flatMap(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length], d = Math.hypot(bx - ax, by - ay), count = Math.max(1, Math.round(d / step))
    return Array.from({ length: count }, (_, k) => {
      const t = k / count, off = k ? rough((ax + ay * 1.7 + d * t) * 5, seed) * depth : 0
      return [ax + (bx - ax) * t + ((by - ay) / d) * off, ay + (by - ay) * t - ((bx - ax) / d) * off]
    })
  })
}
// Fibres of the wood along a board from (x0, y0) to (x1, y1), broken here and there.
export function fibresOf([x0, y0, x1, y1], lines, seed) {
  const next = random(Math.round(seed * 131) + 7), flat = x1 - x0 > y1 - y0
  const [long, wide] = flat ? [x1 - x0, y1 - y0] : [y1 - y0, x1 - x0]
  return Array.from({ length: lines }, (_, i) => {
    const from = next() * 0.3, to = 0.68 + next() * 0.3, count = Math.max(3, Math.round(((to - from) * long) / 0.022))
    return Array.from({ length: count + 1 }, (_, k) => {
      const along = long * (from + ((to - from) * k) / count), across = wide * ((i + 0.5) / lines + rough(along * 1.7 + i * 0.6, seed) * 0.16)
      return flat ? [x0 + along, y0 + across] : [x0 + across, y0 + along]
    })
  })
}

const sidesOf = (shapes) => shapes.flatMap((points) => points.map(([ax, ay], i) => {
  const [bx, by] = points[(i + 1) % points.length], d = Math.hypot(bx - ax, by - ay) || 1
  return { ax, ay, bx, by, x: (ax + bx) / 2, y: (ay + by) / 2, nx: (by - ay) / d, ny: -(bx - ax) / d }
}))
const probe = document.createElement('canvas').getContext('2d')
const alongSides = (sides) => pathOf(sides.map(({ ax, ay, bx, by }) => [[ax, ay], [bx, by]]))

// Puts a thing together from layers, the farthest first: the black shapes of a layer hide the lines behind it.
// Sides that border on another black shape are lines inside the thing, the others belong to its silhouette.
// `holes` are outlines too; they have to lie inside the shapes.
export function assemble(layers, rest = {}) {
  const whole = layers.map(({ shapes }) => pathOf(shapes, true))
  return {
    ...rest,
    layers: layers.map(({ shapes, holes = [], lines = [], fibres = [], bolts = [], nails = [] }, i) => {
      const solid = whole[i], cuts = holes.map((points) => [...points].reverse()), sides = sidesOf([...shapes, ...cuts])
      for (const points of cuts) follow(solid, points, true)
      const inside = ({ x, y, nx, ny }) => whole.some((path) => probe.isPointInPath(path, x + nx * 0.006, y + ny * 0.006))
      const inner = sides.filter(inside), drawn = alongSides(inner)
      for (const points of lines) follow(drawn, points)
      return { solid, inner, outer: sides.filter((side) => !inside(side)), lines: drawn, fibres: pathOf(fibres), bolts, nails }
    }),
  }
}

function strokeSides(g, sides, paint) {
  if (!sides.length) return
  let last = {}
  g.strokeStyle = paint
  g.beginPath()
  for (const side of sides) {
    if (side.ax !== last.bx || side.ay !== last.by) g.moveTo(side.ax, side.ay)
    g.lineTo(side.bx, side.by)
    last = side
  }
  g.stroke()
}
const SKY = rgba(LIGHT.empty, 0.12)
// Light for the sides of a body turned by `angle`: the lantern on those that face it, a breath of the sky on the upper ones.
export function reliefOf(pen, angle) {
  const { g } = pen, { x, y, color, reach } = pen.lamp(), up = [Math.sin(angle), Math.cos(angle)]
  const [full, half] = [0.85, 0.36].map((strength) => {
    const paint = g.createRadialGradient(x, y, 0, x, y, reach)
    for (const [stop, alpha] of [[0, 1], [0.2, 0.68], [0.45, 0.34], [0.75, 0.1], [1, 0]]) paint.addColorStop(stop, rgba(color, alpha * strength))
    return paint
  })
  return (sides, width, sky) => {
    const facing = (s) => (s.nx * (x - s.x) + s.ny * (y - s.y)) / (Math.hypot(x - s.x, y - s.y) || 1)
    g.lineWidth = width
    g.lineJoin = 'round'
    if (sky) strokeSides(g, sides.filter((s) => s.nx * up[0] + s.ny * up[1] > 0.8), SKY)
    strokeSides(g, sides.filter((s) => facing(s) > 0.5), full)
    strokeSides(g, sides.filter((s) => facing(s) > 0.1 && facing(s) <= 0.5), half)
    g.lineJoin = 'miter'
  }
}
export function drawLayer(pen, { solid, inner, outer, lines, fibres, bolts, nails }, relief) {
  const { g } = pen
  g.fillStyle = INK
  g.fill(solid)
  pen.tracePath(fibres, 0.006, 0.5)
  pen.tracePath(lines, 0.008, 0.8)
  if (bolts.length) pen.bolts(bolts, 0.011)
  if (nails.length) pen.bolts(nails, 0.005)
  relief(inner, 0.008, false)
  relief(outer, 0.013, true)
}
