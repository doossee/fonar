import { TAU } from '../units.js'
import { follow } from './shapes.js'

const leaflet = (path, x, y, a, long, wide) => {
  const c = Math.cos(a), s = Math.sin(a)
  path.moveTo(x, y)
  path.quadraticCurveTo(x + c * long * 0.5 - s * wide, y + s * long * 0.5 + c * wide, x + c * long, y + s * long)
  path.quadraticCurveTo(x + c * long * 0.5 + s * wide, y + s * long * 0.5 - c * wide, x, y)
}
// The plants of the path, from their foot at (0, 0): black leaves, stems, pale petals and how far the wind bends them.
// `next` is the stream of chance that each of them takes its shape from.
export function createPlants(next) {
  const pick = (a, b) => a + next() * (b - a)
  return {
    fern(size) {
      const fill = new Path2D(), stems = new Path2D()
      for (let i = 0; i < 7; i++) {
        const side = i % 2 ? 1 : -1, reach = size * pick(0.45, 1.05), rise = size * pick(0.55, 1), points = []
        for (let k = 0; k <= 11; k++) points.push([(side * reach * k) / 11, rise * Math.sin((k / 11) * 2.3)])
        follow(stems, points)
        points.slice(2).forEach(([x, y], k) => {
          const [px, py] = points[k + 1], a = Math.atan2(y - py, x - px), long = size * 0.21 * (1 - k / 12)
          for (const up of [-1, 1]) leaflet(fill, x, y, a + up * 1.05, long, long * 0.2)
        })
      }
      return { fill, stems, give: 0.5 }
    },
    sapling(size) {
      const fill = new Path2D(), stems = new Path2D()
      const grow = (x, y, a, long, depth) => {
        const x2 = x + Math.cos(a) * long, y2 = y + Math.sin(a) * long
        stems.moveTo(x, y)
        stems.quadraticCurveTo(x + Math.cos(a - 0.2) * long * 0.5, y + Math.sin(a - 0.2) * long * 0.5, x2, y2)
        if (!depth) return leaflet(fill, x2, y2, a + pick(-0.6, 0.6), 0.075, 0.022)
        for (const turn of [pick(-0.8, -0.25), pick(0.2, 0.75)]) grow(x2, y2, a + turn, long * pick(0.5, 0.75), depth - 1)
        if (next() < 0.7) leaflet(fill, (x + x2) / 2, (y + y2) / 2, a + pick(-1.4, 1.4), 0.07, 0.02)
      }
      grow(0, 0, Math.PI / 2 + pick(-0.15, 0.15), size * 0.42, 3)
      return { fill, stems, give: 0.32 }
    },
    mushrooms() {
      const fill = new Path2D(), stems = new Path2D()
      for (let i = 0, count = 1 + Math.floor(next() * 3); i < count; i++) {
        const x = pick(-0.09, 0.09), h = pick(0.05, 0.13), r = h * pick(0.42, 0.62)
        follow(fill, [[x - h * 0.09, 0], [x - h * 0.06, h], [x + h * 0.06, h], [x + h * 0.1, 0]], true)
        fill.moveTo(x - r, h * 0.94)
        fill.bezierCurveTo(x - r * 0.9, h * 1.55, x + r * 0.9, h * 1.55, x + r, h * 0.94)
        fill.quadraticCurveTo(x, h * 0.84, x - r, h * 0.94)
      }
      return { fill, stems, give: 0 }
    },
    seeds(size) {
      const fill = new Path2D(), stems = new Path2D()
      for (let i = 0; i < 3; i++) {
        const lean = pick(-0.16, 0.16), h = size * pick(0.7, 1.1), at = (t) => [lean * t * t, h * t]
        stems.moveTo(0, 0)
        stems.quadraticCurveTo(0, h * 0.5, lean, h)
        for (let k = 0; k < 8; k++) {
          const [x, y] = at(0.68 + k * 0.045)
          leaflet(fill, x, y, Math.PI / 2 + (k % 2 ? 0.6 : -0.6) - lean, 0.04, 0.011)
        }
      }
      return { fill, stems, give: 0.7 }
    },
    flower(size) {
      const fill = new Path2D(), stems = new Path2D(), petals = new Path2D()
      for (let i = 0; i < 3; i++) {
        const x = pick(-0.12, 0.12), h = size * pick(0.35, 0.62)
        stems.moveTo(x * 0.3, 0)
        stems.quadraticCurveTo(x * 0.3, h * 0.6, x, h)
        leaflet(fill, x * 0.4, h * 0.3, Math.PI / 2 + (x > 0 ? -0.8 : 0.8), 0.07, 0.014)
        for (let k = 0; k < 5; k++) leaflet(petals, x, h, (k / 5) * TAU + i, 0.026, 0.008)
      }
      return { fill, stems, petals, give: 0.55 }
    },
  }
}
