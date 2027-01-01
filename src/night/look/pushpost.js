import { number } from '../lessons.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { PAINT, paintText } from './sign.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'

// The post stands behind the gap between the wagons, where they wait for the push. Two boards cut to a point tell how far it is from
// their bumpers to the bell and to the gate, and from its arm hangs the cord.
const TOP = 3.35, LOW = 2.5, ARM = 1.98, HANG = 0.5, LONG = 0.2
const POST = piece(join(
  timber([0, -0.3], [0, TOP], 0.1, { seed: 44, wear: 0.06, end: 0.08, knots: 4 }), strap(-0.06, 0.04, 0.06, 0.12, [[0, 0.08]]),
  timber([0, ARM], [HANG + 0.1, ARM], 0.05, { seed: 46, wear: 0.05, count: 1 }), { solids: [[[0.03, ARM - 0.24], [0.07, ARM - 0.24], [0.3, ARM - 0.02], [0.24, ARM - 0.02]]] },
  strap(-0.055, ARM - 0.05, 0.055, ARM + 0.05, [[0, ARM]]),
))
const READABLE = 12
function pointer(pen, side, words) {
  const size = Math.max(0.25, READABLE / pen.scale()), long = size * (words.length * 0.5 + 0.5), high = size * 0.78, y = LOW + high, tip = 0.05 + long + size * 0.5
  const board = [[0.05, y - high], [0.05 + long, y - high * 0.96], [tip, y], [0.05 + long, y + high], [0.05, y + high * 0.97]].map(([x, at]) => [x * side, at])
  pen.shape(board)
  pen.trace([[[side * 0.08, y - high * 0.62], [side * long, y - high * 0.6]], [[side * 0.08, y + high * 0.66], [side * long, y + high * 0.64]]], 0.008)
  pen.bolts([[side * 0.1, y + high * 0.75], [side * 0.1, y - high * 0.75]], 0.012)
  pen.rim(board, 0.013)
  paintText(pen, words, side * (0.05 + long / 2 + size * 0.08), y, size)
}
export function drawPushPost(pen, { gate, bell }, pulled, sway) {
  drawPiece(pen, POST)
  pen.line([[-0.049, 1.62], [0.05, 1.624]], 0.07, PAINT)
  pointer(pen, -1, `${number(bell)} м`)
  pointer(pen, 1, `${number(gate)} м`)
  drawTassel(pen, HANG, ARM - 0.02, LONG, pulled * TUG, sway)
}
export const pushCord = (pulled) => ({ x: HANG, y: tasselGrip(ARM - 0.02, LONG, pulled * TUG) })
