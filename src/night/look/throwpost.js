import { PEBBLES, THROW, broughtBack, pebblesAt } from '../throw.js'
import { clamp, smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { rect } from './shapes.js'
import { PEBBLE } from './shot.js'
import { PAINT } from './sign.js'
import { stone } from './tackle.js'

// The post of the experiment. Metres from its foot. Both pebbles leave at `START.x`: one lies on a flap, the other waits before a spring.
export const START = { x: 0.46 }
const { high } = PEBBLES, BENCH = high - 0.075
const POST = piece(join(
  timber([0, -0.28], [0, high + 0.62], 0.1, { seed: 151, end: 0.075, knots: 3, wear: 0.06 }), strap(-0.058, 0.02, 0.058, 0.1, [[0, 0.06]]),
  { solids: [stone(0.13, 0.01, 0.16, 0.11, 8), stone(-0.12, 0.01, 0.14, 0.09, 4)] },
  timber([-0.12, BENCH - 0.03], [START.x - 0.07, BENCH - 0.03], 0.05, { seed: 152, wear: 0.03 }), timber([0.03, high - 0.42], [0.3, BENCH - 0.04], 0.04, { seed: 153, count: 1 }),
  strap(-0.062, BENCH - 0.065, 0.062, BENCH + 0.005, [[0, BENCH - 0.03]]),
  // The arm for the rope.
  { solids: [rect(-0.36, high + 0.48, 0.02, high + 0.52), [[-0.24, high + 0.48], [-0.2, high + 0.48], [-0.02, high + 0.32], [-0.05, high + 0.3]]] },
))
const BARREL = piece({ solids: [rect(0.06, high - 0.03, 0.085, high + 0.05), rect(START.x - 0.12, high - 0.03, START.x - 0.1, high + 0.05), rect(0.06, high + 0.04, START.x - 0.1, high + 0.055)] })
const ROPE = { x: -0.32, low: 1.0 }
const tugOf = ({ state, time }) => (state === 'falls' ? 0.13 * smooth(time / 0.08) : state === 'lies' ? 0.13 * (1 - smooth(time / 0.4)) : 0)
export const tossGrip = ({ thrower: { pebbles } }) => ({ x: THROW.edge + THROW.tries + ROPE.x, y: THROW.top - 0.9 + ROPE.low - tugOf(pebbles) })

function placesOf(pebbles) {
  if (pebbles.state === 'falls') {
    const { x, y } = pebblesAt(pebbles.time)
    return [[START.x, y], [START.x + x, y]]
  }
  const back = broughtBack(pebbles), far = pebblesAt(9).x, along = clamp(back / 0.55), up = high * smooth((back - 0.5) / 0.5)
  return [[START.x, up], [START.x + far * (1 - smooth(along)), up]]
}
export function drawTossPost(pen, { pebbles }) {
  pen.frame(THROW.tries, -0.9, 0, () => {
    const shot = pebbles.state === 'falls' || pebbles.state === 'lies' ? 1 : pebbles.state === 'back' ? 1 - smooth((pebbles.time - 0.7) / 0.5) : 0
    drawPiece(pen, POST)
    // The rod of the spring pushes one pebble and tips the flap under the other.
    const end = 0.17 + 0.17 * shot
    pen.coil(0.085, high + 0.005, end, high + 0.005, 0.03, 6, 0.012)
    pen.line([[end, high + 0.005], [START.x - 0.05 + 0.04 * shot, high + 0.005]], 0.022)
    drawPiece(pen, BARREL)
    pen.frame(START.x - 0.07, BENCH - 0.01, -1.4 * shot, () => pen.line([[0, 0], [0.12, 0]], 0.018))
    pen.bolts([[START.x - 0.07, BENCH - 0.01]], 0.01)
    const at = placesOf(pebbles)
    // Threads bring the pebbles back.
    if (pebbles.state === 'back') for (const [x, y] of at) pen.line([[START.x - 0.02, high], [x, y + 0.045]], 0.006)
    at.forEach(([x, y], i) => pen.frame(x, Math.max(y, 0.04) + (i && pebbles.state === 'ready' ? 0.02 : 0), i ? -x * 3 : 0, () => drawPiece(pen, PEBBLE)))
    pen.line([[-0.05, high], [0.05, high]], 0.018, PAINT)
    const low = ROPE.low - tugOf(pebbles) - 0.1, arm = high + 0.5
    pen.wheel(ROPE.x, arm, 0.045, tugOf(pebbles) * 9, { spokes: 3, rim: 0.3, hub: 0.4 })
    pen.line([[ROPE.x + 0.03, arm + 0.045], [0.1, arm + 0.04], [0.1, high + 0.05]], 0.011)
    pen.rope([[ROPE.x - 0.02, arm], [ROPE.x, low + 0.18]], 0.017)
    pen.shape([[-0.018, 0], [0.018, 0], [0.024, 0.09], [0.014, 0.19], [-0.014, 0.19], [-0.024, 0.09]].map(([a, b]) => [ROPE.x + a, low + b]))
  })
}
