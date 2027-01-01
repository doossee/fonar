import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { drawSign } from './sign.js'

// The crank of a dial with the tool 'crank': a post with a toothed wheel and an arm, and over it a counter that turns with them.
export const HUB = { y: 0.95, r: 0.17 }, REACH = 0.2, COUNTER = 2.95
const STAND = piece(join(
  timber([0, -0.3], [0, COUNTER], 0.085, { seed: 51, end: 0.06, knots: 2, wear: 0.05 }),
  strap(-0.055, 0.03, 0.055, 0.11, [[0, 0.07]]), strap(-0.056, HUB.y - 0.06, 0.056, HUB.y + 0.06),
))
// Where a hand holds the crank that stands at (x, y) and has turned by `angle`.
export const crankHandle = (x, y, angle) => ({ x: x + Math.cos(angle) * REACH, y: y + HUB.y + Math.sin(angle) * REACH })
// The toothed wheel with its arm, around its own middle.
export function drawTurner(pen, x, y, angle) {
  pen.wheel(x, y, HUB.r, angle, { spokes: 5, teeth: 14, rim: 0.2 })
  pen.frame(x, y, angle, () => {
    pen.line([[-0.05, 0], [REACH, 0]], 0.034)
    pen.trace([[[0.03, 0], [REACH - 0.03, 0]]], 0.008)
    pen.disc(REACH, 0, 0.034)
    pen.disc(0, 0, 0.036)
    pen.rimRound(REACH, 0, 0.034, 0.012)
    pen.bolts([[0, 0], [REACH, 0]], 0.01)
  })
}
// `words` stand on the counter, one line or two. `chain` is the height of a chain that a small wheel on the post draws, if there is one.
export function drawCrank(pen, x, y, angle, words, { chain } = {}) {
  pen.frame(x, y, 0, () => {
    drawPiece(pen, STAND)
    if (chain !== undefined) pen.wheel(0, chain, 0.06, angle * 2, { spokes: 3, rim: 0.3, hub: 0.4 })
    drawTurner(pen, 0, HUB.y, angle)
    drawSign(pen, 0, 0, [words].flat(), { seed: 13, size: 0.24, middle: COUNTER })
  })
}
