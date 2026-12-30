import { random } from './parts.js'

// Things made by hand from timber, iron and rope: nothing is quite straight and no two pieces are the same.
// The same lines without corners.
export function flowing(lines) {
  const path = new Path2D()
  for (const points of lines) {
    path.moveTo(...points[0])
    for (let i = 1; i < points.length - 1; i++) {
      const [x, y] = points[i], [x2, y2] = points[i + 1]
      path.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2)
    }
    path.lineTo(...points.at(-1))
  }
  return path
}
export const box = (x, y, w, h) => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]]

// A thin young tree with its bark still on, a little crooked, with a stub where a twig was cut off.
export function sapling(x, y0, y1, w0, w1, seed) {
  const next = random(seed), left = [], right = [], count = 9, bow = (next() - 0.5) * 0.09, twig = 4 + Math.floor(next() * 3)
  for (let i = 0; i <= count; i++) {
    const t = i / count, y = y0 + (y1 - y0) * t, half = (w0 + (w1 - w0) * t) / 2
    const at = x + Math.sin(t * Math.PI) * bow + Math.sin(t * 9 + seed) * 0.006 * (1 - t)
    left.push([at - half - next() * 0.004, y])
    right.push([at + half + next() * 0.004, y])
    if (i === twig) right.push([at + half + 0.045, y + 0.055], [at + half + 0.05, y + 0.085], [at + half, y + 0.05])
  }
  return [...right, ...left.reverse()]
}

// A laid rope: its strands bulge along the edges, and the slanted lines between them catch the light.
export function drawRope(pen, points, width) {
  const { g } = pen, lay = width * 1.1, marks = []
  pen.line(points, width * 0.84)
  g.lineCap = 'round'
  g.setLineDash([0, lay])
  pen.line(points, width)
  g.setLineDash([])
  g.lineCap = 'butt'
  let next = lay / 2, passed = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], d = Math.hypot(bx - ax, by - ay) || 1e-6, ux = (bx - ax) / d, uy = (by - ay) / d
    for (; next < passed + d; next += lay) {
      const x = ax + ux * (next - passed), y = ay + uy * (next - passed), along = lay * 0.36, across = width * 0.36
      marks.push([[x - ux * along + uy * across, y - uy * along - ux * across], [x + ux * along - uy * across, y + uy * along + ux * across]])
    }
    passed += d
  }
  pen.trace(marks, width * 0.17)
}
