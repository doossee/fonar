import { DRUM } from '../drum.js'
import { DRUM_FLOOR, UPPER } from '../world.js'
import { shape } from './brush.js'
import { mix, smooth } from './ease.js'
import { canvas, soften, tapered } from './forest.js'
import { along, steps } from './lines.js'
import { random, rough } from './parts.js'
import { LEFT, RIGHT } from './shaft.js'

// What one sees behind the drum: the back wall of its shaft in pale mist, with the marks of the pick and a few old timbers, and
// the sides that lead to it. It is light all over, so that the black irons before it are easy to read.
const DEEP = 1.8
const dark = (a) => `rgba(34,40,39,${a})`
const pale = (a) => `rgba(232,238,235,${a})`
// The brightness of the wall by its height, and how much it hides of the forest: at its upper edge it is lost in the mist.
const LIGHT = [[UPPER, 188, 0], [1.72, 170, 0.55], [1.45, 153, 1], [0.95, 151, 1], [0.3, 163, 1], [-0.1, 170, 1]]

const BACK = { half: DRUM.shaft, top: UPPER + 0.05, low: DRUM_FLOOR - 0.05, sharp: 124 }
// The middle and the foot of the wall lie deepest in the mist.
const seen = (x, y) => mix(0.4, 1, smooth((Math.abs(x) - 0.15) / 0.6)) * mix(0.32, 1, smooth((y - DRUM_FLOOR - 0.05) / 0.9))

// The rock broke off in large planes: the edge of each, and how far its shade goes to the side.
const PLANES = [
  [[-0.46, 1.6], [-0.36, 1.18], 0.36, 0.16], [[0.4, 1.6], [0.25, 1.16], -0.34, 0.13], [[-0.12, 1.12], [-0.27, 0.74], -0.42, 0.15],
  [[0.68, 1.16], [0.57, 0.7], -0.46, 0.15], [[0.02, 0.72], [0.12, 0.26], 0.44, 0.12], [[-0.5, 0.68], [-0.62, 0.22], 0.36, 0.12],
  [[-0.2, 0.24], [-0.1, -0.2], -0.4, 0.09], [[0.52, 0.22], [0.6, -0.22], 0.3, 0.09],
]
function plane(g, [x0, y0], [x1, y1], reach, alpha) {
  const shade = g.createLinearGradient((x0 + x1) / 2, 0, (x0 + x1) / 2 + reach, 0)
  shade.addColorStop(0, dark((alpha / 5) * seen((x0 + x1) / 2, (y0 + y1) / 2)))
  shade.addColorStop(1, dark(0))
  g.fillStyle = shade
  const edge = (t) => [mix(x0, x1, t) + rough(t * 5, y0) * 0.022, mix(y0, y1, t)]
  // It fades out at its two ends.
  for (const cut of steps(0, 0.32, 5)) shape(g, ...steps(cut, 1 - cut, 6).map(edge), [x1 + reach, mix(y1, y0, cut + 0.1)], [x0 + reach, mix(y0, y1, cut + 0.1)])
}
// The shaft went down in stages. Each has left ledges, which are broken and begin and end in the wall.
const LEDGES = [
  [[-0.95, 1.21], [-0.6, 1.19], [-0.52, 1.13], [-0.12, 1.1], [0.06, 1.13]], [[-0.04, 1.2], [0.3, 1.18], [0.38, 1.13], [0.7, 1.16], [0.95, 1.14]],
  [[-0.95, 0.66], [-0.72, 0.69], [-0.4, 0.75], [-0.22, 0.73]], [[-0.34, 0.66], [0.02, 0.69], [0.1, 0.75], [0.42, 0.74]], [[0.3, 0.66], [0.62, 0.7], [0.95, 0.67]],
  [[-0.78, 0.21], [-0.44, 0.24], [-0.36, 0.2], [0.02, 0.22]], [[0.14, 0.28], [0.5, 0.24], [0.9, 0.27]],
]
function ledge(g, points) {
  const length = points.at(-1)[0] - points[0][0], line = steps(0, 1, 26).map((t) => {
    const x = points[0][0] + length * t, [y] = along(points, x)
    return [x, y + rough(x * 7, points[0][1]) * 0.012, Math.sin(Math.PI * t) ** 0.7 * (1 + 0.5 * rough(x * 3.4, points[0][1] * 9))]
  })
  const power = seen(points[0][0] + length / 2, points[0][1])
  for (const [reach, alpha] of [[-0.085, 0.13], [-0.04, 0.16], [0.012, 0]]) {
    g.fillStyle = alpha ? dark(alpha * power) : pale(0.26)
    shape(g, ...line, ...line.map(([x, y, w]) => [x, y + reach * w]).toReversed())
  }
}
function marks(g, next, top, low, lean) {
  for (let x = -0.93; x < 0.93; x += 0.05 + next() * 0.07) {
    if (next() < 0.2) x += 0.08 + next() * 0.2
    const from = top - 0.05 - next() * 0.14, long = (from - low) * (0.25 + next() * 0.5), power = seen(x, from - long / 2), bow = (next() - 0.5) * 0.03
    const line = steps(0, 1, 5).map((t) => [x + lean * long * 0.4 * t + bow * Math.sin(t * Math.PI), from - long * t])
    g.fillStyle = dark((0.14 + next() * 0.12) * power)
    tapered(g, line, 0.006, 0.02)
    g.fillStyle = pale(0.18 * power)
    tapered(g, line.map(([px, py]) => [px - lean * 0.015, py - 0.004]), 0.003, 0.011)
  }
}

// Trunks with the bark cut off hold the edge over the wall: two posts, a beam on them and a strut. The ends, the width there, the
// number of the shape.
const TIMBERS = [
  [[0.84, 1.1], [0.5, 1.66], 0.075, 0.07, 11], [[-0.875, DRUM_FLOOR - 0.04], [-0.835, 1.68], 0.14, 0.1, 3],
  [[0.85, DRUM_FLOOR - 0.04], [0.872, 1.66], 0.105, 0.125, 8], [[-1, 1.73], [1, 1.69], 0.14, 0.115, 5],
]
function timber(g, next, [[ax, ay], [bx, by], w0, w1, seed]) {
  const d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d
  const at = (t, v) => {
    const off = rough(t * d * 1.3, seed) * 0.014 + v * mix(w0, w1, t) * (0.5 + 0.07 * rough(t * d * 5, seed + v * 3))
    return [ax + ux * d * t - uy * off, ay + uy * d * t + ux * off]
  }
  const run = steps(0, 1, 26), band = (from, to) => shape(g, ...run.map((t) => at(t, from)), ...run.map((t) => at(t, to)).toReversed())
  g.fillStyle = 'rgb(122,130,127)'
  band(-1, 1)
  // It is round: both of its edges are darker than the middle.
  for (const side of [-1, 1])
    for (const [from, a] of [[0.35, 0.1], [0.62, 0.13], [0.84, 0.18]]) {
      g.fillStyle = dark(a)
      band(side * from, side)
    }
  for (let i = 0; i < 9; i++) {
    const from = next() * 0.8, to = Math.min(1, from + 0.08 + next() * 0.3), row = next() * 1.3 - 0.65
    g.fillStyle = dark(0.16 + next() * 0.16)
    tapered(g, steps(from, to, 6).map((t) => at(t, row + 0.12 * rough(t * 5, i))), 0.004, 0.008)
  }
  for (let i = 0; i < 2; i++) {
    const [x, y] = at(0.2 + i * 0.4 + next() * 0.2, next() * 0.6 - 0.3)
    g.fillStyle = dark(0.4)
    g.beginPath()
    g.ellipse(x, y, 0.011, 0.02, next() * 3, 0, 7)
    g.fill()
  }
}
function upright(g, from, to, ...stops) {
  const paint = g.createLinearGradient(0, from, 0, to)
  for (const [stop, color] of stops) paint.addColorStop(stop, color)
  return paint
}
const fadeUp = (g, width, from, to) => {
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = upright(g, from, to, [0, dark(1)], [1, dark(0)])
  g.fillRect(-width, DRUM_FLOOR - 1, width * 2, UPPER + 2 - DRUM_FLOOR)
}
function paintBack() {
  const { half, top, low, sharp } = BACK, image = canvas(half * 2 * sharp, (top - low) * sharp), g = image.getContext('2d'), next = random(733)
  g.setTransform(sharp, 0, 0, -sharp, half * sharp, top * sharp)
  for (const each of PLANES) plane(g, ...each)
  for (const [from, to, lean] of [[1.62, 1.16, -1], [1.13, 0.7, 1], [0.66, 0.25, -1], [0.2, DRUM_FLOOR, 1]]) marks(g, next, from, to, lean)
  for (const points of LEDGES) ledge(g, points)
  // Water has come out over one of the ledges.
  g.fillStyle = dark(0.07)
  tapered(g, [[0.4, 0.7], [0.41, 0.4], [0.39, 0.1], [0.42, DRUM_FLOOR]], 0.06, 0.11)
  // The beam throws a shadow on the wall.
  g.fillStyle = upright(g, 1.66, 1.4, [0, dark(0.3)], [0.4, dark(0.14)], [1, dark(0)])
  g.fillRect(-half, 1.4, half * 2, 0.26)
  for (const each of TIMBERS) timber(g, next, each)
  // Their feet stand in the mist.
  g.globalCompositeOperation = 'source-atop'
  g.fillStyle = upright(g, DRUM_FLOOR, 0.75, [0, 'rgba(167,173,171,0.62)'], [0.4, 'rgba(167,173,171,0.36)'], [1, 'rgba(167,173,171,0)'])
  g.fillRect(-half, low, half * 2, top - low)
  fadeUp(g, half, 1.68, top)
  return soften(image, 1.1)
}
// A side of the shaft from the front to the back; it is darkest in front, where it meets the black rock.
function paintSide() {
  const image = canvas(48, 160), g = image.getContext('2d'), across = g.createLinearGradient(0, 0, 1, 0)
  g.setTransform(48, 0, 0, -160 / (UPPER - DRUM_FLOOR), 0, (160 * UPPER) / (UPPER - DRUM_FLOOR))
  for (const [stop, a] of [[0, 0.46], [0.5, 0.26], [1, 0.14]]) across.addColorStop(stop, dark(a))
  g.fillStyle = across
  g.fillRect(0, DRUM_FLOOR, 1, UPPER - DRUM_FLOOR)
  fadeUp(g, 1, 1.45, UPPER)
  return image
}

// Stones on the floor: from the axis of the drum, behind the path, and half their width.
const STONES = [[-0.76, 1.15, 0.055], [-0.64, 1.45, 0.03], [0.77, 0.95, 0.045], [0.68, 1.5, 0.034]]
const STONE = [[-1, 0], [-0.8, 0.5], [-0.25, 0.78], [0.4, 0.62], [0.85, 0.3], [1, 0]]
function drawFloor(g, place) {
  const [, back] = place(0, DRUM_FLOOR, DEEP), [, front] = place(0, DRUM_FLOOR, 0)
  g.fillStyle = upright(g, back, front, [0, dark(0.2)], [0.12, dark(0.1)], [1, dark(0.42)])
  shape(g, place(LEFT, DRUM_FLOOR, DEEP), place(RIGHT, DRUM_FLOOR, DEEP), place(RIGHT, DRUM_FLOOR, 0), place(LEFT, DRUM_FLOOR, 0))
  g.fillStyle = dark(0.46)
  for (const [x, z, r] of STONES) shape(g, ...STONE.map(([u, v]) => place(DRUM.x + x + u * r, DRUM_FLOOR + v * r, z)))
}

// `place` tells where a point of the world is on the screen when it lies so many metres behind the path.
export function createShaft() {
  const back = paintBack(), side = paintSide()
  // It begins a little in the rock, whose face is not even.
  function drawSide(g, place, x, high) {
    const inwards = Math.sign(DRUM.x - x), [front, top] = place(x - inwards * 0.03, UPPER, 0), [corner] = place(x, UPPER, DEEP), wide = corner - front
    if (wide * inwards <= 0) return
    g.save()
    g.transform(Math.sign(wide), 0, 0, 1, front, top)
    g.drawImage(side, 0, 0, Math.abs(wide), high)
    g.restore()
    g.fillStyle = dark(0.16)
    for (const level of [1.18, 0.67]) shape(g, place(x, level, 0), place(x, level, DEEP), place(x, level - 0.03, DEEP), place(x, level - 0.05, 0))
  }
  return function draw(g, place, w) {
    const [left, top] = place(LEFT, UPPER, 0), [right, low] = place(RIGHT, DRUM_FLOOR, 0), high = low - top, margin = high * 0.012
    if (right < 0 || left > w) return
    const [backLeft, backTop] = place(DRUM.x - BACK.half, BACK.top, DEEP), [backRight, backLow] = place(DRUM.x + BACK.half, BACK.low, DEEP)
    g.save()
    g.beginPath()
    g.rect(left - margin, top, right - left + margin * 2, high + margin)
    g.clip()
    g.fillStyle = upright(g, top, low, ...LIGHT.map(([y, v, a]) => [(UPPER - y) / (UPPER - DRUM_FLOOR), `rgba(${v - 3},${v + 3},${v + 1},${a})`]))
    g.fillRect(left - margin, top, right - left + margin * 2, high + margin)
    g.drawImage(back, backLeft, backTop, backRight - backLeft, backLow - backTop)
    drawFloor(g, place)
    for (const x of [LEFT, RIGHT]) drawSide(g, place, x, high)
    g.restore()
  }
}
