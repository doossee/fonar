import { CART, railAt } from '../cart.js'
import { DROP } from '../drop.js'
import { number } from '../lessons.js'
import { cart as TASK } from '../tasks/cart.js'
import { join, drawPiece, piece, strap, timber } from './joinery.js'
import { clamp, smooth } from './ease.js'
import { wind } from './parts.js'
import { drawPlate, halfOfPlate } from './plate.js'
import { arc, rect, ring } from './shapes.js'
import { PAINT, drawSign } from './sign.js'
import { drawToothRail } from './toothrail.js'

// What belongs to the numbers of the night on the ground under the overhead rail: the post from which the way is counted, the
// rope of the experiment, the toothed rail in which the shoe stands, and the hook that waits at the end of the way.

// The post of the rope carries the board with the whole way.
const TOP = 2.86, BELL = { y: 1.92, out: 0.15 }, WINCH = { x: 0.1, y: 0.78, r: 0.12 }
const POST = piece(join(
  timber([0, -0.3], [0, TOP], 0.105, { seed: 12, wear: 0.06, end: 0.085, knots: 3 }),
  strap(-0.062, 0.04, 0.062, 0.12, [[0, 0.08]]), strap(-0.056, 2.02, 0.056, 2.09, [[0, 2.055]]),
  // The iron arm with an eye for the rope, and the bearing of the winch.
  { solids: [rect(0, BELL.y - 0.014, BELL.out + 0.02, BELL.y + 0.014), [[0.02, BELL.y - 0.16], [0.05, BELL.y - 0.16], [BELL.out - 0.01, BELL.y], [BELL.out - 0.05, BELL.y]]] },
  { solids: [rect(-0.05, WINCH.y - 0.035, WINCH.x + 0.03, WINCH.y + 0.035)], bolts: [[-0.02, WINCH.y]] },
))
// The place from which everything is counted: a stout block of wood with an iron cap and a ring of white paint.
const START = piece(join(
  timber([0, -0.3], [0, 0.5], 0.15, { seed: 21, wear: 0.05, end: 0.14 }),
  strap(-0.085, 0.42, 0.085, 0.52, [[-0.05, 0.47], [0.05, 0.47]]),
  { solids: [[[-0.075, 0.51], [0.075, 0.51], [0.02, 0.575], [-0.02, 0.575]]] },
))
export const ropeGrip = ({ cart }) => ({ x: railAt(cart, CART.rope) + BELL.out, y: 1.05 - tugOf(cart) })
// The pull at the bell rope: down quickly, up slowly.
const tugOf = ({ state, time }) => (state === 'trial' ? 0.13 * smooth(time / 0.12) * (1 - smooth((time - 0.35) / 0.5)) : 0)

// The tether is paid out in the experiment and draws the gondola back. For the real ride it has been cast off.
function drawTether(pen, cart, x, seat, time) {
  const { state, s } = cart, from = [x + WINCH.x, WINCH.y + WINCH.r - 0.02], tied = state === 'ready' || state === 'trial' || state === 'home'
  if (tied) {
    const to = [seat - CART.half - 0.075, 0.845], long = to[0] - from[0], sag = state === 'home' ? 0.01 : Math.min(0.09, 0.05 * long)
    pen.rope(Array.from({ length: 9 }, (_, i) => [from[0] + (long * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8 - sag * 4 * (i / 8) * (1 - i / 8)]), 0.018, -s)
  } else {
    const side = x + WINCH.x + WINCH.r - 0.015, sway = wind(time, x) * 0.02
    pen.rope([[side, WINCH.y], [side + sway * 0.5, WINCH.y - 0.2], [side + sway, WINCH.y - 0.42]], 0.018)
    pen.line(arc(side + sway, WINCH.y - 0.455, 0.028, 0, Math.PI * 2, 10), 0.014)
  }
  pen.wheel(x + WINCH.x, WINCH.y, WINCH.r, (tied ? -s : 0) / WINCH.r, { spokes: 4, rim: 0.26, hub: 0.26 })
}
export function drawPost(pen, { cart }, seat, time) {
  const zero = railAt(cart, 0), x = railAt(cart, CART.rope)
  if (!pen.sees(x - 1.5, seat)) return
  pen.frame(zero, 0, 0, () => {
    drawPiece(pen, START)
    pen.line([[-0.072, 0.35], [0.074, 0.352]], 0.05, PAINT)
  })
  drawTether(pen, cart, x, seat, time)
  pen.frame(x, 0, 0, () => drawPiece(pen, POST))
  const grip = ropeGrip({ cart }), low = grip.y - 0.1
  pen.rope([[grip.x, BELL.y], [grip.x, low + 0.18]], 0.018)
  pen.shape([[grip.x - 0.018, low], [grip.x + 0.018, low], [grip.x + 0.024, low + 0.09], [grip.x + 0.014, low + 0.19], [grip.x - 0.014, low + 0.19], [grip.x - 0.024, low + 0.09]])
  pen.trace([[[grip.x - 0.012, low + 0.05], [grip.x + 0.013, low + 0.055]], [[grip.x - 0.013, low + 0.13], [grip.x + 0.013, low + 0.135]]], 0.008)
  drawSign(pen, x, 0, ['весь путь', `${number(cart.q.D)} м`], { seed: 3, size: 0.22, middle: 2.62 })
}

export function drawRack(pen, { cart }) {
  const { from, to, step } = TASK.dial
  drawToothRail(pen, railAt(cart, 0), 0, { from, to: to(cart.q), step })
}

// The hook waits on its chain above the eye of the gondola, and drops into it when the gondola has stopped right under it.
export const EYE = { bar: 2.2, y: 2.285, r: 0.052 }
export const HOOK = piece({
  solids: [
    [[-0.022, 0.16], [0.022, 0.16], [0.03, 0.24], [0.018, 0.31], [-0.018, 0.31], [-0.03, 0.24]],
    [...arc(0, 0.075, 0.085, 2.2, 6.6, 14), ...arc(0.004, 0.08, 0.046, 6.4, 2.2, 14)],
    [[-0.07, 0.115], [-0.03, 0.105], [0.02, 0.17], [-0.018, 0.18]],
  ],
  lines: [[[0, 0.2], [0, 0.29]]], bolts: [[0, 0.27, 0.022]],
}, false)
export function drawHook(pen, down) {
  const x = CART.x + CART.hook, low = 2.62 - 0.335 * clamp(down, 0, 1.2)
  pen.chain([[x, CART.railY - 0.07], [x, low + 0.3]], -low, 0.075)
  pen.shape([[x - 0.05, CART.railY - 0.04], [x + 0.05, CART.railY - 0.04], [x + 0.03, CART.railY - 0.17], [x - 0.03, CART.railY - 0.17]])
  pen.wheel(x, CART.railY - 0.13, 0.055, low * 8, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.frame(x, low, 0, () => drawPiece(pen, HOOK))
}

// The board that waits upright on the edge of the ledge: `down` goes to 1 when it lies across the gap.
const { long: LONG, h: THICK } = CART.gangway
const BOARD = piece(join(
  timber([-LONG, THICK / 2], [0, THICK / 2], THICK, { seed: 34, wear: 0.05, flat: -1, count: 1 }),
  strap(-LONG + 0.05, -0.004, -LONG + 0.1, THICK + 0.004), strap(-0.16, -0.004, 0, THICK + 0.004, [[-0.12, THICK / 2], [-0.05, THICK / 2]]),
))
const HINGE = piece({ solids: [rect(-0.02, -0.075, 0.02, 0.09), ring(-0.012, THICK / 2, 0.034, 14)], bolts: [[-0.012, THICK / 2, 0.02], [0, -0.055]] })
export function drawGangway(pen, down) {
  pen.frame(DROP.ledge, CART.top, 0, () => {
    pen.frame(0, 0, (down - 1) * (Math.PI / 2 - 0.03), () => drawPiece(pen, BOARD))
    drawPiece(pen, HINGE)
  })
}

// The number of the brake is painted on the shoe itself, over the block of wood.
const SHOE_PLATE = { size: CART.paint }
export const halfOfShoePlate = (scale) => halfOfPlate(scale, SHOE_PLATE)
export function drawShoePlate(pen, { sim, poses }) {
  const { cart } = sim, { x, y } = poses.get(sim.things.find(({ id }) => id === 'shoe').body)
  if (pen.sees(x - 1, x + 1)) drawPlate(pen, x, y - 0.03, `${number(cart.q.b)} м/с²`, SHOE_PLATE)
}
