import { TAU } from '../units.js'
import { mod } from './ease.js'
// Everything in the world is drawn with one pen: black shapes, and lines inside them that only the lantern brings out.
export const INK = '#050606'
export const LIGHT = { empty: [226, 226, 214], grip: [255, 170, 62], weight: [104, 178, 255], speed: [128, 236, 160] }
export const rgba = ([r, g, b], a) => `rgba(${r},${g},${b},${a})`
// The typeface of the numbers cast in iron, the same as in the texts of the page.
const CAST = 'Piazzolla, Georgia, serif'
const DIM = [88, 100, 97]
const SKY = [186, 196, 192]

export function random(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
}
// Smooth unevenness, about -1..1, the same for the same place.
export const rough = (x, seed = 0) =>
  Math.sin(x * 2.1 + seed) * 0.5 + Math.sin(x * 5.3 + seed * 1.7) * 0.3 + Math.sin(x * 11.7 + seed * 2.3) * 0.2
// One wind moves the grass, the scarf, the ropes and the leaves; now and then a gust runs from left to right.
export function wind(time, x) {
  const gust = Math.max(0, Math.sin(time * 0.37 - x * 0.09)) ** 4
  return Math.sin(time * 1.1 + x * 0.8) * 0.3 + Math.sin(time * 2.9 + x * 1.9) * (0.08 + gust * 0.16) + gust
}
export const blend = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))

export function createPen(g) {
  let light = { x: 0, y: -99, color: LIGHT.empty, reach: 2.6 }
  let view = { left: -Infinity, right: Infinity }
  let paint = null

  const trail = (points, closed) => {
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    if (closed) g.closePath()
  }
  // How much of the lantern's light gets to a point, 0..1.
  const fall = (x, y) => Math.max(0, 1 - Math.hypot(light.x - x, light.y - y) / light.reach) ** 1.5
  function shine() {
    if (paint) return paint
    const { x, y, color, reach } = light
    paint = g.createRadialGradient(x, y, 0, x, y, reach)
    paint.addColorStop(0, rgba(color, 0.62))
    paint.addColorStop(0.3, rgba(blend(color, DIM, 0.35), 0.46))
    paint.addColorStop(0.65, rgba(blend(color, DIM, 0.75), 0.36))
    paint.addColorStop(1, rgba(DIM, 0.3))
    return paint
  }

  const pen = {
    g,
    begin(nextLight, nextView) {
      light = nextLight
      view = nextView
      paint = null
    },
    sees: (from, to) => to > view.left - 1 && from < view.right + 1,
    glow: fall,
    // Pixels in a metre.
    scale: () => view.scale ?? 100,
    lamp: () => light,
    // Draws in the frame of a body, with the light turned into that frame.
    frame(x, y, angle, draw) {
      const outer = light, outerPaint = paint, dx = light.x - x, dy = light.y - y
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      g.save()
      g.translate(x, y)
      g.rotate(angle)
      light = { ...outer, x: dx * c + dy * s, y: dy * c - dx * s }
      paint = null
      draw()
      g.restore()
      light = outer
      paint = outerPaint
    },
    // Draws in the frame of a figure that can turn round: `turn` is 1 facing right, -1 facing left.
    flipped(x, y, turn, draw) {
      const outer = light, outerPaint = paint
      g.save()
      g.translate(x, y)
      g.scale(turn, 1)
      light = { ...outer, x: (light.x - x) / turn, y: light.y - y }
      paint = null
      draw()
      g.restore()
      light = outer
      paint = outerPaint
    },
    shape(points) {
      g.fillStyle = INK
      g.beginPath()
      trail(points, true)
      g.fill()
    },
    rect(x, y, w, h) {
      g.fillStyle = INK
      g.fillRect(x, y, w, h)
    },
    disc(x, y, r) {
      g.fillStyle = INK
      g.beginPath()
      g.arc(x, y, r, 0, TAU)
      g.fill()
    },
    line(points, width, color = INK) {
      g.strokeStyle = color
      g.lineWidth = width
      g.beginPath()
      trail(points)
      g.stroke()
    },
    // Thin lines inside a shape, all in one stroke.
    trace(lines, width = 0.013) {
      g.strokeStyle = shine()
      g.lineWidth = width
      g.beginPath()
      for (const points of lines) trail(points)
      g.stroke()
    },
    tracePath(path, width = 0.013, alpha = 1) {
      const outer = g.globalAlpha
      g.globalAlpha = outer * alpha
      g.strokeStyle = shine()
      g.lineWidth = width
      g.stroke(path)
      g.globalAlpha = outer
    },
    // What is drawn here is paler by `share`, as things in the mist are.
    faded(share, draw) {
      const outer = g.globalAlpha
      g.globalAlpha = outer * share
      draw()
      g.globalAlpha = outer
    },
    traceRing(x, y, r, width = 0.012) {
      g.strokeStyle = shine()
      g.lineWidth = width
      g.beginPath()
      g.arc(x, y, r, 0, TAU)
      g.stroke()
    },
    bolts(points, r = 0.015) {
      g.fillStyle = shine()
      g.beginPath()
      for (const [x, y] of points) {
        g.moveTo(x + r, y)
        g.arc(x, y, r, 0, TAU)
      }
      g.fill()
    },
    // The sides of a shape that face the lantern catch its light, the upper ones a little of the sky.
    rim(points, width = 0.02) {
      const area = points.reduce((sum, [x, y], i) => {
        const [x2, y2] = points[(i + 1) % points.length]
        return sum + x * y2 - x2 * y
      }, 0)
      const side = Math.sign(area)
      g.lineWidth = width
      points.forEach(([x, y], i) => {
        const [x2, y2] = points[(i + 1) % points.length]
        const d = Math.hypot(x2 - x, y2 - y) || 1
        const nx = (side * (y2 - y)) / d, ny = (-side * (x2 - x)) / d
        const mx = (x + x2) / 2, my = (y + y2) / 2, lx = light.x - mx, ly = light.y - my
        const facing = (nx * lx + ny * ly) / (Math.hypot(lx, ly) || 1)
        const lit = Math.max(0, facing) * fall(mx, my)
        if (lit > 0.02) pen.line([[x, y], [x2, y2]], width, rgba(light.color, 0.8 * lit))
      })
    },
    rimRound(x, y, r, width = 0.018) {
      const lit = fall(x, y)
      if (lit < 0.03) return
      const to = Math.atan2(light.y - y, light.x - x)
      g.lineWidth = width
      for (const [half, alpha] of [[1.25, 0.2], [0.85, 0.28], [0.45, 0.35]]) {
        g.strokeStyle = rgba(light.color, alpha * lit)
        g.beginPath()
        g.arc(x, y, r - width / 2, to - half, to + half)
        g.stroke()
      }
    },
    // A long upper edge: a breath of the sky everywhere, the lantern where it is near.
    edge(points, width = 0.02) {
      const { x, y, color, reach } = light
      const gradient = g.createRadialGradient(x, y, 0, x, y, reach)
      gradient.addColorStop(0, rgba(color, 0.75))
      gradient.addColorStop(0.45, rgba(blend(color, SKY, 0.5), 0.3))
      gradient.addColorStop(1, rgba(SKY, 0.1))
      g.strokeStyle = gradient
      g.lineWidth = width
      if (points instanceof Path2D) return g.stroke(points)
      g.beginPath()
      trail(points)
      g.stroke()
    },
    wheel(x, y, r, angle, { spokes = 6, rim = 0.17, hub = 0.2, teeth = 0 } = {}) {
      const w = r * rim
      g.strokeStyle = g.fillStyle = INK
      g.lineWidth = w
      g.beginPath()
      g.arc(x, y, r - w / 2, 0, TAU)
      g.stroke()
      g.lineWidth = Math.max(0.016, r * 0.1)
      g.beginPath()
      for (let i = 0; i < spokes; i++) {
        const a = angle + (i * TAU) / spokes
        g.moveTo(x, y)
        g.lineTo(x + Math.cos(a) * (r - w / 2), y + Math.sin(a) * (r - w / 2))
      }
      g.stroke()
      if (teeth) {
        const half = (TAU / teeth) * 0.27, out = r + Math.min(0.06, r * 0.18)
        g.beginPath()
        for (let i = 0; i < teeth; i++) {
          const a = angle + (i * TAU) / teeth
          g.moveTo(x + Math.cos(a - half) * r * 0.97, y + Math.sin(a - half) * r * 0.97)
          g.lineTo(x + Math.cos(a - half * 0.6) * out, y + Math.sin(a - half * 0.6) * out)
          g.lineTo(x + Math.cos(a + half * 0.6) * out, y + Math.sin(a + half * 0.6) * out)
          g.lineTo(x + Math.cos(a + half) * r * 0.97, y + Math.sin(a + half) * r * 0.97)
        }
        g.fill()
      }
      pen.disc(x, y, r * hub)
      pen.traceRing(x, y, r - w * 0.55, 0.01)
      pen.traceRing(x, y, r * hub * 0.55, 0.01)
      pen.rimRound(x, y, r)
    },
    // Links lie in turn flat and on edge; `offset` pulls the chain along itself.
    chain(points, offset = 0, size = 0.1) {
      const pitch = size * 0.8
      let s = mod(offset, pitch * 2) - pitch * 2, flat = true, before = 0
      const faces = new Path2D(), edges = new Path2D()
      for (let i = 1; i < points.length; i++) {
        const [ax, ay] = points[i - 1], [bx, by] = points[i]
        const d = Math.hypot(bx - ax, by - ay) || 1e-6, a = Math.atan2(by - ay, bx - ax)
        for (; s < before + d; s += pitch, flat = !flat) {
          if (s < before) continue
          const k = (s - before) / d, x = ax + (bx - ax) * k, y = ay + (by - ay) * k
          if (flat) {
            faces.moveTo(x + Math.cos(a) * size * 0.56, y + Math.sin(a) * size * 0.56)
            faces.ellipse(x, y, size * 0.56, size * 0.3, a, 0, TAU)
          } else {
            edges.moveTo(x - Math.cos(a) * size * 0.5, y - Math.sin(a) * size * 0.5)
            edges.lineTo(x + Math.cos(a) * size * 0.5, y + Math.sin(a) * size * 0.5)
          }
        }
        before += d
      }
      g.strokeStyle = INK
      g.lineWidth = size * 0.2
      g.stroke(faces)
      g.lineWidth = size * 0.26
      g.stroke(edges)
    },
    // A twisted rope; the marks of the twist run along with it.
    rope(points, width = 0.035, offset = 0) {
      pen.line(points, width)
      g.setLineDash([width * 0.7, width * 0.9])
      g.lineDashOffset = offset
      pen.trace([points], width * 0.45)
      g.setLineDash([])
    },
    coil(x0, y0, x1, y1, r, turns, width = 0.03) {
      const d = Math.hypot(x1 - x0, y1 - y0) || 1e-6, ux = (x1 - x0) / d, uy = (y1 - y0) / d, points = [[x0, y0]]
      for (let i = 1; i < turns * 6; i++) {
        const t = i / (turns * 6), k = Math.sin(t * turns * TAU) * r
        points.push([x0 + (x1 - x0) * t - uy * k, y0 + (y1 - y0) * t + ux * k])
      }
      points.push([x1, y1])
      pen.line(points, width)
      pen.trace([points], width * 0.3)
    },
    // Two rails with a zigzag between them: posts, masts and long beams.
    truss(x0, y0, x1, y1, w, step = w * 1.15) {
      const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, h = w / 2
      const at = (s, side) => [x0 + ux * s - uy * h * side, y0 + uy * s + ux * h * side]
      const count = Math.max(1, Math.round(d / step)), knots = []
      for (let i = 0; i <= count; i++) knots.push(at((i / count) * d, i % 2 ? 1 : -1))
      const bar = Math.max(0.028, w * 0.19)
      for (const side of [-1, 1]) pen.line([at(0, side), at(d, side)], bar)
      pen.line(knots, bar * 0.7)
      pen.line([at(0, -1), at(0, 1)], bar)
      pen.line([at(d, -1), at(d, 1)], bar)
      pen.bolts(knots, bar * 0.28)
      for (const side of [-1, 1]) pen.edge([at(0, side), at(d, side)], 0.008)
    },
    // A wooden board with grain, uneven ends and a nail at each of them.
    board(x, y, w, h, seed = 1) {
      const next = random(Math.round(seed * 97) + 13), jag = () => (next() - 0.5) * Math.min(0.05, h * 0.4)
      const corners = [[x + jag(), y], [x + w + jag(), y], [x + w + jag(), y + h], [x + jag(), y + h]]
      pen.shape(corners)
      const grain = [], lines = Math.min(3, Math.max(1, Math.round(h / 0.045)))
      for (let i = 0; i < lines; i++) {
        const from = next() * 0.3, to = 0.6 + next() * 0.4, line = []
        for (let k = 0; k <= 4; k++) {
          const t = from + ((to - from) * k) / 4
          line.push([x + w * t, y + h * ((i + 0.5) / lines + rough(t * 3 + i, seed) * 0.1)])
        }
        grain.push(line)
      }
      pen.trace(grain, 0.009)
      const inset = Math.min(0.06, w * 0.15)
      pen.bolts([[x + inset, y + h / 2], [x + w - inset, y + h / 2]], Math.min(0.014, h * 0.14))
      pen.rim(corners, 0.014)
    },
    // Letters cut into iron or wood.
    engrave(value, x, y, size) {
      const lit = fall(x, y)
      g.save()
      g.translate(x, y)
      // Letters less than a pixel high get wrong gaps, so the font is set in hundredths of a metre.
      g.scale(0.01, -0.01)
      g.font = `800 ${size * 100}px ${CAST}`
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = rgba(blend(DIM, light.color, lit), 0.4 + 0.4 * lit)
      g.fillText(value, 0, 0)
      g.restore()
    },
  }
  return pen
}
