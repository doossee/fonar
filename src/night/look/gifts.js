import { TAU } from '../units.js'
import { INK, LIGHT, rgba } from './parts.js'
import { follow, pathOf } from './shapes.js'

const PIXELS = 150
const mixColor = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t))
const BLACK = [5, 6, 6]
const breath = (time) => 0.96 + Math.sin(time * 1.4) * 0.04

// The soft light around something that shines, prepared once; `half` is half of the side of the picture in metres.
function glowOf(half, color, blurs, paint) {
  const canvas = document.createElement('canvas'), side = Math.ceil(half * 2 * PIXELS), g = canvas.getContext('2d')
  canvas.width = canvas.height = side
  // The shape is drawn beside the canvas, only its shadow falls on it.
  g.setTransform(PIXELS, 0, 0, PIXELS, -side / 2, side / 2)
  g.shadowColor = rgba(color, 1)
  g.shadowOffsetX = side
  for (const [blur, alpha] of blurs) {
    g.shadowBlur = blur * PIXELS
    g.globalAlpha = alpha
    paint(g)
  }
  return { canvas, half }
}
const shed = (g, { canvas, half }, x, y, size = 1) => g.drawImage(canvas, x - half * size, y - half * size, half * 2 * size, half * 2 * size)

// One claw in its own frame: it hangs on a bolt and its tip points down and to the right.
const curve = ([ax, ay], [bx, by], [cx, cy]) => Array.from({ length: 8 }, (_, i) => {
  const t = i / 7, u = 1 - t
  return [u * u * ax + 2 * u * t * bx + t * t * cx, u * u * ay + 2 * u * t * by + t * t * cy]
})
const CLAW = [...curve([-0.02, 0.004], [-0.082, -0.128], [0.1, -0.176]), ...curve([0.1, -0.176], [0.006, -0.128], [0.02, 0.004])]
const FOLDED = 1.62
const clawGlow = glowOf(0.24, LIGHT.grip, [[0.12, 0.95], [0.04, 0.55]], (g) => g.fill(pathOf([CLAW.map(([x, y]) => [x, y + 0.08])], true)))

// Where the claws stand on a thing that does not have its own ones.
export const strangeClaws = ({ shape, size }) => (shape === 'ball'
  ? Array.from({ length: 11 }, (_, i) => {
      const turn = (i / 11) * TAU, r = size / 2 - 0.1
      return { x: Math.sin(turn) * r, y: -Math.cos(turn) * r, side: i % 2 ? 1 : -1, turn, size: 0.72 }
    })
  : [0.3, 0.72].flatMap((k) => [1, -1].map((side) => ({ x: (side * k * size) / 2, y: 0.095 - size / 2, side, size: 0.62 }))))

const turned = ({ x, y, side, turn = 0, size = 1 }, fold) => {
  const a = turn + side * fold * FOLDED, c = Math.cos(a) * size, s = Math.sin(a) * size
  return ([px, py]) => [x + px * side * c - py * s, y + px * side * s + py * c]
}
// The grip: claws that bite into the ground. `grip` is how much of it is there, `fold` how far the claws are drawn in.
export function drawClaws(pen, places, { grip, fold, near }) {
  const { g } = pen, path = new Path2D(), heads = new Path2D()
  for (const place of places) {
    const at = turned(place, fold), { x, y, size = 1 } = place, r = 0.03 * size
    follow(path, CLAW.map(at), true)
    heads.moveTo(x + r, y)
    heads.arc(x, y, r, 0, TAU)
    g.globalAlpha = grip * (0.5 + near * 0.35)
    shed(g, clawGlow, ...at([0, -0.09]), size)
  }
  g.globalAlpha = 1
  g.fillStyle = grip > 0.02 ? rgba(mixColor(BLACK, LIGHT.grip, grip * (0.7 + near * 0.3)), 1) : INK
  g.fill(path)
  if (grip < 0.98) pen.tracePath(path, 0.007, 0.55 * (1 - grip))
  g.fillStyle = INK
  g.fill(heads)
  pen.tracePath(heads, 0.007, 0.8)
  pen.bolts(places.map(({ x, y }) => [x, y]), 0.009)
}

// The weight: a heavy core. Its light fades from the middle of the thing outwards.
function coreLight(g, radius, power) {
  const paint = g.createRadialGradient(0, 0, 0, 0, 0, radius)
  for (const [stop, alpha] of [[0, 1], [0.25, 0.9], [0.55, 0.52], [0.8, 0.2], [1, 0.04]]) paint.addColorStop(stop, rgba(LIGHT.weight, Math.min(1, alpha * power)))
  return paint
}
const seamGlows = new WeakMap()
function seamGlow({ seams, glowing, open }) {
  let glow = seamGlows.get(seams)
  if (glow) return glow
  glow = glowOf(glowing + 0.08, LIGHT.weight, [[0.2, 0.75], [0.06, 0.6]], (g) => {
    g.lineWidth = 0.022
    if (open) g.fill(seams)
    else g.stroke(seams)
  })
  const g = glow.canvas.getContext('2d'), fade = g.createRadialGradient(0, 0, 0, 0, 0, glowing)
  for (const [stop, alpha] of [[0, 1], [0.35, 0.8], [0.75, 0.25], [1, 0]]) fade.addColorStop(stop, `rgba(0,0,0,${alpha})`)
  g.setTransform(PIXELS, 0, 0, PIXELS, glow.canvas.width / 2, glow.canvas.height / 2)
  g.globalCompositeOperation = 'destination-in'
  g.shadowColor = 'transparent'
  g.globalAlpha = 1
  g.fillStyle = fade
  g.fillRect(-glow.half, -glow.half, glow.half * 2, glow.half * 2)
  seamGlows.set(seams, glow)
  return glow
}
// Light of the core that gets out through the joints or cracks of a closed thing.
export function drawSeams(pen, build, { weight, near }, time) {
  const { g } = pen, { seams, glowing, open } = build, power = weight * breath(time)
  if (open) {
    g.globalAlpha = Math.min(1, weight * 2)
    g.fillStyle = INK
    g.fill(seams)
  }
  g.globalAlpha = power * (0.45 + near * 0.5)
  shed(g, seamGlow(build), 0, 0)
  g.globalAlpha = 1
  g.fillStyle = g.strokeStyle = coreLight(g, glowing, power * (0.75 + near * 0.35))
  g.lineWidth = 0.011
  if (open) g.fill(seams)
  else g.stroke(seams)
}
// The core itself, a rough lump seen through the slits of an open box, which is dark inside as long as it is there.
const LUMP = [[-0.17, -0.14], [-0.05, -0.2], [0.1, -0.18], [0.19, -0.07], [0.17, 0.08], [0.07, 0.18], [-0.07, 0.17], [-0.18, 0.05]]
const EDGES = pathOf([
  [LUMP[7], [-0.07, 0.04], LUMP[6]], [[-0.07, 0.04], [0.04, -0.03], LUMP[4]], [[0.04, -0.03], [0.02, -0.11], LUMP[1]],
  [[0.02, -0.11], LUMP[3]], [LUMP[0], [-0.07, 0.04]],
])
const lump = pathOf([LUMP], true)
export function drawCore(pen, { hollow }, { weight, near }, time) {
  const { g } = pen, power = weight * breath(time), [[x0, y0], , [x1, y1]] = hollow, [w, h] = [x1 - x0, y1 - y0]
  g.globalAlpha = Math.min(1, weight * 1.6)
  g.fillStyle = INK
  g.fillRect(x0, y0, w, h)
  g.globalAlpha = 1
  g.fillStyle = coreLight(g, 0.36, power * (0.5 + near * 0.25))
  g.fillRect(x0, y0, w, h)
  g.fillStyle = coreLight(g, 0.26, power * (0.8 + near * 0.3))
  g.fill(lump)
  g.globalAlpha = 0.5
  g.strokeStyle = INK
  g.lineWidth = 0.009
  g.stroke(EDGES)
  g.globalAlpha = 1
}
