import { G } from '../units.js'
import { pullOf } from '../star.js'
import { mix, smooth } from './ease.js'
import { random, rough } from './parts.js'
import { ARM, COLLAR, MARKS, POLE } from './rig.js'
import { areaOf, follow } from './shapes.js'

// The ice on a pole and on its arm. It is a thin skin that has broken away here and there, thicker where water has run
// together: under the collars and at the lower end. As in `rig.js`, x goes away from the star and y up from it.
const { x: MIDDLE, half: HALF, top: TOP } = POLE
const COLLARED = MARKS.filter(({ whole }) => whole).map(({ y }) => y)

// Where something hangs, down is not quite down: the star pulls it aside. Ice grows along this line.
const plumb = (x, y) => {
  const pull = pullOf(x, y), d = Math.hypot(pull.x, pull.y - G)
  return [pull.x / d, (pull.y - G) / d]
}
// A long thin shape between two lines that lie `from` and `to` beside a way; both are functions of the place on it, 0..1.
function between(steps, at, from, to) {
  const near = [], far = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    near.push(at(t, from(t)))
    far.push(at(t, to(t)))
  }
  return [...near, ...far.reverse()]
}
// `body` is the ice itself, `bright` where it shines on the side of the star, `dim` its other edge, which is darker.
function layers() {
  const paths = { body: new Path2D(), bright: new Path2D(), dim: new Path2D() }
  const add = (name) => (points) => follow(paths[name], areaOf(points) < 0 ? points.toReversed() : points, true)
  return { paths, body: add('body'), bright: add('bright'), dim: add('dim') }
}
function icicle({ body, bright, dim }, x, y, long, w, seed) {
  const [ux, uy] = plumb(x, y), at = (t, side) => [x + ux * long * t + uy * side, y + uy * long * t - ux * side]
  // Wide at the root, then a cone with the little waves in which it has grown, and a round drop at the end.
  const half = (t) => (w / 2) * (0.13 + 0.87 * (1 - t) ** 0.9 + 0.55 * Math.exp((-t * long) / 0.012)) * (1 + 0.07 * Math.sin((t * long) / 0.0035 + seed)) * Math.sqrt(Math.max(0, 1 - t ** 24))
  body(between(18, at, (t) => -half(t), half))
  // Its edges begin below the root, which is hidden in what it hangs on.
  const under = Math.min(0.5, 0.02 / long), below = (t, side) => at(mix(under, 0.97, t), side), lens = (t) => Math.sin(t * Math.PI) ** 0.5, there = (t) => half(mix(under, 0.97, t))
  bright(between(14, below, (t) => there(t) * 0.86, (t) => there(t) * (0.86 - 0.42 * lens(t))))
  dim(between(14, below, (t) => -there(t), (t) => -there(t) * (1 - 0.3 * lens(t))))
}
// A piece of the skin on one side of the pole, from one height to another, `thick` in its middle.
function piece({ body, bright, dim }, side, y0, y1, thick, seed) {
  const long = y1 - y0, at = (t, out) => [MIDDLE + side * (HALF + out), y0 + long * t]
  const out = (t) => thick * smooth((t * long) / 0.05) ** 0.7 * smooth(((1 - t) * long) / 0.09) * (0.72 + 0.28 * rough(t * long * 9, seed))
  const steps = Math.max(8, Math.round(long / 0.015))
  body(between(steps, at, () => -HALF * 0.35, out))
  const rim = side < 0 ? bright : dim
  rim(between(steps, at, (t) => out(t) * 0.35, out))
}
function skin(paths, side, next) {
  let y = 0.2 + next() * 0.1
  for (const stop of [...COLLARED, TOP - 0.05]) {
    while (y < stop - 0.12) {
      const end = Math.min(stop - COLLAR.high / 2, y + 0.12 + next() ** 2 * 0.5)
      piece(paths, side, y, end, 0.004 + next() * 0.005, next() * 9)
      y = end + 0.03 + next() ** 2 * 0.2
    }
    y = Math.max(y, stop + COLLAR.high)
  }
}
// Water that ran down has frozen in the corner under a collar and at the end of the pole, and drops grew out of it.
function clot({ body, bright, dim }, side, top, wide, long, seed) {
  const at = (t, out) => [MIDDLE + side * (HALF + out), top - long * t], out = (t) => wide * (1 - t) ** 2.2 * (1 + 0.2 * rough(t * 3, seed))
  body(between(10, at, () => -HALF * 0.35, out))
  const rim = side < 0 ? bright : dim
  rim(between(10, at, (t) => out(t) * 0.55, out))
}
function cuff(paths, seed) {
  for (const side of [-1, 1]) {
    const at = (t, out) => [MIDDLE + side * out, 0.2 - 0.222 * t]
    const out = (t) => HALF * Math.sqrt(1 - smooth((t - 0.86) / 0.14) * 0.62) + 0.011 * smooth(t / 0.75) * (1 - smooth((t - 0.93) / 0.07)) * (1 + 0.25 * rough(t * 2.4, seed + side))
    paths.body(between(14, at, () => 0, out))
    const rim = side < 0 ? paths.bright : paths.dim
    rim(between(14, at, (t) => mix(HALF, out(t), 0.4), out))
  }
}
function grow(seed) {
  const next = random(seed), layer = layers()
  skin(layer, -1, next)
  skin(layer, 1, next)
  cuff(layer, seed)
  for (const [dx, long, w] of [[-0.006, 0.23, 0.028], [0.014, 0.12, 0.02]]) icicle(layer, MIDDLE + dx, 0.012, long * (0.85 + next() * 0.3), w, next() * 9)
  for (const y of COLLARED) {
    const under = y - COLLAR.high / 2
    for (const side of [-1, 1]) clot(layer, side, under, COLLAR.half - HALF - 0.004, 0.07 + next() * 0.05, next() * 9)
    icicle(layer, MIDDLE - 0.034, under + 0.012, 0.075 + next() * 0.04, 0.014, next() * 9)
  }
  // On the arm they hang in two groups.
  for (const [from, count] of [[4.02, 3], [4.62, 4]]) for (let i = 0; i < count; i++) {
    const long = [0.09, 0.2, 0.06, 0.12][i] * (0.8 + next() * 0.4)
    icicle(layer, from + i * 0.075 + next() * 0.03, ARM.y - 0.042, long, 0.012 + long * 0.06, next() * 9)
  }
  return layer.paths
}
export const ICE = { '-1': grow(5), 1: grow(12) }
// The ice itself lets most of the light through, so it is laid on before the iron and its edges after it.
export function drawIce({ g }, side, light) {
  const { bright, dim } = ICE[side]
  g.fillStyle = 'rgba(16,20,21,0.42)'
  g.fill(dim)
  g.fillStyle = light
  g.fill(bright)
}
