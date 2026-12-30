import { STAR } from '../star.js'
import { TAU } from '../units.js'
import { smooth } from './ease.js'
import { random, rgba } from './parts.js'

// The light of the fallen star in the mist. It is worked out on a small canvas that lies round the star: whatever stands in
// the way cuts its shadow out of it. All places here are seen from the middle of the star.
const REACH = 8, SIZE = 336, PALE = [238, 243, 241]
// How bright the mist is so far from the star.
const FADING = [[0, 1], [0.45, 1], [0.6, 0.86], [0.85, 0.66], [1.2, 0.51], [1.7, 0.4], [2.4, 0.315], [3.2, 0.26], [4.2, 0.21], [5.4, 0.145], [6.7, 0.07], [8, 0]]
// The night draws in round the star, so that its light can be seen: distance and darkness.
const DUSK = [[0, 0.56], [4.5, 0.54], [6.5, 0.4], [8.5, 0.2], [11, 0]]
const BEAM = [[0.4, 0], [0.55, 0.3], [1.4, 0.2], [3, 0.1], [5.5, 0]]

const round = (g, stops, color) => {
  const reach = stops.at(-1)[0], paint = g.createRadialGradient(0, 0, 0, 0, 0, reach)
  for (const [r, alpha] of stops) paint.addColorStop(r / reach, rgba(color, alpha))
  return paint
}
const sheet = (size) => {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size }), g = c.getContext('2d')
  g.setTransform(size / 2 / REACH, 0, 0, size / 2 / REACH, size / 2, size / 2)
  return { c, g }
}
const lay = (g, { c }) => g.drawImage(c, -REACH, -REACH, REACH * 2, REACH * 2)

// Several points of the light throw several shadows, which makes one with soft edges. They lie evenly on a disc.
const spread = (count, r) => Array.from({ length: count }, (_, i) => [Math.cos(i * 2.4) * r * Math.sqrt((i + 0.5) / count), Math.sin(i * 2.4) * r * Math.sqrt((i + 0.5) / count)])
// The shadow of an outline that goes round counter-clockwise: every side that faces the light is drawn out to the edge.
function throwShadow(g, points, [lx, ly]) {
  points.forEach(([ax, ay], i) => {
    const [bx, by] = points[(i + 1) % points.length]
    if ((by - ay) * (lx - ax) - (bx - ax) * (ly - ay) <= 0) return
    const far = (x, y) => {
      const k = (REACH * 2.2) / Math.max(0.05, Math.hypot(x - lx, y - ly))
      return [x + (x - lx) * k, y + (y - ly) * k]
    }
    g.moveTo(ax, ay)
    g.lineTo(bx, by)
    g.lineTo(...far(bx, by))
    g.lineTo(...far(ax, ay))
    g.closePath()
  })
}
// `ends` is the distance from the star at which the shadow of a small thing has filled up with light again.
function cut(g, { outlines, dark, from, ends }, lights) {
  // So dark is each of the shadows that lie on each other, when all together shall be as dark as `dark`.
  const each = 1 - (1 - dark) ** (1 / lights.length)
  g.fillStyle = `rgba(0,0,0,${each})`
  if (ends) {
    g.fillStyle = g.createRadialGradient(0, 0, from, 0, 0, ends)
    for (const [t, share] of [[0, 1], [0.35, 0.45], [1, 0]]) g.fillStyle.addColorStop(t, `rgba(0,0,0,${each * share})`)
  }
  for (const light of lights) {
    g.beginPath()
    for (const points of outlines) throwShadow(g, points, light)
    g.fill()
  }
}
// The mist is drawn into the star in long wisps. Each is drawn three times, wide and narrow, so that it has soft edges.
function wisps(seed, way) {
  const { c, g } = sheet(224), next = random(seed)
  g.lineCap = 'round'
  for (let i = 0; i < 90; i++) {
    const r0 = 1 + next() * 7, a0 = next() * TAU, long = 0.35 + next() * 1.1, wisp = new Path2D()
    g.strokeStyle = `rgba(0,0,0,${0.02 + next() * 0.036})`
    const wide = r0 * (0.06 + next() * 0.13)
    for (let k = 0; k <= 16; k++) {
      const a = a0 + (way * long * k) / 16, r = r0 * Math.exp((-0.42 * long * k) / 16)
      wisp.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    }
    for (const share of [1.5, 1, 0.5]) {
      g.lineWidth = wide * share
      g.stroke(wisp)
    }
  }
  return { c }
}

// `still` are the shadows of what never moves, each with its outlines and its darkness.
export function createStarlight(still) {
  const calm = sheet(SIZE), now = sheet(SIZE), slow = wisps(31, 1), slower = wisps(32, 1), WIDE = spread(9, 0.17), SOFT = spread(9, 0.36)
  calm.g.fillStyle = round(calm.g, FADING, PALE)
  calm.g.fillRect(-REACH, -REACH, REACH * 2, REACH * 2)
  calm.g.globalCompositeOperation = 'destination-out'
  for (const one of still) cut(calm.g, one, WIDE)
  const beam = round(now.g, BEAM, PALE)
  let dusk = null
  const turned = (g, picture, angle) => {
    g.save()
    g.rotate(angle)
    lay(g, picture)
    g.restore()
  }
  const inPlace = (g, draw) => {
    g.save()
    g.translate(STAR.x, STAR.y)
    draw()
    g.restore()
  }
  return {
    // `moving` are the shadows of what moves right now, like the still ones; `leaks` the places at the edge of the stone
    // where light comes out of a crack: an angle and how strong it is.
    set(time, moving, leaks) {
      const { g } = now
      g.globalCompositeOperation = 'copy'
      lay(g, calm)
      g.globalCompositeOperation = 'source-over'
      g.fillStyle = beam
      for (const { angle, power } of leaks) for (const wide of [0.07, 0.13, 0.21, 0.31]) {
        g.globalAlpha = power * 0.3
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(Math.cos(angle - wide) * REACH, Math.sin(angle - wide) * REACH)
        g.lineTo(Math.cos(angle + wide) * REACH, Math.sin(angle + wide) * REACH)
        g.fill()
      }
      g.globalAlpha = 1
      g.globalCompositeOperation = 'destination-out'
      turned(g, slow, time * 0.035)
      turned(g, slower, time * 0.017 + 2)
      for (const one of moving) cut(g, one, SOFT)
      // So many faint layers lose a little of their colour in every second row when they are rounded: it is laid on anew.
      g.globalCompositeOperation = 'source-in'
      g.fillStyle = rgba(PALE, 1)
      g.fillRect(-REACH, -REACH, REACH * 2, REACH * 2)
    },
    drawDusk(g) {
      inPlace(g, () => {
        g.fillStyle = dusk ??= round(g, DUSK, [7, 9, 10])
        g.fillRect(-11, -11, 22, 22)
      })
    },
    draw(g, strength) {
      g.globalAlpha = strength
      inPlace(g, () => lay(g, now))
      g.globalAlpha = 1
    },
  }
}
// A light at a place, so wide and so strong. Its stops are parts of the reach, how thick it is there and its shade of grey.
function glow(stops) {
  let paint = null
  return (g, { x, y }, reach, strength) => {
    if (!paint) {
      paint = g.createRadialGradient(0, 0, 0, 0, 0, 1)
      for (const [t, alpha, grey = 255] of stops) paint.addColorStop(t, rgba([grey, grey, grey], alpha))
    }
    g.save()
    g.translate(x, y)
    g.scale(reach, reach)
    g.globalAlpha = strength
    g.fillStyle = paint
    g.fillRect(-1, -1, 2, 2)
    g.restore()
  }
}
// The star flares up. The veil hides whoever is in its middle, and it is as bright everywhere as the mist in this light, so
// that it is not seen itself.
export const drawSwell = glow([[0, 1], [0.06, 0.9], [0.13, 0.78], [0.22, 0.63], [0.33, 0.47], [0.45, 0.32], [0.6, 0.18], [0.76, 0.08], [0.9, 0.02], [1, 0]])
export const drawVeil = glow([[0, 1, 255], [0.13, 1, 242], [0.29, 1, 227], [0.44, 0.99, 213], [0.56, 0.88, 203], [0.68, 0.62, 193], [0.8, 0.3, 184], [0.91, 0.08, 176], [1, 0, 170]])

// The outline of the child, so exact as its shadow shows it.
const CHILD = [[0.1, -0.56], [0.17, -0.22], [0.16, 0.1], [0.14, 0.34], [0.12, 0.52], [0, 0.62], [-0.12, 0.52], [-0.14, 0.34], [-0.18, 0.1], [-0.19, -0.22], [-0.1, -0.56]]
export function shadowOfChild({ x, y, angle = 0 }) {
  const c = Math.cos(angle), s = Math.sin(angle), dx = x - STAR.x, dy = y - STAR.y
  return { outlines: [CHILD.map(([u, v]) => [dx + u * c - v * s, dy + u * s + v * c])], dark: 0.74 * smooth((Math.hypot(dx, dy) - 0.7) / 1.2) }
}
