import { COUPLE } from '../couple.js'
import { RAIL } from './coupletrack.js'
import { drawPiece, join, piece, placed, plankEnds, strap, timber } from './joinery.js'
import { paintText } from './sign.js'
import { arc, rect, ring } from './shapes.js'

// The two wagons that are coupled, each in its own frame: x from the middle, y from the ground under it.
const { half: HALF, axle: AXLE, wheel: R, top: TOP } = COUPLE, HUB = RAIL + R, SILL = 0.4, BUMP = 0.4
const BUFFER = {
  solids: [rect(HALF - 0.15, BUMP - 0.022, HALF - 0.02, BUMP + 0.022), [[HALF - 0.035, BUMP - 0.075], [HALF - 0.008, BUMP - 0.06], [HALF, BUMP], [HALF - 0.008, BUMP + 0.06], [HALF - 0.035, BUMP + 0.075]], rect(HALF - 0.17, BUMP - 0.1, HALF - 0.12, TOP - 0.03)],
  bolts: [[HALF - 0.145, BUMP - 0.07], [HALF - 0.145, BUMP + 0.07]],
}
const PEDESTAL = {
  solids: [[[-0.12, SILL - 0.06], [0.12, SILL - 0.06], [0.05, HUB - 0.035], [-0.05, HUB - 0.035]]], bolts: [[0, HUB, 0.03], [-0.08, SILL - 0.045], [0.08, SILL - 0.045]],
}
const floor = (seed) => [
  placed(PEDESTAL, -AXLE), placed(PEDESTAL, AXLE), BUFFER, placed(BUFFER, 0, -1),
  timber([-HALF + 0.13, SILL], [HALF - 0.13, SILL], 0.185, { seed, wear: 0.02, flat: 1, count: 0 }), plankEnds(-HALF + 0.1, HALF - 0.1, TOP, 0.04, 14, seed + 1),
  ...[-0.66, 0.66].map((x) => strap(x - 0.02, SILL - 0.095, x + 0.02, SILL + 0.08, [[x, SILL + 0.045], [x, SILL - 0.06]])),
]
// The child holds on to a bar at the front of its own wagon; the lower rail behind it is for the back.
const OWN = piece(join(
  ...[-0.68, 0.6].map((x, i) => timber([x, TOP - 0.05], [x, TOP + (i ? 0.86 : 0.5)], 0.055, { seed: 502 + i, wear: 0.05, count: 1 })),
  timber([-0.72, TOP + 0.44], [0.6, TOP + 0.44], 0.04, { seed: 505, wear: 0.05, count: 1 }), timber([0.42, TOP + 0.8], [0.74, TOP + 0.8], 0.045, { seed: 506, wear: 0.05, count: 1 }),
  timber([0.6, TOP + 0.4], [0.72, TOP - 0.02], 0.035, { seed: 507, count: 1 }), strap(0.565, TOP + 0.41, 0.635, TOP + 0.47, [[0.6, TOP + 0.44]]),
  ...floor(511),
))
// The empty one has only low boards at its ends.
const EMPTY = piece(join(
  ...[-0.7, 0.7].map((x, i) => timber([x, TOP - 0.05], [x, TOP + 0.24], 0.06, { seed: 522 + i, wear: 0.05, count: 1 })),
  timber([-0.74, TOP + 0.19], [0.74, TOP + 0.19], 0.05, { seed: 525, wear: 0.05, count: 1 }), ...floor(531),
))
// The hook that both have, and the link that falls over it.
const HOOK = piece({ solids: [rect(-0.06, -0.014, 0.03, 0.014), [...arc(0.045, 0.024, 0.036, -1.7, 1.5, 8), ...arc(0.045, 0.024, 0.014, 1.5, -1.7, 8)]] }, false)
const LINK = piece({ solids: [[...arc(0.17, 0, 0.034, -1.57, 1.57, 8), ...arc(0.02, 0, 0.034, 1.57, 4.71, 8)]], lines: [[[0.03, 0], [0.16, 0]]], bolts: [[0.01, 0, 0.012]] }, false)

function body(pen, shape, travelled) {
  for (const x of [-AXLE, AXLE]) {
    pen.line(ring(x, HUB, R + 0.004, 24), 0.024)
    pen.wheel(x, HUB, R, -travelled / R, { spokes: 6, rim: 0.2 })
  }
  drawPiece(pen, shape)
  pen.edge([[-HALF + 0.1, TOP - 0.004], [HALF - 0.1, TOP - 0.004]], 0.01)
}
const READABLE = 12.5
// On a small screen the letters are larger, and then the short words have to do.
const lettersFor = (pen) => Math.max(0.15, READABLE / pen.scale())
const HELD = BUMP - 0.03
// `linked` is how far the link has fallen over the hook of the other wagon, 0 to 1.
export function drawOwnWagon(pen, { x, y, angle }, travelled, mass, linked) {
  pen.frame(x, y, angle, () => {
    body(pen, OWN, travelled)
    pen.frame(HALF - 0.05, HELD, -1.35 * (1 - linked), () => drawPiece(pen, LINK))
    const size = lettersFor(pen)
    paintText(pen, size > 0.195 ? `${mass} кг` : `с тобой ${mass} кг`, 0, SILL - 0.004, Math.min(size, 0.21))
  })
}
export function drawEmptyWagon(pen, { x, y, angle }, travelled, mass) {
  pen.frame(x, y, angle, () => {
    pen.frame(-HALF + 0.03, HELD, Math.PI, () => pen.g.scale(1, -1) ?? drawPiece(pen, HOOK))
    body(pen, EMPTY, travelled)
    paintText(pen, `${mass} кг`, 0, SILL - 0.004, Math.min(lettersFor(pen), 0.21))
  })
}
