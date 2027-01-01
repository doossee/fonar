import { WAGONS } from '../wagons.js'
import { HANGER, drawHanger, slotOf } from './irons.js'
import { drawPiece, join, piece, placed, plankEnds, strap, timber } from './joinery.js'
import { drawPlate } from './plate.js'
import { rect, ring } from './shapes.js'
import { RAIL } from './pushtrack.js'
import { stone } from './tackle.js'

// The two wagons, each in its own frame: x from the middle, y from the ground.
const { half: HALF, top: TOP } = WAGONS, R = 0.12, AXLE = RAIL + R, BASE = 0.55
const HEAD = {
  solids: [
    rect(HALF - 0.058, TOP - 0.2, HALF - 0.005, TOP - 0.028),
    [[HALF - 0.01, TOP - 0.13], [HALF - 0.02, TOP - 0.162], [HALF, TOP - 0.15], [HALF, TOP - 0.05], [HALF - 0.02, TOP - 0.058]],
  ],
  bolts: [[HALF - 0.03, TOP - 0.06], [HALF - 0.03, TOP - 0.165]],
}
const PEDESTAL = {
  solids: [[[-0.1, TOP - 0.15], [-0.052, TOP - 0.2], [-0.04, AXLE - 0.03], [0.04, AXLE - 0.03], [0.052, TOP - 0.2], [0.1, TOP - 0.15]]],
  bolts: [[0, AXLE, 0.03], [-0.06, TOP - 0.162], [0.06, TOP - 0.162]],
}
const floorOf = (seed) => join(
  timber([-HALF + 0.04, TOP - 0.1], [HALF - 0.04, TOP - 0.1], 0.118, { seed, wear: 0.03, flat: 1 }), plankEnds(-HALF, HALF, TOP, 0.042, 12, seed),
  HEAD, placed(HEAD, 0, -1), ...[-0.3, 0.3].map((x) => strap(x - 0.02, TOP - 0.164, x + 0.02, TOP - 0.036, [[x, TOP - 0.1]])),
  placed(PEDESTAL, -BASE), placed(PEDESTAL, BASE),
)
// The irons hang on a bar between two posts. From the right post a wooden handle reaches over to the other wagon.
const BAR = TOP + 0.7, POST = HANGER.half + 0.055, HANDLE = TOP + 0.57
const FRAME = join(
  ...[-1, 1].map((side) => timber([side * POST, TOP - 0.05], [side * POST, BAR + 0.09], 0.062, { seed: 24 + side, wear: 0.05, count: 1 })),
  ...[-1, 1].map((side) => strap(side * POST - 0.045, BAR - 0.05, side * POST + 0.045, BAR + 0.05, [[side * POST, BAR]])),
  timber([POST, HANDLE], [WAGONS.bar - 0.03, HANDLE], 0.05, { seed: 28, wear: 0.05, count: 1 }),
  { solids: [[[POST, HANDLE - 0.26], [POST + 0.03, HANDLE - 0.27], [WAGONS.bar - 0.16, HANDLE - 0.02], [WAGONS.bar - 0.2, HANDLE - 0.02]]] },
  timber([WAGONS.bar - 0.022, HANDLE - 0.15], [WAGONS.bar - 0.022, HANDLE + 0.15], 0.044, { seed: 29, wear: 0.05, count: 1 }),
)
const OTHER = piece(join(floorOf(37), FRAME))
// The wagon of the hero has low boards at its right end, and field stones lie before them: the more, the heavier it is.
const OWN = piece(join(floorOf(31),
  timber([HALF - 0.05, TOP - 0.04], [HALF - 0.05, TOP + 0.42], 0.06, { seed: 33, wear: 0.05, count: 1 }), strap(HALF - 0.1, TOP + 0.1, HALF - 0.005, TOP + 0.15, [[HALF - 0.05, TOP + 0.125]]),
))
const PILE = [[0.68, 0, 0.3, 0.22], [0.4, 0, 0.29, 0.2], [0.13, 0, 0.26, 0.17], [0.55, 0.13, 0.3, 0.2], [0.27, 0.12, 0.27, 0.18], [0.44, 0.25, 0.26, 0.17]]
  .map(([x, y, w, h], i) => piece({ solids: [stone(x, TOP + y, w, h, 13 + i * 5)] }))
const EMPTY = 25, STONE = 12
const stonesOf = (own) => PILE.slice(0, Math.max(0, Math.min(PILE.length, Math.round((own - EMPTY) / STONE))))

const READABLE = 12
// `travelled` is how far the wagon has rolled to the right.
function drawWagon(pen, shape, travelled, mass, load) {
  for (const x of [-BASE, BASE]) {
    pen.line(ring(x, AXLE, R + 0.004, 24), 0.024)
    pen.wheel(x, AXLE, R, -travelled / R, { spokes: 6, rim: 0.2 })
  }
  load?.()
  drawPiece(pen, shape)
  pen.edge([[-HALF, TOP - 0.005], [HALF, TOP - 0.005]], 0.01)
  const size = Math.max(0.19, READABLE / pen.scale())
  drawPlate(pen, 0, 0.27, `${mass} кг`, { half: size * 1.85, high: size * 1.3, size })
}
export function drawOther(pen, x, ground, travelled, mass) {
  pen.frame(x, ground, 0, () => drawWagon(pen, OTHER, travelled, mass, () => drawHanger(pen, 0, BAR)))
}
export function drawOwn(pen, x, ground, travelled, mass) {
  pen.frame(x, ground, 0, () => drawWagon(pen, OWN, travelled, mass, () => stonesOf(mass).forEach((one) => drawPiece(pen, one))))
}
export const ironSlot = (x, ground) => (kg) => slotOf(kg, { x, y: ground + BAR })
