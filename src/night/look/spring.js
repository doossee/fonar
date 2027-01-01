import { SPRING } from '../spring.js'
import { clamp } from './ease.js'
import { drawPiece, drawSpring, join, piece, strap, timber } from './joinery.js'
import { PUSH } from './lensparts.js'
import { arc, rect, ring } from './shapes.js'
import { PAINT, paintText } from './sign.js'

// The bench of the experiment: two little wagons and a pressed spring between them. The marks on the beam count the way of each.
const { top: TOP, half: HALF, seat: SEAT, way: WAY } = SPRING, END = SEAT + WAY + HALF, LONG = END + 0.16, R = 0.075, HIGH = TOP + 0.02
const BENCH = piece(join(
  ...[-2.45, 0, 2.45].map((x, i) => timber([x, -0.3], [x, TOP - 0.2], 0.09, { seed: 61 + i, wear: 0.06, knots: 1 })),
  ...[-2.45, 2.45].map((x, i) => timber([x, 0.66], [x - Math.sign(x) * 0.4, TOP - 0.22], 0.05, { seed: 65 + i, count: 1 })),
  timber([-LONG, TOP - 0.15], [LONG, TOP - 0.15], 0.28, { seed: 67, wear: 0.03, flat: 1, count: 3 }), { solids: [rect(-LONG, TOP - 0.02, LONG, HIGH)] },
  ...[-1, 1].map((side) => strap(side * (LONG - 0.05) - 0.03, TOP - 0.3, side * (LONG - 0.05) + 0.03, TOP, [[side * (LONG - 0.05), TOP - 0.15]])),
  // The peg that the right wagon touches.
  { solids: [rect(END, TOP, END + 0.05, TOP + 0.3), ring(END + 0.02, TOP + 0.32, 0.04), rect(-0.03, TOP, 0.03, TOP + 0.07)], bolts: [[END + 0.025, TOP + 0.06]] },
))
const BODY = piece(join(
  { solids: [[[-HALF, HIGH + 0.11], [HALF, HIGH + 0.11], [HALF, HIGH + 0.4], [HALF - 0.02, HIGH + 0.42], [-HALF + 0.02, HIGH + 0.42], [-HALF, HIGH + 0.4]]] },
  ...[-1, 1].map((side) => strap(side * (HALF - 0.03) - 0.02, HIGH + 0.1, side * (HALF - 0.03) + 0.02, HIGH + 0.42, [[side * (HALF - 0.03), HIGH + 0.15], [side * (HALF - 0.03), HIGH + 0.37]])),
))
// A small cast iron with its ring.
const IRON = piece({
  solids: [[[-0.1, 0], [0.1, 0], [0.105, 0.02], [0.085, 0.15], [0.03, 0.17], [-0.03, 0.17], [-0.085, 0.15], [-0.105, 0.02]], ring(0, 0.2, 0.045)],
  lines: [[[-0.09, 0.035], [0.09, 0.035]], ring(0, 0.2, 0.022, 10)],
})
function drawCar(pen, x, kg) {
  pen.frame(x, 0, 0, () => {
    for (const at of [-0.2, 0.2]) pen.wheel(at, HIGH + R, R, -x / R, { spokes: 4, rim: 0.24 })
    drawPiece(pen, BODY)
    paintText(pen, `${kg} кг`, 0, HIGH + 0.265, 0.2)
  })
}
const REACH = 0.24, leverAt = (open) => -1.35 + open * 0.8
export function springGrip(open) {
  const angle = leverAt(open)
  return { x: SPRING.x + Math.cos(angle) * REACH, y: TOP - 0.2 + Math.sin(angle) * REACH }
}
// `open` is how far the latch under the bench has been turned.
export function drawSpringBench(pen, { left, right, iron, loaded, seen }, open) {
  drawPiece(pen, BENCH)
  for (const side of [-1, 1]) for (const m of [0, 1, 2]) {
    const x = side * (SEAT + m)
    pen.line([[x, TOP - 0.02], [x, TOP - (m ? 0.09 : 0.06)]], 0.018, PAINT)
    if (m) paintText(pen, `${m} м`, x, TOP - 0.19, 0.17)
  }
  // Chalk shows how far they came the last time.
  for (const { kg, left: a, right: b } of seen) for (const x of [-SEAT - a, SEAT + b]) if (kg === seen.at(-1).kg) pen.line([[x, TOP + 0.015], [x, TOP - 0.105]], 0.03, PUSH)
  const a = -SEAT - left.s, b = SEAT + right.s, inner = [a + HALF, b - HALF], free = 0.25, gap = inner[1] - inner[0]
  // Let go, the spring stays on the bolt of the right wagon.
  drawSpring(pen, inner[1] - Math.min(gap, 2 * free), inner[1], HIGH + 0.24, 0.07, 6, 0.022)
  drawCar(pen, a, loaded && iron > 0.99 ? 2 : 1)
  drawCar(pen, b, 1)
  // The iron comes over from its place at the end of the bench and goes back there.
  const home = -LONG + 0.02, up = clamp(iron)
  pen.frame(home + (a - home) * up, TOP + (HIGH + 0.42 - TOP) * up + Math.sin(up * Math.PI) * 0.35, 0, () => drawPiece(pen, IRON))
  pen.disc(0, TOP - 0.2, 0.05)
  pen.frame(0, TOP - 0.2, leverAt(open), () => {
    pen.line([[0, 0], [REACH, 0]], 0.028)
    pen.disc(REACH, 0, 0.034)
    pen.rimRound(REACH, 0, 0.034, 0.012)
  })
  pen.line(arc(0, TOP - 0.2, 0.05, 0, Math.PI * 2, 14), 0.01, PAINT)
}
