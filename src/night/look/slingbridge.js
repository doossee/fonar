import { GROUND, SLING } from '../sling.js'
import { drawPiece, join, piece, plankEnds, strap, timber } from './joinery.js'
import { drawRope } from './craft.js'
import { rect } from './shapes.js'
import { stone } from './tackle.js'

// The footbridge stands upright before the gap. When its catch is drawn it goes over by its own weight, and a stone on its ropes, which
// has to rise for it, makes it slow. Metres from the hinge, heights from the ground.
const { long, thick, hinge } = SLING, TOP = 3.12, POST = -0.3, OUT = 0.13
const FRAME = piece(join(
  timber([POST, -0.3], [POST, TOP], 0.14, { seed: 201, end: 0.1, knots: 3, wear: 0.05 }), timber([POST - 0.78, -0.12], [POST - 0.03, 1.5], 0.075, { seed: 202 }),
  timber([POST - 0.6, TOP - 0.1], [POST + 0.36, TOP - 0.1], 0.09, { seed: 203, flat: 1 }), timber([POST - 0.03, TOP - 0.55], [POST - 0.42, TOP - 0.12], 0.05, { seed: 204, count: 1 }),
  strap(POST - 0.08, TOP - 0.16, POST + 0.08, TOP - 0.04, [[POST - 0.035, TOP - 0.1], [POST + 0.035, TOP - 0.1]]), strap(POST - 0.085, 0.04, POST + 0.085, 0.14, [[POST, 0.09]]),
  { solids: [stone(POST - 0.18, 0.02, 0.22, 0.15, 4), stone(POST + 0.16, 0.01, 0.16, 0.1, 10)] },
))
const DECK = piece(join(
  timber([0, -0.025], [long, -0.025], 0.09, { seed: 205, flat: 1, wear: 0.03, count: 3 }), plankEnds(0.02, long - 0.02, thick / 2, 0.062, 15, 207),
  ...[0.09, long - 0.16].map((x) => strap(x - 0.03, -0.08, x + 0.03, thick / 2 + 0.006, [[x, -0.025]])),
  { solids: [rect(long - 0.19, -0.13, long - 0.13, -0.06)], bolts: [[long - 0.16, -0.1, 0.018]] },
))
const WEIGHT = piece({ solids: [stone(0, -0.26, 0.32, 0.38, 14)], lines: [[[-0.15, -0.24], [0.15, -0.27]], [[-0.02, -0.08], [-0.05, -0.44]], [[0.06, -0.32], [0.12, -0.38]]] })
const PULLEYS = [POST + 0.28, POST - 0.5]
export const CATCH = [hinge + POST + 0.06, GROUND + TOP + 0.2]
export function drawFootbridge(pen, bridge, drawn) {
  pen.frame(hinge, GROUND, 0, () => {
    const angle = (Math.PI / 2) * (1 - bridge), c = Math.cos(angle), s = Math.sin(angle), eye = long - 0.16
    const tip = [c * eye - s * OUT * -1, -thick / 2 + s * eye + c * OUT], over = [PULLEYS[0], TOP + 0.02]
    const gone = Math.hypot(tip[0] - over[0], tip[1] - over[1]) - 0.55, hang = 0.62 + Math.max(0, gone) / 2
    // The ropes hold the end of the deck; behind the post they go down to the stone, which hangs in a loop and so moves half as far.
    drawRope(pen, [tip, over], 0.024)
    pen.line([[PULLEYS[0], TOP + 0.075], [PULLEYS[1], TOP + 0.075]], 0.02)
    for (const dx of [-0.05, 0.05]) pen.line([[PULLEYS[1] + dx, TOP], [PULLEYS[1] + dx, hang + 0.06]], 0.014)
    pen.wheel(PULLEYS[1], hang + 0.05, 0.06, gone * 5, { spokes: 3, rim: 0.3, hub: 0.3 })
    pen.frame(PULLEYS[1], hang, 0, () => drawPiece(pen, WEIGHT))
    drawPiece(pen, FRAME)
    PULLEYS.forEach((x) => pen.wheel(x, TOP + 0.015, 0.075, -gone * 8, { spokes: 4, rim: 0.28, hub: 0.3 }))
    pen.frame(0, -thick / 2, angle, () => drawPiece(pen, DECK))
    pen.disc(0, -thick / 2, 0.05)
    pen.bolts([[0, -thick / 2]], 0.02)
    // The catch: a hook on the post that holds the deck until the wire lifts it.
    pen.line([[CATCH[0] - hinge, TOP + 0.2], [CATCH[0] - hinge, 2.5 + 0.12 * drawn]], 0.011)
    pen.frame(POST, 2.44, 0.42 * drawn, () => {
      pen.line([[0, 0], [0.36, 0.02], [0.4, -0.06]], 0.032)
      pen.bolts([[0, 0]], 0.016)
    })
  })
}
