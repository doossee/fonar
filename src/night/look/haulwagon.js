import { HAUL } from '../haul.js'
import { LOADED } from '../tasks/haul.js'
import { TUG, drawTassel } from './tassel.js'
import { EYE, RAIL } from './haultrack.js'
import { ironSize } from './irons.js'
import { drawPiece, join, piece, placed, plankEnds, strap, timber } from './joinery.js'
import { PAINT, paintText } from './sign.js'
import { rect, ring } from './shapes.js'

// The wagon of the winch in its own frame: x from its eye, y from the ground.
const { half: HALF, top: TOP, wheel: R, axle: BASE, cord: CORD } = HAUL, AXLE = RAIL + R, BAR = 2.1, SIDE = HALF - 0.09
export const HITCH = { x: HALF + 0.09, y: 0.4 }
const PEDESTAL = {
  solids: [[[-0.12, 0.36], [0.12, 0.36], [0.05, AXLE - 0.035], [-0.05, AXLE - 0.035]]],
  bolts: [[0, AXLE, 0.03], [-0.075, 0.345], [0.075, 0.345]],
}
const HEADSTOCK = { solids: [rect(HALF - 0.05, 0.32, HALF + 0.01, TOP - 0.01), rect(HALF, HITCH.y - 0.02, HITCH.x, HITCH.y + 0.02), ring(HITCH.x, HITCH.y, 0.032)], bolts: [[HALF - 0.02, 0.36], [HALF - 0.02, 0.5]] }
const WAGON = piece(join(
  timber([-HALF + 0.03, 0.42], [HALF - 0.03, 0.42], 0.16, { seed: 201, wear: 0.03, flat: 1, count: 2 }),
  plankEnds(-HALF, HALF, TOP, 0.05, 15, 203),
  HEADSTOCK, placed(HEADSTOCK, 0, -1), placed(PEDESTAL, -BASE), placed(PEDESTAL, BASE),
  // The hoop that carries the eye for the hook and the cord.
  ...[-1, 1].map((side) => timber([side * SIDE, TOP - 0.05], [side * SIDE, BAR + 0.05], 0.065, { seed: 205 + side, wear: 0.05, end: 0.055 })),
  ...[-1, 1].map((side) => timber([side * SIDE, BAR - 0.36], [side * (SIDE - 0.34), BAR - 0.02], 0.042, { seed: 208 + side, wear: 0.04 })),
  timber([-SIDE - 0.07, BAR], [SIDE + 0.07, BAR], 0.075, { seed: 211, wear: 0.05, flat: 1 }),
  ...[-1, 1].map((side) => strap(side * SIDE - 0.042, BAR - 0.055, side * SIDE + 0.042, BAR + 0.055, [[side * SIDE, BAR]])),
  strap(-0.055, BAR - 0.048, 0.055, BAR + 0.048, [[-0.03, BAR], [0.03, BAR]]),
  // A low rail behind the irons.
  timber([-SIDE, TOP + 0.24], [0.3, TOP + 0.24], 0.035, { seed: 214, wear: 0.04, count: 1 }), timber([0.3, TOP], [0.3, TOP + 0.27], 0.035, { seed: 215, count: 1 }),
))
// Every iron has a place of its own on the floor.
const SLOTS = (() => {
  const order = [2, 16, 64, 32, 8, 4], slots = new Map(), gap = 0.022
  let at = -SIDE + 0.05
  for (const kg of order) {
    const { half } = ironSize(kg)
    slots.set(kg, at + half)
    at += 2 * half + gap
  }
  return slots
})()
export const placeOnWagon = (kg, s) => ({ x: HAUL.x + s + SLOTS.get(kg), y: HAUL.y + TOP + ironSize(kg).high - 0.012 })

export const TASSEL = { bar: BAR - 0.03, long: 0.36 }
export function drawWagon(pen, { s }, pulled, sway) {
  if (!pen.sees(HAUL.x + s - 1.4, HAUL.x + s + 1.4)) return
  pen.frame(s, 0, 0, () => {
    for (const x of [-BASE, BASE]) {
      pen.line(ring(x, AXLE, R + 0.004, 26), 0.026)
      pen.wheel(x, AXLE, R, -s / R, { spokes: 6, rim: 0.2 })
    }
    drawPiece(pen, WAGON)
    pen.line(ring(0, EYE, 0.055, 16), 0.024)
    // The mark under the eye shows the place on the rails.
    pen.shape([[-0.075, 0.35], [0.075, 0.35], [0, 0.2]])
    pen.g.fillStyle = PAINT
    pen.g.beginPath()
    for (const [x, y] of [[-0.05, 0.335], [0.05, 0.335], [0, 0.225]]) pen.g.lineTo(x, y)
    pen.g.fill()
    paintText(pen, `${LOADED} кг`, 0.52, 0.43, 0.13)
    pen.edge([[-HALF, TOP - 0.005], [HALF, TOP - 0.005]], 0.01)
    drawTassel(pen, CORD, TASSEL.bar, TASSEL.long, TUG * pulled, sway)
  })
}
