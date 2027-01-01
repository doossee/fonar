import { CLOCK } from '../clock.js'
import { join, piece, plankEnds, strap, timber } from './joinery.js'
import { paintText } from './sign.js'
import { arc, rect } from './shapes.js'
import { stone } from './tackle.js'

// The jetty and the tall open frame of the clock that stands on it. All places are metres from the start of the place and from the deck.
const local = (x) => x - CLOCK.x
export const END = local(CLOCK.end), NAIL = { x: local(CLOCK.nail.x), y: CLOCK.nail.y }
export const LEFT = 14.05, RIGHT = 18.42, BEAM = 6.05, LANDING = local(CLOCK.landing)
// Where the rope of the pendulum runs under the beam to the crank, and where the one of the hook runs over it.
export const ROPE = { y: NAIL.y, r: 0.07, x: local(CLOCK.crank) + 0.13 }
export const WHEEL = { x: 17.4, y: 4.98, r: 0.4 }
export const HOOKS = { y: BEAM + 0.2, r: 0.09, from: WHEEL.x + 0.2 }

const pile = (x, seed) => join(timber([x, -2.4], [x, -0.14], 0.15, { seed, end: 0.13, knots: 1, wear: 0.09 }), strap(x - 0.085, -0.4, x + 0.085, -0.33, [[x, -0.365]]))
function jetty(x0, x1, piles, seed) {
  return piece(join(
    ...piles.map((x, i) => pile(x, seed + i)),
    timber([x0, -0.21], [x1, -0.21], 0.12, { seed: seed + 9, knots: 3, wear: 0.05, flat: 1 }),
    plankEnds(x0, x1, 0, 0.1, Math.round((x1 - x0) / 0.24), seed + 11),
  ))
}
export const JETTY = jetty(local(CLOCK.water) - 0.25, END, [7.3, 9.9, 12.4, LEFT, 16.3, RIGHT], 60)
export const LANDING_JETTY = jetty(local(CLOCK.over), local(CLOCK.bank) + 0.25, [22.3, 24.5], 90)

const FRAME = join(
  timber([LEFT, 0], [LEFT, BEAM], 0.17, { seed: 21, end: 0.14, knots: 4, wear: 0.05 }),
  timber([RIGHT, 0], [RIGHT, BEAM], 0.17, { seed: 22, end: 0.14, knots: 4, wear: 0.05 }),
  timber([LEFT + 0.05, 5.05], [LEFT + 0.9, BEAM - 0.04], 0.09, { seed: 23 }), timber([RIGHT + 0.05, 4.7], [RIGHT + 1.35, BEAM - 0.04], 0.1, { seed: 24 }),
  timber([RIGHT - 0.05, 5.4], [RIGHT - 0.6, BEAM - 0.04], 0.08, { seed: 25 }),
  timber([local(CLOCK.crank) - 0.2, BEAM + 0.02], [LANDING + 0.42, BEAM + 0.02], 0.21, { seed: 26, end: 0.17, knots: 6, wear: 0.05, count: 3 }),
  strap(LEFT - 0.1, BEAM - 0.09, LEFT + 0.1, BEAM + 0.13, [[LEFT, BEAM - 0.03], [LEFT, BEAM + 0.07]]),
  strap(RIGHT - 0.1, BEAM - 0.09, RIGHT + 0.1, BEAM + 0.13, [[RIGHT, BEAM - 0.03], [RIGHT, BEAM + 0.07]]),
  strap(LEFT - 0.1, 0.02, LEFT + 0.1, 0.16, [[LEFT - 0.05, 0.09], [LEFT + 0.05, 0.09]]), strap(RIGHT - 0.1, 0.02, RIGHT + 0.1, 0.16, [[RIGHT - 0.05, 0.09], [RIGHT + 0.05, 0.09]]),
  // The two irons that carry the counting wheel.
  { solids: [rect(WHEEL.x - 0.03, WHEEL.y, WHEEL.x + 0.03, BEAM), rect(WHEEL.x - 0.09, BEAM - 0.12, WHEEL.x + 0.09, BEAM - 0.07)], bolts: [[WHEEL.x - 0.06, BEAM - 0.095], [WHEEL.x + 0.06, BEAM - 0.095]] },
  { solids: [stone(RIGHT - 0.2, 0.03, 0.2, 0.13, 31)] },
)
export const FRAMEWORK = piece(FRAME)

// The lath along which the leaning rope lies until the cord is pulled. It is marked from the nail: a long line at every metre, a short one at
// every half. The frame of the drawing hangs in the nail with the lean of the rope.
const LONG = 5.38, SIDE = -0.085
export const LATH = piece(join(
  timber([SIDE, -0.22], [SIDE, -LONG], 0.09, { seed: 33, end: 0.08, knots: 0, wear: 0.03, count: 1 }),
  strap(SIDE - 0.05, -0.34, SIDE + 0.05, -0.26, [[SIDE, -0.3]]), strap(SIDE - 0.05, -LONG + 0.03, SIDE + 0.05, -LONG + 0.1, [[SIDE, -LONG + 0.065]]),
))
export function drawMarks(pen) {
  const size = Math.max(0.21, 12 / pen.scale())
  for (let half = 1; half <= 10; half++) {
    const whole = half % 2 === 0, y = -half / 2
    pen.line([[SIDE + (whole ? -0.045 : 0), y], [SIDE + 0.045, y]], 0.024, 'rgba(222,224,212,0.86)')
    if (!whole) continue
    pen.disc(SIDE - 0.05 - size * 0.52, y, size * 0.62)
    paintText(pen, `${half / 2}`, SIDE - 0.05 - size * 0.52, y, size)
  }
}
// The struts that hold the lath to the left post, given from the nail.
const at = (s) => [NAIL.x - Math.sin(CLOCK.lean) * s - 0.1, NAIL.y - Math.cos(CLOCK.lean) * s]
export const STRUTS = piece(join(...[1.45, 4.72].map((s, i) => timber([LEFT, at(s)[1] - 0.1], at(s), 0.06, { seed: 41 + i, knots: 0, count: 1 }))))

// The weight of the pendulum: iron, cast round, with an eye for the rope. Its middle is at (0, 0).
export const BOB = 0.2
export const WEIGHT = piece({
  solids: [arc(0, 0, BOB, 0, Math.PI * 2, 26), rect(-0.05, BOB - 0.03, 0.05, BOB + 0.045), rect(-0.022, BOB + 0.03, 0.022, BOB + 0.1)],
  lines: [arc(0, 0, BOB - 0.045, 2.2, 3.9, 8), [[-BOB * 0.98, 0.012], [BOB * 0.98, 0.012]], [[-BOB * 0.98, -0.012], [BOB * 0.98, -0.012]]],
  bolts: [[0, BOB + 0.075, 0.014]],
})
