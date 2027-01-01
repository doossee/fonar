import { DROP, STONE_FALL } from '../drop.js'
import { number } from '../lessons.js'
import { STONE } from '../tasks/drop.js'
import { G } from '../units.js'
import { UPPER } from '../world.js'
import { ARM as ARM_OF_CORD, cordPost, drawCordPost as drawPost, postGrip } from './cordpost.js'
import { clamp, smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { PAINT, drawSign } from './sign.js'
import { arc, rect, ring } from './shapes.js'
import { stone } from './tackle.js'

// The mast with the weight and the mast of the experiment. All places are metres from the foot of the mast.
const MAST = { x: 0.36, top: 6.7, sign: 3.5 }, OUT = 1.06
// The arm sits so far above the lower edge of the weight.
const ARM = 0.66
const POST = piece(join(
  timber([0, -0.3], [0, MAST.top], 0.15, { seed: 8, wear: 0.05, end: 0.1, knots: 7, count: 3 }),
  strap(-0.088, 0.02, 0.088, 0.16, [[-0.04, 0.09], [0.04, 0.09]]), strap(-0.062, MAST.top - 0.12, 0.062, MAST.top - 0.02, [[0, MAST.top - 0.07]]),
  // Wedges and stones hold its foot.
  { solids: [stone(-0.17, 0.02, 0.2, 0.13, 3), stone(0.18, 0.02, 0.24, 0.17, 5), stone(0.34, 0, 0.13, 0.09, 6)] },
  // The bracket for the board with the height.
  { solids: [rect(0.03, MAST.sign - 0.018, OUT - MAST.x + 0.3, MAST.sign + 0.018), [[0.04, MAST.sign + 0.36], [0.075, MAST.sign + 0.36], [OUT - MAST.x + 0.24, MAST.sign], [OUT - MAST.x + 0.2, MAST.sign]]] },
  strap(-0.082, MAST.sign - 0.05, 0.082, MAST.sign + 0.05, [[-0.04, MAST.sign], [0.04, MAST.sign]]),
))
// The arm is moved along the mast from night to night. Its collar is wedged tight.
const JIB = piece(join(
  timber([0.52, 0], [-0.16, 0], 0.09, { seed: 14, end: 0.075, wear: 0.04 }),
  timber([0.31, -0.4], [0.06, -0.03], 0.055, { seed: 15, wear: 0.04 }),
  strap(0.27, -0.45, 0.45, -0.38, [[0.31, -0.415], [0.41, -0.415]]), strap(0.265, -0.062, 0.455, 0.062, [[0.3, 0.03], [0.42, 0.03], [0.3, -0.03], [0.42, -0.03]]),
  { solids: [rect(-0.032, -0.075, 0.032, 0.056)], bolts: [[0, 0.02], [0, -0.02]] },
))
const BOB = piece(join(
  { solids: [ring(0, 0.268, 0.044, 16), [[-0.02, 0.18], [0.02, 0.18], [0.014, 0.235], [-0.014, 0.235]]] },
  {
    solids: [[[-0.045, 0], [0.045, 0], [0.07, 0.03], [0.07, 0.13], [0.05, 0.175], [0.024, 0.2], [-0.024, 0.2], [-0.05, 0.175], [-0.07, 0.13], [-0.07, 0.03]]],
    lines: [[[-0.066, 0.036], [0.066, 0.036]], [[-0.066, 0.124], [0.066, 0.124]], ring(0, 0.268, 0.025, 12)],
  },
))
// Two jaws hold the ring of the weight; `open` goes from 0 to 1.
function drawLatch(pen, open) {
  pen.line([[0, ARM - 0.05], [0, 0.42]], 0.024)
  for (const side of [-1, 1]) pen.frame(0, 0.42, side * open * 0.75, () => {
    pen.line([[side * 0.01, 0.02], [side * 0.036, -0.04], [side * 0.03, -0.11], [-side * 0.012, -0.13]], 0.02)
  })
  pen.disc(0, 0.42, 0.028)
  pen.bolts([[0, 0.42]], 0.009)
}
// The height is marked on the mast in white paint, from the edge of the box on the wagon up to the edge of the weight.
function drawMeasure(pen, h) {
  const { x } = MAST, low = DROP.hopper, high = low + h, w = 0.02
  for (const y of [low, high]) {
    pen.line([[x - 0.05, y], [0.12, y]], 0.03)
    pen.line([[x + 0.055, y], [0.13, y]], 0.018, PAINT)
  }
  pen.line([[x, low + 0.03], [x, high - 0.03]], 0.014, PAINT)
  for (const [y, way] of [[low + 0.012, 1], [high - 0.012, -1]]) pen.line([[x - w * 1.6, y + way * 0.09], [x, y], [x + w * 1.6, y + way * 0.09]], 0.014, PAINT)
}
// How deep the caught weight has gone down into the box of the wagon.
const DEEP = 0.135
function sunkOf({ q, weight, freed, time }) {
  if (weight.state !== 'caught') return 0
  if (freed === null) return DEEP
  const t = time - freed - Math.sqrt((2 * q.h) / G)
  return DEEP * (t < 0.03 ? clamp(t / 0.03) : 1 - 0.3 * Math.exp(-(t - 0.03) * 16) * Math.abs(Math.sin((t - 0.03) * 32)))
}
export function drawDropWeight(pen, { weight, ...drop }) {
  pen.frame(DROP.x + weight.x, UPPER + DROP.hopper + weight.y - sunkOf({ weight, ...drop }), 0, () => drawPiece(pen, BOB))
}
export function drawDropMast(pen, { q, weight }, open) {
  pen.frame(DROP.x, UPPER, 0, () => {
    const y = DROP.hopper + q.h
    pen.frame(MAST.x, 0, 0, () => drawPiece(pen, POST))
    drawMeasure(pen, q.h)
    pen.frame(0, y + ARM, 0, () => drawPiece(pen, JIB))
    // The wire of the peg comes up along the mast and goes over a small wheel to the latch.
    pen.line([[MAST.x - 0.1, 0.9], [MAST.x - 0.1, y + ARM + 0.09], [0.02, y + ARM + 0.09], [0, y + 0.46]], 0.011)
    pen.wheel(MAST.x - 0.14, y + ARM + 0.05, 0.045, open * 2, { spokes: 3, rim: 0.3, hub: 0.4 })
    pen.frame(0, y, 0, () => drawLatch(pen, weight.state === 'hangs' ? 0 : open))
    for (const x of [OUT - 0.3, OUT + 0.3]) pen.chain([[x, MAST.sign - 0.02], [x, MAST.sign - 0.13]], 0, 0.045)
    drawSign(pen, OUT, MAST.sign - 0.1, ['высота', `${number(q.h)} м`], { seed: 9, size: 0.22 })
  })
}

// The post of the cord. The cord arms the peg by a wire that goes along to the mast.
const CORD_POST = cordPost({ seed: 26 })
export const cordGrip = (pulled) => postGrip(DROP.x + DROP.cord, UPPER, pulled)
export function drawCordPost(pen, pulled, time) {
  pen.frame(DROP.x + DROP.cord, UPPER, 0, () => {
    pen.line([[ARM_OF_CORD.x, ARM_OF_CORD.y + 0.03], [0, ARM_OF_CORD.y + 0.09], [MAST.x + 0.08 - DROP.cord, 1.42 - pulled * 0.03]], 0.011)
    drawPost(pen, CORD_POST, DROP.x + DROP.cord, pulled, time)
  })
}

// The experiment: a stone and a pebble hang on one bar, and one pull at the rope lets both go.
const TRY = { x: 0.3, arm: 0.42, rope: 0.52 }
const HIGH = STONE_FALL
const TRY_POST = piece(join(
  timber([0, -0.3], [0, HIGH + 0.75], 0.11, { seed: 19, end: 0.08, knots: 6, wear: 0.06 }),
  strap(-0.066, 0.02, 0.066, 0.11, [[0, 0.065]]), { solids: [stone(0.14, 0.01, 0.17, 0.12, 8), stone(-0.13, 0.01, 0.14, 0.09, 4)] },
  timber([TRY.rope - TRY.x + 0.06, HIGH + TRY.arm], [-0.66, HIGH + TRY.arm], 0.075, { seed: 20, end: 0.06 }),
  strap(-0.07, HIGH + TRY.arm - 0.055, 0.07, HIGH + TRY.arm + 0.055, [[-0.03, HIGH + TRY.arm], [0.03, HIGH + TRY.arm]]),
))
const BOULDER = piece({ solids: [stone(0, 0.15, 0.31, 0.31, 7)], lines: [[[-0.09, 0.22], [-0.02, 0.16], [0.07, 0.19]], [[-0.02, 0.16], [-0.04, 0.07]], [[0.05, 0.08], [0.1, 0.12]]] })
const PEBBLE = piece({ solids: [stone(0, 0.05, 0.105, 0.1, 9)] })
const PAIR = [[0, BOULDER, 0.29], [-0.27, PEBBLE, 0.095]]
export const stoneGrip = ({ drop: { stone: rock } }) => ({ x: DROP.x + DROP.stone + TRY.rope, y: UPPER + 1.02 - tugOf(rock) })
const tugOf = ({ state, time }) => (state === 'falls' ? 0.13 * smooth(time / 0.1) * (1 - smooth((time - 0.4) / 0.4)) : 0)
export function drawStoneMast(pen, { stone: rock }) {
  pen.frame(DROP.x + DROP.stone, UPPER, 0, () => {
    const beam = HIGH + TRY.arm, y = HIGH - rock.way, held = rock.state === 'ready' || rock.state === 'rises'
    pen.frame(TRY.x, 0, 0, () => {
      drawPiece(pen, TRY_POST)
      for (const { way } of STONE.slice(0, 1)) pen.line([[-0.052, HIGH - way], [0.052, HIGH - way]], 0.026, PAINT)
    })
    // The bar with both hooks tips when the rope is pulled.
    const tip = held ? 0 : 0.16
    for (const [x, build, top] of PAIR) {
      pen.line([[x, beam - 0.03], [x - tip * 0.3, beam - 0.12]], 0.022)
      pen.line(arc(x - tip * 0.3, beam - 0.145, 0.024, 1.8, 5.6 - tip * 6, 7), 0.013)
      if (held) pen.line([[x, beam - 0.16], [x, y + top]], 0.011)
      pen.frame(x, y, 0, () => drawPiece(pen, build))
    }
    const low = 1.02 - tugOf(rock) - 0.1
    pen.wheel(TRY.rope, beam - 0.02, 0.05, tugOf(rock) * 9, { spokes: 3, rim: 0.3, hub: 0.4 })
    pen.line([[TRY.rope - 0.03, beam + 0.03], [-0.3, beam + 0.03]], 0.011)
    pen.rope([[TRY.rope + 0.03, beam - 0.02], [TRY.rope, low + 0.18]], 0.017)
    pen.shape([[-0.018, 0], [0.018, 0], [0.024, 0.09], [0.014, 0.19], [-0.014, 0.19], [-0.024, 0.09]].map(([a, b]) => [TRY.rope + a, low + b]))
    pen.trace([[[TRY.rope - 0.012, low + 0.05], [TRY.rope + 0.013, low + 0.055]], [[TRY.rope - 0.013, low + 0.13], [TRY.rope + 0.013, low + 0.135]]], 0.008)
  })
}
