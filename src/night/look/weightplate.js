import { IRONS } from '../tasks/irons.js'
import { WEIGHT } from '../weight.js'
import { clamp, smooth } from './ease.js'
import { ironSize } from './irons.js'
import { drawPiece, drawSpring, join, nut, piece, plankEnds, strap, timber } from './joinery.js'
import { rect } from './shapes.js'
import { drawSign } from './sign.js'
import { SPRING_FOOT } from './weightshaft.js'

// The plate on its spring, the bar with the irons under it and the footboard over the shaft. All places are metres from the middle of
// the unloaded plate and from the ground.
const { half: HALF, shaft: SHAFT, bar: BAR } = WEIGHT, CHAIN = 0.6
export const ROPE_AT = 0.98
const PLATE = piece(join(
  timber([-HALF, -0.055], [HALF, -0.055], 0.11, { seed: 31, wear: 0.04, count: 3, flat: 1 }),
  ...[-1, 1].map((side) => strap(side * (HALF - 0.05) - 0.045, -0.118, side * (HALF - 0.05) + 0.045, 0.004, [[side * (HALF - 0.05), -0.03], [side * (HALF - 0.05), -0.085]])),
  // Two wedges keep the boulder in the middle.
  ...[-1, 1].map((side) => ({ solids: [[[side * 0.24, 0], [side * 0.5, 0], [side * 0.5, 0.15], [side * 0.43, 0.15]]], lines: [[[side * 0.3, 0.02], [side * 0.45, 0.12]]], bolts: [[side * 0.46, 0.04]] })),
  { solids: [rect(-0.3, -0.17, 0.3, -0.11), rect(-0.2, -0.2, 0.2, -0.17)], lines: [[[-0.28, -0.125], [0.28, -0.125]]], bolts: [[-0.26, -0.145], [0.26, -0.145]] },
  // The arm for the rope of the dial, and the eyes for the chains.
  { solids: [rect(HALF - 0.02, -0.075, ROPE_AT + 0.03, -0.035)], bolts: [[ROPE_AT, -0.055]] },
  ...[-1, 1].map((side) => nut(side * CHAIN, -0.115, -1)),
))

// Three irons hang on each side of the spring. Each has a hook of its own, so that none moves when another one comes.
const SLOTS = (() => {
  const slots = new Map(), gap = 0.045
  for (const [side, order] of [[-1, [16, 8, 32]], [1, [4, 64, 2]]]) {
    let at = 0.33
    for (const kg of order) {
      const { half } = ironSize(kg)
      slots.set(kg, side * (at + half))
      at += 2 * half + gap
    }
  }
  return slots
})()
const END = 1.03
const HANGER = piece(join(
  timber([-END, 0], [END, 0], 0.085, { seed: 37, wear: 0.05, count: 2, flat: -1 }),
  strap(-END - 0.01, -0.05, -END + 0.06, 0.05, [[-END + 0.025, 0]]), strap(END - 0.06, -0.05, END + 0.01, 0.05, [[END - 0.025, 0]]),
  ...[-1, 1].map((side) => strap(side * CHAIN - 0.03, -0.05, side * CHAIN + 0.03, 0.055, [[side * CHAIN, 0]])),
  // An iron ring lets the spring through.
  { solids: [rect(-0.31, -0.03, 0.31, 0.03)], lines: [[[-0.3, 0.018], [0.3, 0.018]]], bolts: [[-0.29, 0], [0.29, 0]] },
))
const HOOK = -0.1
export const barLevel = ({ state, plate, fall, q }) => -BAR - (state === 'waits' ? 0 : fall + Math.max(0, plate.at - q.x))
export const slotAt = (kg, level) => ({ x: SLOTS.get(kg), y: level + HOOK })

// A chain that is longer than its way hangs in a bow.
function drawChain(pen, x, top, low, out) {
  const way = top - low, slack = Math.max(0, BAR - 0.13 - 0.05 - way), bow = Math.sqrt((3 * way * slack) / 8)
  pen.chain(Array.from({ length: 13 }, (_, i) => [x + out * bow * Math.sin((i / 12) * Math.PI), top - (way * i) / 12]), 0, 0.066)
}
// The catch that holds an end of the bar: a pawl on the wall, `open` goes from 0 to 1.
function drawCatch(pen, side, open) {
  const x = side * (SHAFT - 0.08), y = -BAR - 0.13
  pen.frame(x, y, side * open * 1.25, () => {
    pen.shape([[side * 0.05, -0.05], [side * 0.05, 0.03], [-side * 0.05, 0.08], [-side * 0.17, 0.088], [-side * 0.175, 0.06], [-side * 0.06, -0.03]])
    pen.trace([[[side * 0.02, 0.02], [-side * 0.05, 0.062], [-side * 0.16, 0.072]]], 0.008)
    pen.disc(0, 0, 0.042)
    pen.bolts([[0, 0]], 0.014)
  })
}
export function drawPlateAndBar(pen, { weight, open, swing }) {
  const { plate, q } = weight, level = -plate.at, bar = barLevel(weight)
  drawSign(pen, 0, 0, [`${q.k} Н/м`], { size: 0.2, seed: 17, middle: -WEIGHT.deep + 0.17 })
  pen.frame(0, SPRING_FOOT, Math.PI / 2, () => drawSpring(pen, 0, level - 0.2 - SPRING_FOOT, 0, 0.23, 12, 0.04))
  for (const side of [-1, 1]) {
    drawChain(pen, side * CHAIN, level - 0.13, bar + 0.05, side)
    drawCatch(pen, side, open)
  }
  for (const kg of IRONS) {
    const x = SLOTS.get(kg)
    pen.line([[x, bar - 0.03], [x, bar - 0.08], [x + 0.018, bar - 0.1], [x + 0.038, bar - 0.078]], 0.016)
  }
  pen.frame(0, bar, swing * 0.3, () => drawPiece(pen, HANGER))
  pen.frame(0, level, 0, () => drawPiece(pen, PLATE))
}

// The stop behind the plate: the boulder rolls against it and lies in the middle.
const STOP = piece(join(
  timber([1.32, -0.12], [0.76, 0.62], 0.08, { seed: 45, wear: 0.05 }),
  timber([0.72, -0.06], [0.72, 0.86], 0.1, { seed: 44, wear: 0.05, end: 0.085, count: 2, flat: 1 }),
  strap(0.665, 0.52, 0.785, 0.62, [[0.7, 0.57], [0.75, 0.57]]), strap(0.665, 0.74, 0.78, 0.8, [[0.72, 0.77]]),
))
export const drawStop = (pen) => drawPiece(pen, STOP)
const FOOTBOARD = piece(join(
  timber([-SHAFT - 0.28, -0.036], [SHAFT + 0.28, -0.036], 0.072, { seed: 52, wear: 0.03, flat: 1, count: 2 }),
  ...[-SHAFT + 0.1, 0, SHAFT - 0.1].map((x) => plankEnds(x - 0.09, x + 0.09, -0.07, 0.05, 1, 6 + Math.round(x * 3))),
))
export const drawFootboard = (pen) => drawPiece(pen, FOOTBOARD)
export const openOf = ({ state, since }) => (state === 'waits' ? 0 : smooth(clamp(since / 0.16)))
