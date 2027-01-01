import { DROP } from '../drop.js'
import { number } from '../lessons.js'
import { drop as TASK } from '../tasks/drop.js'
import { UPPER } from '../world.js'
import { crankHandle, drawCrank } from './crank.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { pathOf, rect } from './shapes.js'
import { PAINT } from './sign.js'

// The ruler with the peg, and the crank that draws the peg along it on a chain. Metres from the mast, to the left below zero.
const LONG = TASK.dial.to(), BEAM = { low: 0.745, high: 0.83 }, ENDS = [-LONG - 0.2, 0.17], CHAIN = 0.71
const LEGS = [-LONG - 0.05, -4.55, -3.05, 0.02]
const RULER = piece(join(
  ...LEGS.map((x, i) => timber([x, -0.25], [x, BEAM.low + 0.02], 0.062, { seed: 40 + i, end: 0.05, wear: 0.07 })),
  timber([ENDS[0], (BEAM.low + BEAM.high) / 2], [ENDS[1], (BEAM.low + BEAM.high) / 2], BEAM.high - BEAM.low, { seed: 44, wear: 0.05, flat: 1 }),
  strap(ENDS[0], BEAM.low - 0.006, ENDS[0] + 0.06, BEAM.high + 0.006, [[ENDS[0] + 0.03, 0.787]]), strap(ENDS[1] - 0.06, BEAM.low - 0.006, ENDS[1], BEAM.high + 0.006, [[ENDS[1] - 0.03, 0.787]]),
))
// One tooth for every notch of the crank, longer ones at the half metres and the metres.
const COUNT = Math.round(LONG / TASK.dial.step), EACH = Math.round(1 / TASK.dial.step)
const TEETH = pathOf(Array.from({ length: COUNT + 1 }, (_, i) => {
  const x = -i * TASK.dial.step, whole = i % EACH === 0, high = whole ? 0.075 : i % (EACH / 2) ? 0.026 : 0.05, w = whole ? 0.026 : 0.02
  return rect(x - w / 2, BEAM.high - 0.01, x + w / 2, BEAM.high + high)
}), true)
const METRES = Array.from({ length: LONG + 1 }, (_, m) => [[-m, BEAM.low + 0.016], [-m, BEAM.high - 0.012]])
export function drawRuler(pen, peg) {
  const { g } = pen
  drawPiece(pen, RULER)
  g.fill(TEETH)
  g.strokeStyle = PAINT
  g.lineWidth = 0.02
  g.stroke(pathOf(METRES))
  pen.edge([[ENDS[0], BEAM.high - 0.003], [ENDS[1], BEAM.high - 0.003]], 0.008)
  pen.chain([[ENDS[0] + 0.05, CHAIN], [ENDS[1] - 0.05, CHAIN]], -peg, 0.05)
  for (const x of [ENDS[0] + 0.05, ENDS[1] - 0.05]) pen.wheel(x, CHAIN + 0.03, 0.045, peg / 0.045, { spokes: 3, rim: 0.3, hub: 0.4 })
}

const SLIDE = piece(join(
  { solids: [[[-0.075, BEAM.low - 0.02], [0.075, BEAM.low - 0.02], [0.075, BEAM.high + 0.03], [0.05, BEAM.high + 0.05], [-0.05, BEAM.high + 0.05], [-0.075, BEAM.high + 0.03]]], bolts: [[-0.045, 0.79], [0.045, 0.79]] },
  // The pointer: its tip shows the place.
  { solids: [[[-0.028, BEAM.high + 0.04], [0.028, BEAM.high + 0.04], [0, 1.02]]], lines: [[[0, BEAM.high + 0.05], [0, 0.98]]] },
))
const FINGER = piece({ solids: [[[-0.02, 0.03], [0.02, 0.03], [0.014, -0.15], [0.006, -0.2], [-0.006, -0.2], [-0.014, -0.15]]], bolts: [[0, 0, 0.016]] })
// `armed` lets the finger down in the way of the wagon, `swing` is the angle by which it has been struck.
export function drawPeg(pen, peg, armed, swing) {
  pen.frame(-peg, 0, 0, () => {
    pen.frame(0, 0.755, (1 - armed) * 1.35 + swing, () => drawPiece(pen, FINGER))
    drawPiece(pen, SLIDE)
    pen.line([[0, BEAM.low + 0.01], [0, BEAM.high + 0.12]], 0.018, PAINT)
  })
}

const turnOf = (peg) => -peg * 5
export const pegGrip = ({ drop }) => crankHandle(DROP.x + DROP.crank, UPPER, turnOf(drop.peg))
// The counter shows how far the peg stands from the mast.
export const drawPegCrank = (pen, peg, set) => drawCrank(pen, DROP.crank, 0, turnOf(peg), `${number(set, 2)} м`, { chain: CHAIN + 0.035 })
