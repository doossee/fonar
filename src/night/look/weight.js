import { STAR } from '../star.js'
import { TAU } from '../units.js'
import { clamp, mix, mod, smooth } from './ease.js'
import { lightIce } from './mast.js'
import { LIGHT, rgba } from './parts.js'
import { pathOf } from './shapes.js'
import { WAY } from './wire.js'

// The weight that a ring has taken goes to the other pole on the upper way: over the star while the hero flies under it, so
// that both arrive together. It is a bead of light with a tail. Places on the way are metres from the left ring.
const METRES = [0]
WAY.slice(1).forEach(([x, y], i) => METRES.push(METRES[i] + Math.hypot(x - WAY[i][0], y - WAY[i][1])))
const LONG = METRES.at(-1), TAIL = 2.8
const BLUE = LIGHT.weight, WHITE = [222, 238, 255]

function placeAt(s) {
  const i = Math.max(1, METRES.findIndex((far) => far >= s - 1e-9)), t = clamp((s - METRES[i - 1]) / (METRES[i] - METRES[i - 1]))
  return [mix(WAY[i - 1][0], WAY[i][0], t), mix(WAY[i - 1][1], WAY[i][1], t)]
}
const stretch = (from, to) => pathOf([[placeAt(from), ...WAY.filter((_, i) => METRES[i] > from && METRES[i] < to), placeAt(to)]])

// How much of the way back to the hero the weight still has after a pole is caught, 1..0.
const rest = ({ state, glow }) => (state === 'flight' || state === 'gone' ? 1 : Math.abs(glow.a - glow.b) / 2)
// Where the bead is and which part of the way its tail covers. Half a turn round the star is the whole way; who misses the
// other pole and comes round to the first one has the weight coming back there too.
function runOf(star) {
  const { flight, last, side, x, y, glow } = star
  if (!glow) return null
  const left = rest(star), start = flight.side, arrived = left < 1 && side !== start
  const turned = arrived ? 1 : mod(Math.atan2(-y, start * x), TAU) / (TAU / 2)
  const far = (half) => (1 - Math.abs(clamp(half, 0, 2) - 1)) * LONG * (last?.why === 'back' && left < 1 ? left : 1)
  const head = far(turned), before = turned - (TAIL / LONG) * left, tail = far(before), turns = turned > 1 && before < 1
  const [from, to] = [Math.min(head, tail), turns ? LONG : Math.max(head, tail)]
  return start < 0 ? { head, from, to } : { head: LONG - head, from: LONG - to, to: LONG - from }
}
// How strongly the ring on a side flares, 0..1: when it takes the weight, when the weight comes near, when it gives it back.
export function flareOf(star, ring) {
  const { state, side, y, time, glow, flight } = star
  if (state === 'slide') return ring === side ? smooth(1 - y / 0.5) * 0.4 : 0
  if (!glow) return 0
  const { head } = runOf(star), comes = smooth(1 - (ring < 0 ? head : LONG - head) / 1.6) * 0.35, left = rest(star)
  if (left < 1) return ring === side ? (0.35 + 0.65 * smooth((1 - left) / 0.3)) * smooth(left / 0.7) : 0
  return ring === flight.side ? Math.max(comes, Math.min(1, 0.4 + time * 9) * Math.exp(-time * 3.2)) : comes
}

function strokes(g, path, list) {
  g.lineJoin = g.lineCap = 'round'
  for (const [width, paint, alpha] of list) {
    g.globalAlpha = alpha
    g.strokeStyle = paint
    g.lineWidth = width
    g.stroke(path)
  }
  g.globalAlpha = 1
  g.lineJoin = 'miter'
  g.lineCap = 'butt'
}
// Light round a place that gets weaker with the distance; the stops are parts of `reach` and strengths.
function round(g, [x, y], reach, color, stops) {
  const paint = g.createRadialGradient(x, y, 0, x, y, reach)
  for (const [t, alpha] of stops) paint.addColorStop(t, rgba(color, alpha))
  return paint
}
const FADING = [[0, 1], [0.25, 0.62], [0.6, 0.2], [1, 0]], NEAR = [[0, 1], [0.15, 0.55], [0.35, 0.14], [0.6, 0]]
function fillRound(g, [x, y], r, paint) {
  g.fillStyle = paint
  g.fillRect(x - r, y - r, r * 2, r * 2)
}
// The light in the mist, behind the masts. `power` is less than 1 when the weight is lost together with the hero.
export function drawWeightGlow(pen, star, power) {
  const run = runOf(star), { g } = pen
  if (!run || power <= 0) return
  pen.frame(STAR.x, STAR.y, 0, () => {
    const at = placeAt(run.head), paint = round(g, at, TAIL, BLUE, FADING)
    if (run.to - run.from > 0.02) strokes(g, stretch(run.from, run.to), [[0.4, 0.035], [0.28, 0.05], [0.18, 0.075], [0.1, 0.13]].map(([width, alpha]) => [width, paint, alpha * power]))
    const mist = power * smooth(rest(star) / 0.4)
    fillRound(g, at, 0.95, round(g, at, 0.95, BLUE, [[0, 0.3 * mist], [0.3, 0.13 * mist], [0.65, 0.035 * mist], [1, 0]]))
  })
}
// The light itself: a line in the iron and in the wire, and what it wakes in the ice of the poles.
export function drawWeight(pen, star, power) {
  const run = runOf(star), { g } = pen
  if (!run || power <= 0) return
  const { head, from, to } = run, at = placeAt(head), side = Math.sign(at[0]) || 1, arrives = smooth(rest(star) / 0.4) * power
  lightIce(pen, side, round(g, [at[0] * side, at[1]], TAIL * 0.6, WHITE, FADING.map(([t, alpha]) => [t, alpha * power])))
  pen.frame(STAR.x, STAR.y, 0, () => {
    if (to - from > 0.02) strokes(g, stretch(from, to), [[0.034, BLUE, NEAR], [0.018, BLUE, FADING], [0.012, WHITE, NEAR]].map(([width, color, stops]) => [width, round(g, at, TAIL, color, stops), power]))
    fillRound(g, at, 0.2, round(g, at, 0.2, BLUE, [[0, arrives], [0.2, 0.85 * arrives], [0.4, 0.3 * arrives], [0.7, 0.07 * arrives], [1, 0]]))
    fillRound(g, at, 0.055, round(g, at, 0.055, WHITE, [[0, arrives], [0.5, arrives], [1, 0]]))
  })
}
