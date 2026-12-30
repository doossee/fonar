import { INK, rgba } from './parts.js'

// Outlines of soft bodies: sections seen at any angle of a turn, tubes round bones, and the light on their edges.
export const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]

// Turns a point by the lean of its part (positive leans to the right) and puts it in its place.
export function place([x, y], [ox, oy], angle) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return [ox + x * c + y * s, oy - x * s + y * c]
}

// The place and the lean of the bent back at a height over the hips.
export function onSpine({ pelvis, lean, bend }, y) {
  const middle = lean + (bend * y) / 0.6
  return { at: [pelvis[0] + Math.sin(middle) * y, pelvis[1] + Math.cos(middle) * y], angle: lean + (bend * y) / 0.3 }
}

// The right and the left edge of level sections [height, front, back, half width], from the first level to the last.
// `c` is 1 when the part faces right and -1 when it faces left, `s` is 1 when it faces the viewer.
export function loft(levels, { c, s }) {
  const right = [], left = []
  for (const [y, front, back, half] of levels) {
    const middle = ((front + back) / 2) * c, r = Math.hypot(((front - back) / 2) * c, half * s)
    right.push([middle + r, y])
    left.push([middle - r, y])
  }
  return { right, left, outline: [...right, ...left.slice().reverse()] }
}

// The outline of a tube round a row of [x, y, radius].
export function tube(spine) {
  const one = [], other = []
  spine.forEach(([x, y, r], i) => {
    const [ax, ay] = spine[Math.max(0, i - 1)], [bx, by] = spine[Math.min(spine.length - 1, i + 1)]
    const d = Math.hypot(bx - ax, by - ay) || 1, nx = ((ay - by) / d) * r, ny = ((bx - ax) / d) * r
    one.push([x - nx, y - ny])
    other.push([x + nx, y + ny])
  })
  return [...one, ...other.reverse()]
}

// Smooth curves drawn towards their points; a doubled point makes a corner.
function round(g, points) {
  const n = points.length, last = points[n - 1]
  g.moveTo((last[0] + points[0][0]) / 2, (last[1] + points[0][1]) / 2)
  for (let i = 0; i < n; i++) {
    const [x, y] = points[i], [bx, by] = points[(i + 1) % n]
    g.quadraticCurveTo(x, y, (x + bx) / 2, (y + by) / 2)
  }
}
function thread(g, points) {
  const n = points.length
  g.moveTo(...points[0])
  for (let i = 1; i < n - 1; i++) {
    const [x, y] = points[i], [bx, by] = points[i + 1]
    g.quadraticCurveTo(x, y, (x + bx) / 2, (y + by) / 2)
  }
  g.lineTo(...points[n - 1])
}

// The light fades from the edge inwards over WIDE times the width of the rim. It is painted in layers that lie on each other,
// [share of the width, strength]; `count` of them are enough when none is wider than the eye can tell apart.
const WIDE = 3.1
const GLOWS = []
function glowOf(count) {
  if (GLOWS[count]) return GLOWS[count]
  let covered = 0
  return (GLOWS[count] = Array.from({ length: count }, (_, i) => {
    const seen = 0.92 * ((i + 0.6) / count) ** 2.2, alpha = 1 - (1 - seen) / (1 - covered)
    covered = seen
    return [WIDE * (1 - i / count), alpha]
  }))
}

// Paints with the light of the lantern: bright crescents on the edges that face it, thin threads inside the shape.
export function createBrush(pen) {
  const { g } = pen, light = pen.lamp(), scale = Math.abs(g.getTransform().a)
  const paint = (reach, stops) => {
    const gradient = g.createRadialGradient(light.x, light.y, 0, light.x, light.y, reach)
    for (const [at, alpha] of stops) gradient.addColorStop(at, rgba(light.color, alpha))
    return gradient
  }
  const edges = paint(1.1, [[0, 1], [0.16, 0.76], [0.36, 0.44], [0.66, 0.16], [1, 0.02]])
  const threads = paint(0.85, [[0, 0.6], [0.25, 0.4], [0.5, 0.2], [0.75, 0.09], [1, 0.045]])

  // One lit stretch of an outline, from the point `from` on; both of its ends are not lit any more.
  function crescent(outer, inner, from, count) {
    const n = outer.length, at = (list, i) => list[(from + i + n) % n]
    const middle = (list, i) => blend(at(list, i), at(list, i + 1), 0.5)
    g.moveTo(...middle(outer, -1))
    for (let i = 0; i < count; i++) g.quadraticCurveTo(...at(outer, i), ...middle(outer, i))
    for (let i = count - 1; i >= 0; i--) g.quadraticCurveTo(...at(inner, i), ...middle(inner, i - 1))
  }
  const brush = {
    g,
    fill(points) {
      g.fillStyle = INK
      g.beginPath()
      round(g, points)
      g.fill()
    },
    // A thin dark contour stays outside of the light, so that the silhouette does not melt into the glow.
    rim(points, width = 0.012) {
      const n = points.length
      const area = points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % n][1] - points[(i + 1) % n][0] * y, 0)
      const side = Math.sign(area), facing = [], normals = points.map(([x, y], i) => {
        const [ax, ay] = points[(i + n - 1) % n], [bx, by] = points[(i + 1) % n]
        const d = Math.hypot(bx - ax, by - ay) || 1, nx = (side * (by - ay)) / d, ny = (side * (ax - bx)) / d
        const lx = light.x - x, ly = light.y - y
        facing[i] = Math.max(0, (nx * lx + ny * ly) / (Math.hypot(lx, ly) || 1))
        return [nx * facing[i], ny * facing[i]]
      })
      const inset = (depth) => points.map(([x, y], i) => [x - normals[i][0] * depth, y - normals[i][1] * depth])
      const runs = []
      for (let i = 0; i < n; i++) {
        if (facing[i] || !facing[(i + 1) % n]) continue
        let count = 2
        while (facing[(i + count) % n] && count < n) count++
        runs.push([i, count + 1])
      }
      const outer = inset(0.004)
      g.fillStyle = edges
      for (const [share, alpha] of glowOf(Math.round(Math.min(16, Math.max(5, (width * WIDE * scale) / 2))))) {
        const inner = inset(0.004 + width * share)
        g.globalAlpha = alpha
        g.beginPath()
        for (const [from, count] of runs) crescent(outer, inner, from, count)
        g.fill()
      }
      g.globalAlpha = 1
    },
    part(points, width) {
      brush.fill(points)
      brush.rim(points, width)
    },
    lines(list, width = 0.007) {
      g.strokeStyle = threads
      g.lineWidth = width
      g.beginPath()
      for (const points of list) thread(g, points)
      g.stroke()
    },
  }
  return brush
}
