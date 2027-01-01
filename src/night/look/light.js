import { TAU } from '../units.js'
import { GROUND, BELTS } from '../world.js'
import { rgba } from './parts.js'

const SIZE = 288
// How bright the glow is on the way from the lantern to its edge.
const FADING = [[0, 1], [0.025, 0.72], [0.07, 0.36], [0.2, 0.19], [0.45, 0.085], [0.75, 0.025], [1, 0]]
// The roof, the base and the bars of the lantern itself: direction, half the width, darkness.
const LANTERN = [
  [Math.PI / 2, 0.52, 0.34], [-Math.PI / 2, 0.34, 0.3],
  [0.62, 0.05, 0.16], [Math.PI - 0.62, 0.05, 0.16], [-0.7, 0.05, 0.16], [Math.PI + 0.7, 0.05, 0.16],
]

// The glow of the lantern in the mist. Whatever stands in its way throws a soft shadow through the glow.
export function createLamp() {
  const c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), g = c.getContext('2d')
  let place = null
  const LAND = [...GROUND, ...BELTS].map(({ x0, x1, top }) => ({ x0, x1, points: [[x0, top - 9], [x1, top - 9], [x1, top], [x0, top]] }))

  // Only the sides that face the light matter; the points of an outline go round counter-clockwise.
  function shadow(points, at, radius) {
    points.forEach(([ax, ay], i) => {
      const [bx, by] = points[(i + 1) % points.length]
      if ((by - ay) * (at.x - ax) - (bx - ax) * (at.y - ay) <= 0) return
      const far = ([x, y]) => {
        const k = (radius * 2.4) / Math.max(0.05, Math.hypot(x - at.x, y - at.y))
        return [x + (x - at.x) * k, y + (y - at.y) * k]
      }
      g.moveTo(ax, ay)
      g.lineTo(bx, by)
      g.lineTo(...far([bx, by]))
      g.lineTo(...far([ax, ay]))
      g.closePath()
    })
  }
  return {
    // Works out the glow around `at`; `solid` outlines stop the light, `thin` ones only dim it.
    set(at, { radius, color, power, swing, solid, thin }) {
      const k = SIZE / 2 / radius
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalCompositeOperation = 'copy'
      const glow = g.createRadialGradient(SIZE / 2, SIZE / 2, 0, SIZE / 2, SIZE / 2, SIZE / 2)
      for (const [stop, alpha] of FADING) glow.addColorStop(stop, rgba(color, alpha * power))
      g.fillStyle = glow
      g.fillRect(0, 0, SIZE, SIZE)
      g.globalCompositeOperation = 'destination-out'
      for (const [angle, half, alpha] of LANTERN) {
        g.fillStyle = `rgba(0,0,0,${alpha})`
        g.beginPath()
        g.moveTo(SIZE / 2, SIZE / 2)
        g.arc(SIZE / 2, SIZE / 2, SIZE, angle + swing - half, angle + swing + half)
        g.fill()
      }
      const land = LAND.filter(({ x0, x1 }) => x1 > at.x - radius && x0 < at.x + radius).map(({ points }) => points)
      for (const [dx, dy] of [[0, 0], [0.028, 0.02], [-0.028, 0.012]]) {
        const from = { x: at.x + dx, y: at.y + dy }
        g.setTransform(k, 0, 0, k, SIZE / 2 - at.x * k, SIZE / 2 - at.y * k)
        for (const [list, alpha] of [[land, 0.72], [solid, 0.4], [thin, 0.2]]) {
          g.fillStyle = `rgba(0,0,0,${alpha})`
          g.beginPath()
          for (const points of list) shadow(points, from, radius)
          g.fill()
        }
      }
      place = { x: at.x - radius, y: at.y - radius, size: radius * 2 }
    },
    // Laid behind the figures in full and over them faintly, the glow leaves them black.
    draw(view, strength) {
      view.save()
      view.globalCompositeOperation = 'lighter'
      view.globalAlpha = strength
      view.drawImage(c, place.x, place.y, place.size, place.size)
      view.restore()
    },
  }
}
export const outlineOfThing = ({ shape, size }, { x, y, angle }) => {
  const half = size / 2, [c, s] = [Math.cos(angle), Math.sin(angle)]
  if (shape === 'ball') return Array.from({ length: 12 }, (_, i) => [x + Math.cos((i / 12) * TAU) * half, y + Math.sin((i / 12) * TAU) * half])
  return [[-half, -half], [half, -half], [half, half], [-half, half]].map(([px, py]) => [x + px * c - py * s, y + px * s + py * c])
}
// The outline of a slab at a pose, `half` as wide as it is and `h` high.
export const bar = ({ x, y, angle }, half, h) => outlineOfThing({ shape: 'box', size: 1 }, { x: 0, y: 0, angle: 0 }).map(([px, py]) => {
  const [a, b] = [px * 2 * half, py * h], [c, s] = [Math.cos(angle), Math.sin(angle)]
  return [x + a * c - b * s, y + a * s + b * c]
})
