import { number } from '../lessons.js'
import { PLANK, SLOPE } from '../slope.js'
import { clamp, near, smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { drawPlate } from './plate.js'
import { arc, rect } from './shapes.js'
import { grain, hewn, part, stamp, stone, tangent } from './tackle.js'

// The experiment: a plank of two metres whose upper end hangs on a high peg or a low one, and a little cart on it that a weight holds.
// All places are metres from the foot of the post.
const TOP = 1.95, WINCH = PLANK.winch - PLANK.x, HUB = 0.92, REACH = 0.19, DRUM = 0.075
const POST = piece(join(
  timber([0, -0.3], [0, TOP], 0.12, { seed: 41, end: 0.09, knots: 3, wear: 0.05 }),
  strap(-0.07, 0.02, 0.07, 0.11, [[0, 0.065]]), strap(-0.054, TOP - 0.1, 0.054, TOP - 0.02, [[0, TOP - 0.06]]),
  { solids: [stone(-0.14, 0.01, 0.17, 0.11, 13), stone(0.13, 0.01, 0.13, 0.09, 14)] },
))
const CRANK_POST = piece(join(
  timber([0, -0.25], [0, HUB + 0.12], 0.1, { seed: 43, end: 0.085, knots: 1, wear: 0.06 }),
  strap(-0.058, HUB - 0.055, 0.058, HUB + 0.055),
))
// The two pegs, on which the collar of the plank rests in turn.
const PEGS = part(({ rod, rivets }) => [PLANK.low, PLANK.high].forEach((y) => {
  rod([[-0.05, y - 0.075], [0.1, y - 0.075]], 0.032)
  rivets([[0.02, y - 0.075]], 0.008)
}))
const COLLAR = part(({ shape, rod, disc, ring, rivets, line }) => {
  shape(rect(-0.075, -0.06, 0.075, 0.3))
  line([[-0.07, -0.05], [0.07, -0.05]], [[-0.07, 0.29], [0.07, 0.29]])
  rod([[0.05, 0.24], [0.22, 0.24]], 0.024)
  disc(0, 0, 0.045)
  ring(0, 0, 0.026)
  rivets([[-0.045, 0.2], [0.045, 0.2]], 0.008)
})
const BOARD = hewn([-PLANK.long, -0.032], [0, -0.032], 0.064, 0.064, 45)
const WOOD = part(({ shape, line }) => {
  shape(BOARD)
  line(...grain([-PLANK.long + 0.05, -0.032], [-0.05, -0.032], 0.045, 46))
})
const CART = part(({ shape, line, rivets, rod }) => {
  shape([[-0.24, 0.1], [0.24, 0.1], [0.28, 0.3], [-0.28, 0.3]])
  shape(rect(-0.25, 0.075, 0.25, 0.115))
  line([[-0.26, 0.285], [0.26, 0.285]], [[-0.23, 0.115], [0.23, 0.115]])
  rivets([[-0.2, 0.15], [0.2, 0.15]], 0.007)
  rod([[0.2, 0.2], [0.29, 0.2]], 0.022)
})
const STONES = part(({ shape, line }) => {
  for (const [x, y, w, tall, seed] of [[-0.1, 0.33, 0.2, 0.13, 21], [0.09, 0.32, 0.19, 0.12, 22]]) shape(stone(x, y, w, tall, seed))
  line([[-0.12, 0.38], [-0.07, 0.35]], [[0.06, 0.36], [0.12, 0.33]])
})
const WHEEL = { x: 0.22, y: 0.24, r: 0.07 }, AXLE = 0.052, CART_AT = 0.92
const WEIGHT = { half: 0.25, high: 0.25, stem: 0.19, up: 0.04 }
// The lower weight hangs on two rods that run through the upper one, so it leaves the ground only when the plank is high.
const LIFTS = 0.04, LOWER_TOP = WEIGHT.high + LIFTS
const STEM = PLANK.high + WEIGHT.up - LOWER_TOP
const lettersOf = (pen, size) => Math.max(size, 12 / pen.scale())

function drawWeight(pen, x, low, words) {
  const size = lettersOf(pen, 0.18), { half, high } = WEIGHT, a = half, wide = Math.max(a - 0.012, size * 1.25), block = [[x - a, low], [x + a, low], [x + a, low + high * 0.86], [x + a * 0.8, low + high], [x - a * 0.8, low + high], [x - a, low + high * 0.86]]
  pen.shape(block)
  pen.rim(block, 0.012)
  // A plate that has grown on a small screen stays clear of the post.
  drawPlate(pen, size > 0.18 ? Math.max(x, 0.1 + wide) : x, low + high * 0.47, words, { half: wide, high: Math.max(high * 0.78, size), size })
}
function drawWeights(pen, h) {
  const { stem, high, up } = WEIGHT, x = WHEEL.x + WHEEL.r, upper = h - high + up, low = Math.max(0, upper + high - STEM - high), lowTop = low + high
  pen.rope([[x, h + WHEEL.y], [x, upper + high - 0.02]], 0.016)
  for (const side of [-1, 1]) {
    pen.line([[x + side * stem, lowTop - 0.02], [x + side * stem, lowTop + STEM + 0.02]], 0.014)
    pen.rect(x + side * stem - 0.024, lowTop + STEM, 0.048, 0.02)
  }
  drawWeight(pen, x, low, '1 кг')
  drawWeight(pen, x, upper, '1 кг')
}
// Beside the peg that is in use a little flag stands out and tells how high it is; the other one is folded away.
function drawFlag(pen, h) {
  for (const y of [PLANK.low, PLANK.high]) {
    const open = smooth(1 - Math.abs(h - y) / 0.08), size = Math.min(0.24, lettersOf(pen, 0.17)), wide = size * 1.35
    if (!open) continue
    // Larger letters on a small screen stand higher, clear of those on the cart.
    pen.flipped(-0.05, y + 0.27 + (size - 0.17) * 5, open, () => {
      pen.line([[0.05, 0], [-0.08, 0]], 0.02)
      drawPlate(pen, -0.06 - wide, 0.02, `${number(y)} м`, { half: wide, high: size * 1.4, size })
    })
  }
}
const records = new WeakMap()
const recall = (lift, time) => {
  const m = records.get(lift) ?? { time, chock: 0 }, dt = clamp(time - m.time, 0, 0.1), moves = lift.plank.h === lift.plank.goal ? 0 : 1
  records.set(lift, Object.assign(m, { time, chock: near(m.chock, moves, 16, dt) }))
  return m
}
const turnOf = (h) => (h - PLANK.low) / DRUM
const handleOf = (h) => ({ x: WINCH + Math.cos(turnOf(h) - 0.6) * REACH, y: HUB + Math.sin(turnOf(h) - 0.6) * REACH })
export const plankGrip = ({ lift: { plank } }) => {
  const { x, y } = handleOf(plank.h)
  return { x: PLANK.x + x, y: SLOPE.floor + y }
}
export function drawPlank(pen, lift, time) {
  const { h } = lift.plank, angle = Math.asin(h / PLANK.long), c = Math.cos(angle), s = Math.sin(angle), { chock } = recall(lift, time)
  pen.frame(PLANK.x, SLOPE.floor, 0, () => {
    // The rope of the winch goes over the head of the post and holds the collar.
    pen.line([[0.045, TOP + 0.02], [WINCH - DRUM * 0.7, HUB + DRUM * 0.7]], 0.014)
    pen.line([[-0.045, TOP], [-0.045, h + 0.28]], 0.014)
    drawPiece(pen, POST)
    stamp(pen, PEGS)
    pen.wheel(0, TOP + 0.02, 0.05, -turnOf(h) * 1.5, { spokes: 3, rim: 0.3, hub: 0.4 })
    // The cord runs parallel to the plank, so it is hitched to the cart as high as the wheel stands over the boards.
    const over = -s * WHEEL.x + c * WHEEL.y + WHEEL.r, hitch = [-CART_AT + 0.29, over], eye = [hitch[0] * c - over * s, h + hitch[0] * s + over * c]
    const wheel = { x: WHEEL.x, y: h + WHEEL.y, r: WHEEL.r }, { contact } = tangent(eye, wheel, 1)
    drawWeights(pen, h)
    pen.rope([eye, ...arc(wheel.x, wheel.y, wheel.r, contact, 0, 7)], 0.016)
    pen.frame(0, h, 0, () => stamp(pen, COLLAR))
    pen.wheel(wheel.x, wheel.y, wheel.r - 0.008, 0, { spokes: 4, rim: 0.26, hub: 0.3 })
    drawFlag(pen, h)
    pen.frame(0, h, angle, () => {
      stamp(pen, WOOD)
      pen.edge([[-PLANK.long + 0.02, -0.002], [-0.04, -0.002]], 0.01)
      const size = lettersOf(pen, 0.18)
      // Two short feet hold the board with the length over the planks.
      for (const x of [-1.72, -1.48]) pen.line([[x, -0.02], [x, 0.1]], 0.016)
      drawPlate(pen, -1.6, 0.06 + size * 0.62, '2 м', { half: size * 1.05, high: size * 1.25, size })
      pen.frame(-CART_AT, 0, 0, () => {
        for (const x of [-0.15, 0.15]) pen.wheel(x, AXLE, AXLE + 0.012, 0, { spokes: 4, rim: 0.3 })
        stamp(pen, STONES)
        stamp(pen, CART)
        pen.line([[0.27, 0.2], [0.29, over]], 0.02)
        // Its mass stands on a stick over the stones and stays upright.
        pen.frame(0, 0.2, -angle, () => {
          const size = Math.min(0.24, lettersOf(pen, 0.18))
          pen.line([[0, 0], [0, 0.22]], 0.016)
          drawPlate(pen, 0, 0.18 + size * 0.62, '4 кг', { half: size * 1.3, high: size * 1.25, size })
        })
        // While the plank moves a wedge holds the cart.
        if (chock > 0.02) pen.shape([[-0.32, 0], [-0.215, 0], [-0.215, 0.07 * chock]])
      })
    })
    pen.wheel(WINCH, HUB, 0.14, turnOf(h), { spokes: 4, teeth: 12, rim: 0.2 })
    pen.disc(WINCH, HUB, DRUM)
    pen.frame(WINCH, 0, 0, () => drawPiece(pen, CRANK_POST))
    const { x, y } = handleOf(h)
    pen.line([[WINCH, HUB], [x, y]], 0.03)
    pen.disc(WINCH, HUB, 0.034)
    pen.disc(x, y, 0.032)
    pen.rimRound(x, y, 0.032, 0.012)
    pen.bolts([[WINCH, HUB], [x, y]], 0.009)
  })
}
