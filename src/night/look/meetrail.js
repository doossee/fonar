import { MEET } from '../meet.js'
import { meet as TASK } from '../tasks/meet.js'
import { TAU } from '../units.js'
import { drawPiece, join, piece, placed, strap, timber } from './joinery.js'
import { drawPlate } from './plate.js'
import { arc, mirror, rect } from './shapes.js'
import { PAINT } from './sign.js'
import { railOf } from './toothrail.js'

// The rail over the first belt, the carriage on it and the box. The rail is counted from the seam, to the left below zero.
const { from: NEAR, step: STEP } = TASK.dial, FAR = TASK.dial.to()
const BEAM = { y: 1.5, h: 0.1 }, TOP = BEAM.y + BEAM.h / 2, ENDS = [-FAR - 0.42, -NEAR + 0.42]
const POSTS = [ENDS[0] + 0.06, -7.35, -4.15, ENDS[1] - 0.06]
const RAIL = piece(join(
  ...POSTS.flatMap((x, i) => [
    timber([x, -0.3], [x, BEAM.y], 0.075, { seed: 30 + i, end: 0.06, wear: 0.06, knots: 2, count: 1 }),
    timber([x + (i < 2 ? 0.26 : -0.26), BEAM.y], [x, BEAM.y - 0.3], 0.036, { seed: 36 + i, count: 1 }),
  ]),
  timber([ENDS[0], BEAM.y], [ENDS[1], BEAM.y], BEAM.h, { seed: 41, wear: 0.05, flat: 1 }),
  ...POSTS.map((x) => strap(x - 0.05, BEAM.y - 0.058, x + 0.05, BEAM.y + 0.056, [[x - 0.025, BEAM.y], [x + 0.025, BEAM.y]])),
))
const TEETH = railOf(-FAR, -NEAR, STEP)
const HANGER = 0.05
// Iron tags with the metres hang under the beam. On a small screen they are larger, and only every third one is there.
function drawTags(pen) {
  const size = Math.max(0.135, 12 / pen.scale()), every = size > 0.24 ? 3 : 1, y = BEAM.y - BEAM.h / 2 - HANGER - size * 0.72
  for (let m = NEAR; m <= FAR; m += every) {
    for (const side of [-1, 1]) pen.line([[-m + side * size * 0.45, BEAM.y - 0.04], [-m + side * size * 0.45, y]], 0.011)
    pen.line([[-m, TOP - 0.004], [-m, BEAM.y - 0.03]], 0.016, PAINT)
    drawPlate(pen, -m, y, `${m}`, { half: size * 0.86, high: size * 1.4, size })
  }
}
export function drawBoxRail(pen) {
  drawPiece(pen, RAIL)
  pen.frame(0, TOP, 0, () => {
    pen.g.fill(TEETH.path)
    pen.edge(TEETH.edge, 0.007)
  })
  drawTags(pen)
}

const { half: HALF } = MEET, SIDE = 2 * HALF
// Two rows of boards in an iron-bound frame, with a rope handle at either side and a white line at the middle.
const cheek = join(timber([-HALF + 0.03, 0.02], [-HALF + 0.03, SIDE - 0.02], 0.058, { seed: 4, wear: 0.03, count: 1 }), strap(-HALF, 0, -HALF + 0.085, 0.07, [[-HALF + 0.03, 0.035]]), strap(-HALF, SIDE - 0.07, -HALF + 0.085, SIDE, [[-HALF + 0.03, SIDE - 0.035]]))
const flipped = ({ solids, lines, bolts }) => ({ solids: solids.map(mirror), lines: lines.map(mirror), bolts: bolts.map(([x, ...rest]) => [-x, ...rest]) })
const BOX = piece(join(
  { solids: [rect(-HALF + 0.01, 0.012, HALF - 0.01, SIDE - 0.012)], lines: [0.29, 0.51, 0.73].map((t) => [[-HALF + 0.06, SIDE * t], [0, SIDE * t + 0.003], [HALF - 0.06, SIDE * t - 0.002]]) },
  timber([-HALF + 0.05, 0.05], [HALF - 0.05, SIDE - 0.05], 0.05, { seed: 9, wear: 0.03, count: 1 }), cheek, flipped(cheek),
  { solids: [arc(-HALF, SIDE * 0.62, 0.035, 1.8, 4.5, 8), arc(HALF, SIDE * 0.62, 0.035, -1.4, 1.4, 8)] },
))
export function drawBox(pen, x, y) {
  pen.frame(x, y, 0, () => {
    drawPiece(pen, BOX)
    pen.line([[0, SIDE - 0.075], [0, SIDE - 0.006]], 0.018, PAINT)
  })
}

// How high over the belt the carriage holds the box, and where the claws turn.
export const LIFTED = 0.03
const PIVOT = 1.375
const SADDLE = piece(join(
  { solids: [[[-0.13, BEAM.y - 0.1], [0.13, BEAM.y - 0.1], [0.13, BEAM.y + 0.03], [0.07, TOP + 0.13], [-0.07, TOP + 0.13], [-0.13, BEAM.y + 0.03]]], lines: [[[-0.112, BEAM.y - 0.082], [0.112, BEAM.y - 0.082], [0.112, BEAM.y + 0.024], [0.06, TOP + 0.112], [-0.06, TOP + 0.112], [-0.112, BEAM.y + 0.024], [-0.112, BEAM.y - 0.082]]] },
  { solids: [rect(-0.17, PIVOT - 0.018, 0.17, PIVOT + 0.034)], bolts: [[-0.145, PIVOT + 0.008], [0.145, PIVOT + 0.008], [-0.08, BEAM.y - 0.03], [0.08, BEAM.y - 0.03]] },
))
// One claw, seen from its bolt: down along the box and under its handle.
const CLAW = { solids: [[[-0.02, 0.03], [0.02, 0.03], [0.062, -0.06], [0.1, -0.12], [0.1, -0.33], [0.062, -0.368], [0.056, -0.34], [0.073, -0.32], [0.073, -0.13], [0.03, -0.05], [-0.02, -0.01]]], lines: [[[0.014, 0], [0.086, -0.12], [0.086, -0.32]]], bolts: [[0, 0.008, 0.02]] }
const CLAWS = [[1, piece(CLAW)], [-1, piece(placed(CLAW, 0, -1))]]
// The number of the carriage is read at the white line, over the line of its box.
export function drawCarriage(pen, x, place, open) {
  pen.wheel(x, TOP + 0.075, 0.052, place / 0.052, { spokes: 3, teeth: 9, rim: 0.3, hub: 0.4 })
  pen.frame(x, 0, 0, () => {
    for (const [side, claw] of CLAWS) pen.frame(side * 0.145, PIVOT, side * open * 0.62, () => drawPiece(pen, claw))
    drawPiece(pen, SADDLE)
    pen.wheel(0, TOP + 0.06, 0.042, place / 0.042, { spokes: 4, rim: 0.26, hub: 0.36 })
    pen.line([[0, BEAM.y - 0.085], [0, BEAM.y + 0.012]], 0.02, PAINT)
  })
}
// The wire that lets the box go: from the clock along the rail to the carriage.
export function drawLetGo(pen, seam, clock, x, pulled) {
  const y = TOP + 0.2, end = seam + ENDS[1]
  pen.line([[end, BEAM.y], [end, y + 0.02]], 0.03)
  pen.wheel(end, y, 0.045, pulled * 1.4, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.line([[...clock], [end, y + 0.045], [x + 0.03, y + 0.02 - 0.03], [x + 0.03, TOP + 0.1]], 0.011)
}

// The brush that hangs over the seam. A box pushes it up, and it swings back behind it.
const BRUSH = { x: -0.12, y: 1.3 }, LONG = BRUSH.y - MEET.top - 0.012
const HOLDER = piece(join(
  timber([ENDS[1] - 0.06, BRUSH.y + 0.03], [BRUSH.x + 0.06, BRUSH.y + 0.03], 0.05, { seed: 47, wear: 0.05, count: 1 }),
  timber([ENDS[1] - 0.06, BRUSH.y - 0.26], [BRUSH.x - 0.12, BRUSH.y + 0.02], 0.034, { seed: 48, count: 1 }),
  strap(BRUSH.x - 0.035, BRUSH.y - 0.03, BRUSH.x + 0.035, BRUSH.y + 0.062, [[BRUSH.x, BRUSH.y]]),
))
const HAIRS = Array.from({ length: 11 }, (_, i) => [[-0.036 + i * 0.0072, -LONG + 0.17], [(-0.036 + i * 0.0072) * 1.7, -LONG + (i % 3) * 0.008]])
// How far the brush has to turn for a box whose middle is `at` metres behind the seam.
export function brushedBy(at) {
  const front = at + HALF - BRUSH.x, back = at - HALF - BRUSH.x, most = Math.acos((BRUSH.y - MEET.top - SIDE) / LONG)
  return front <= 0 || back > LONG * Math.sin(most) ? 0 : Math.min(most, Math.asin(Math.min(1, front / LONG)))
}
export function drawBrush(pen, seam, angle) {
  pen.frame(seam, 0, 0, () => {
    pen.frame(BRUSH.x, BRUSH.y, angle, () => {
      pen.line([[0, 0], [0, -LONG + 0.2]], 0.022)
      pen.rect(-0.048, -LONG + 0.155, 0.096, 0.055)
      for (const hair of HAIRS) pen.line(hair, 0.0075)
      pen.trace([[[-0.04, -LONG + 0.182], [0.04, -LONG + 0.182]]], 0.008)
    })
    drawPiece(pen, HOLDER)
  })
}

// A stump with a basket of chips, and the chips that ride.
const BASKET = { x: MEET.basket, y: 0.36 }
const WEAVE = Array.from({ length: 4 }, (_, k) => Array.from({ length: 13 }, (_, i) => [-0.15 - k * 0.008 + (i / 12) * (0.3 + k * 0.016), 0.03 + k * 0.045 + (i % 2 ? 0.008 : -0.008)]))
const STUMP = piece(join(
  timber([0, -0.1], [0, BASKET.y], 0.27, { seed: 53, end: 0.235, wear: 0.05, knots: 2, count: 4 }),
  { solids: [[[-0.19, -0.05], [-0.1, -0.05], [-0.1, 0.16]], [[0.1, -0.05], [0.2, -0.05], [0.1, 0.13]]] },
))
const WICKER = piece({ solids: [[[-0.14, 0], [0.14, 0], [0.18, 0.2], [-0.18, 0.2]], [[-0.195, 0.185], [0.195, 0.185], [0.195, 0.212], [-0.195, 0.212]]], lines: WEAVE })
const PALE = 'rgba(214,204,178,0.88)', SLIVER = [[-0.1, 0], [0.085, 0], [0.11, 0.016], [0.06, 0.036], [-0.07, 0.03], [-0.115, 0.012]]
const HEAP = [[-0.11, 0.205, 0.5], [-0.03, 0.225, -0.25], [0.06, 0.21, 0.32], [0.12, 0.2, -0.5], [0.01, 0.245, 0.1]]
function drawSliver(pen, x, y, angle) {
  const { g } = pen
  pen.frame(x, y, angle, () => {
    g.fillStyle = PALE
    g.beginPath()
    for (const point of SLIVER) g.lineTo(...point)
    g.fill()
    pen.line([[-0.09, 0.012], [0.02, 0.018], [0.09, 0.014]], 0.006, 'rgba(60,54,40,0.7)')
  })
}
export function drawBasket(pen) {
  pen.frame(BASKET.x, 0, 0, () => {
    drawPiece(pen, STUMP)
    pen.trace([arc(0, BASKET.y - 0.012, 0.05, 0.2, 2.9, 8), arc(0, BASKET.y - 0.02, 0.09, 0.3, 2.8, 8)], 0.008)
    pen.frame(0, BASKET.y, 0, () => {
      pen.line(arc(0, 0.2, 0.17, 0.05, Math.PI - 0.05, 14), 0.018)
      for (const [x, y, angle] of HEAP) drawSliver(pen, x, y, angle)
      drawPiece(pen, WICKER)
    })
  })
}
export const basketGrip = () => ({ x: MEET.x + BASKET.x + 0.1, y: BASKET.y + 0.24 })
export function drawChips(pen, { chips, q }, late) {
  for (const { x, time, swept } of chips) {
    if (!swept) drawSliver(pen, x - q.v * Math.min(late, time), MEET.top + 0.002, Math.sin(time * 9) * 0.02)
    else drawSliver(pen, x + 0.05 - swept * 0.35, MEET.top - 4.9 * swept * swept, -swept * TAU * 0.8)
  }
}
