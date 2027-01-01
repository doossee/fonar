import { PAIR, SLING, broughtHome, pairAt, shotShare } from '../sling.js'
import { clamp, mix, smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { rect } from './shapes.js'
import { PEBBLE } from './shot.js'
import { stone } from './tackle.js'

// The experiment: a small gutter and an upright pipe with their mouths at one height, a bench at the same height where the slanting pebble
// comes down, and the rope that fires both. Metres from the mouth of the gutter, heights from the ground.
const { high } = PAIR, R = 0.045, PIPE = -1.12, ROPE = SLING.rope - SLING.tries, LANDS = pairAt(9).x
const BENCH = high - R
const SLOPE = Math.atan2(0.6, 0.8), LONG = 1
const STAND = piece(join(
  timber([0.03, -0.14], [0.03, high - 0.09], 0.06, { seed: 211, wear: 0.05 }), timber([-0.42, -0.1], [-0.42, 0.24], 0.055, { seed: 212 }),
  // The bench of sand.
  ...[LANDS - 0.36, LANDS + 0.36].flatMap((x, i) => [timber([x + (i ? 0.05 : -0.05), -0.12], [x, BENCH - 0.05], 0.055, { seed: 213 + i })]),
  timber([LANDS - 0.5, BENCH - 0.045], [LANDS + 0.5, BENCH - 0.045], 0.075, { seed: 215, flat: 1 }), timber([LANDS - 0.38, 0.22], [LANDS + 0.38, 0.22], 0.035, { seed: 216, count: 1 }),
  strap(LANDS - 0.52, BENCH - 0.09, LANDS - 0.46, BENCH + 0.03), strap(LANDS + 0.46, BENCH - 0.09, LANDS + 0.52, BENCH + 0.03),
  // The pipe in its block.
  { solids: [rect(PIPE - 0.075, 0.04, PIPE - 0.052, high - 0.02), rect(PIPE + 0.052, 0.04, PIPE + 0.075, high - 0.02), rect(PIPE - 0.075, 0.04, PIPE + 0.075, 0.4)], lines: [[[PIPE - 0.04, 0.1], [PIPE - 0.04, 0.38]]] },
  strap(PIPE - 0.09, 0.36, PIPE + 0.09, 0.42, [[PIPE, 0.39]]), strap(PIPE - 0.085, high - 0.08, PIPE + 0.085, high - 0.04), strap(PIPE - 0.12, -0.02, PIPE + 0.12, 0.08, [[PIPE - 0.08, 0.03], [PIPE + 0.08, 0.03]]),
  { solids: [stone(PIPE - 0.17, 0.01, 0.13, 0.09, 3), stone(0.16, 0.01, 0.15, 0.1, 7)] },
))
const GUTTER = piece(join(
  timber([-0.02, -R - 0.03], [LONG, -R - 0.03], 0.055, { seed: 217, flat: 1, wear: 0.03, count: 1 }),
  { solids: [rect(-0.05, -R - 0.07, -0.02, 0.07)] }, ...[0.12, 0.92].map((x) => strap(x - 0.02, -R - 0.062, x + 0.02, -R + 0.01, [[x, -R - 0.03]])),
))
const POST = piece(join(
  timber([ROPE + 0.12, -0.25], [ROPE + 0.12, 1.86], 0.075, { seed: 218, end: 0.055, knots: 2, wear: 0.06 }),
  { solids: [rect(ROPE - 0.03, 1.72, ROPE + 0.14, 1.75), [[ROPE + 0.02, 1.72], [ROPE + 0.05, 1.72], [ROPE + 0.12, 1.6], [ROPE + 0.1, 1.58]]] }, strap(ROPE + 0.07, 0.03, ROPE + 0.17, 0.09),
))
const LOW = 1.02
const tugOf = ({ state, time }) => (state === 'shot' || state === 'flies' ? 0.13 * smooth((time + (state === 'flies' ? 0.14 : 0)) / 0.1) : state === 'lies' ? 0.13 * (1 - smooth(time / 0.4)) : 0)
export const fireGrip = ({ slinger: { pair } }) => ({ x: SLING.x + SLING.rope, y: SLING.top - SLING.high + LOW - tugOf(pair) })
const inGutter = (s) => [(s - 1) * 0.8, high + (s - 1) * 0.6]

// The slanting pebble and the one of the pipe.
function placesOf(pair) {
  if (pair.state === 'ready') return [inGutter(0), [PIPE, 0.1]]
  if (pair.state === 'shot') return [inGutter(shotShare(pair)), [PIPE, mix(0.1, high, shotShare(pair))]]
  if (pair.state === 'back') {
    // A thread draws the one over the ground to the gutter and down it, the other sinks into the pipe.
    const t = broughtHome(pair), over = clamp(t / 0.72), down = smooth((t - 0.72) / 0.28)
    return [down > 0 ? inGutter(1 - down) : [LANDS * (1 - smooth(over)), high + 0.3 * Math.sin(Math.PI * smooth(over))], [PIPE, mix(high, 0.1, smooth(t / 0.4))]]
  }
  const { x, y } = pairAt(pair.state === 'flies' ? pair.time : 9)
  return [[x, high + y], [PIPE, high + y]]
}
export function drawPair(pen, { pair }) {
  pen.frame(SLING.tries, -SLING.high, 0, () => {
    const [aside, up] = placesOf(pair), tug = tugOf(pair), fired = pair.state === 'ready' ? 0 : pair.state === 'back' ? 1 - smooth((pair.time - 1) / 0.35) : 1
    pen.frame(...up, 0, () => drawPiece(pen, PEBBLE))
    drawPiece(pen, STAND)
    drawPiece(pen, POST)
    // Two lids: the one of the pipe shuts under the pebble when it has left.
    const shut = pair.state === 'flies' || pair.state === 'lies' ? 1 : pair.state === 'back' ? 1 - smooth(pair.time / 0.25) : 0
    pen.frame(PIPE - 0.075, high - R - 0.012, 1.9 * (1 - shut), () => pen.line([[0, 0], [0.15, 0]], 0.02))
    if (pair.state === 'back') pen.line([[0, high + 0.02], aside], 0.006)
    pen.frame(...aside, aside[0] * -6, () => drawPiece(pen, PEBBLE))
    pen.frame(-0.8, high - 0.6, SLOPE, () => {
      const plate = -0.3 + 0.24 * fired
      pen.coil(-0.32, 0, plate + 0.24, 0, 0.035, 5, 0.011)
      drawPiece(pen, GUTTER)
    })
    // One rope pulls both catches.
    const arm = 1.735, low = LOW - tug - 0.1
    pen.line([[ROPE + 0.02, arm + 0.04], [ROPE + 0.15, arm + 0.02], [PIPE - 0.03, 0.42]], 0.01)
    pen.line([[PIPE + 0.04, 0.4], [-0.84, 0.12]], 0.01)
    pen.wheel(ROPE + 0.02, arm, 0.04, tug * 9, { spokes: 3, rim: 0.3, hub: 0.4 })
    pen.rope([[ROPE - 0.02, arm], [ROPE, low + 0.18]], 0.017)
    pen.shape([[-0.018, 0], [0.018, 0], [0.024, 0.09], [0.014, 0.19], [-0.014, 0.19], [-0.024, 0.09]].map(([a, b]) => [ROPE + a, low + b]))
  })
}
