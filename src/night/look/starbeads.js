import { clockOf } from '../pebble.js'
import { number } from '../lessons.js'
import { STAR } from '../star.js'
import { ROUNDS } from '../tasks/star.js'
import { UPPER } from '../world.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { MAST } from './mast.js'
import { wind } from './parts.js'
import { beadAt } from './pebblesling.js'
import { ARM, GROUND, PIN } from './rig.js'
import { arc, rect, ring } from './shapes.js'
import { PAINT, drawSign } from './sign.js'
import { plateSeen } from './starstep.js'
import { stone } from './tackle.js'
import { LEFT } from './wire.js'

// The counting frame on the left bank, metres from the foot of its post. Five beads on a rod, a clock beside them, a bell line that E
// pulls, and over it two boards with what has been measured for good.
const X = STAR.x + STAR.beads
const RAIL = { y: 1.52, from: -0.3, to: 0.78 }, CLOCK = { x: -0.6, y: 1.53, r: 0.2 }, BEAD = 0.062, BOARDS = 2.36
const FRAME = piece(join(
  timber([0.2, -0.3], [0.2, 2.64], 0.1, { seed: 71, wear: 0.05, end: 0.075, knots: 3 }),
  { solids: [stone(0.06, 0.01, 0.16, 0.11, 4), stone(0.36, 0.01, 0.2, 0.13, 8)] },
  timber([-0.8, BOARDS + 0.05], [1.02, BOARDS + 0.05], 0.05, { seed: 78 }),
  timber([-0.84, RAIL.y - 0.21], [0.92, RAIL.y - 0.21], 0.06, { seed: 72, wear: 0.05 }),
  timber([-0.36, RAIL.y + 0.2], [0.92, RAIL.y + 0.2], 0.05, { seed: 73, wear: 0.05 }),
  timber([RAIL.from - 0.04, RAIL.y - 0.25], [RAIL.from - 0.04, RAIL.y + 0.25], 0.05, { seed: 74 }),
  timber([RAIL.to + 0.05, RAIL.y - 0.25], [RAIL.to + 0.05, RAIL.y + 0.25], 0.05, { seed: 75 }),
  timber([0.2, 0.86], [-0.42, RAIL.y - 0.23], 0.045, { seed: 76 }), timber([0.2, 0.86], [0.76, RAIL.y - 0.23], 0.045, { seed: 77 }),
  strap(0.142, RAIL.y - 0.25, 0.258, RAIL.y - 0.17, [[0.17, RAIL.y - 0.21], [0.23, RAIL.y - 0.21]]), strap(0.146, 0.8, 0.254, 0.88, [[0.2, 0.84]]),
  strap(0.148, 0.03, 0.252, 0.12, [[0.2, 0.075]]),
))
const EYES = rect(-0.012, -0.03, 0.012, 0.03)
function drawBeads(pen, pebble) {
  pen.line([[RAIL.from, RAIL.y], [RAIL.to, RAIL.y]], 0.014)
  pen.trace([[[RAIL.from, RAIL.y + 0.004], [RAIL.to, RAIL.y + 0.004]]], 0.005)
  for (let i = 0; i < ROUNDS; i++) {
    // Those that wait lie at the right end, and one after another goes over to the left.
    const waits = RAIL.to - 0.02 - BEAD * (2 * (ROUNDS - 1 - i) + 1), gone = RAIL.from + 0.03 + BEAD * (2 * i + 1), x = waits + (gone - waits) * beadAt(pebble, i)
    pen.disc(x, RAIL.y, BEAD)
    pen.rimRound(x, RAIL.y, BEAD, 0.014)
    pen.line(ring(x, RAIL.y, BEAD - 0.012, 18), 0.008, PAINT)
    pen.frame(x, RAIL.y, 0, () => pen.shape(EYES))
  }
}
// Its hand goes round once in fifteen seconds; every second has a line.
function drawClock(pen, seconds) {
  pen.frame(CLOCK.x, CLOCK.y, 0, () => {
    const { r } = CLOCK, turn = (s) => Math.PI / 2 - (s / 15) * Math.PI * 2, at = (s, far) => [Math.cos(turn(s)) * far, Math.sin(turn(s)) * far]
    pen.disc(0, 0, r)
    pen.disc(0, r + 0.02, 0.03)
    for (let s = 0; s < 15; s++) pen.line([at(s, r - 0.02), at(s, r - (s % 5 ? 0.045 : 0.07))], s % 5 ? 0.008 : 0.016, PAINT)
    pen.line([at(seconds, -0.04), at(seconds, r - 0.05)], 0.018, PAINT)
    pen.disc(0, 0, 0.02)
    pen.rimRound(0, 0, r, 0.014)
  })
}
// The line from the feather comes along the wire, over a small wheel on the mast, and down to the frame.
const WHEEL = [-MAST.x + 0.11, ARM.y - 0.36], CLIPS = LEFT.filter((_, i) => i % 14 === 7)
const LINE = [...LEFT.map(([x, y]) => [x, y - 0.055]), [-PIN.x - 0.1, PIN.y - 0.32], WHEEL]
export function drawSignalLine(pen, time) {
  pen.line(LINE, 0.009)
  for (const [x, y] of CLIPS) pen.line([[x, y + 0.012], [x, y - 0.064]], 0.012)
  const end = [STAR.beads + 0.84, GROUND + RAIL.y + 0.24], middle = [(WHEEL[0] + end[0]) / 2 + wind(time, X) * 0.02, (WHEEL[1] + end[1]) / 2 - 0.12]
  pen.line([WHEEL, middle, end], 0.011)
  pen.wheel(...WHEEL, 0.05, 0, { spokes: 3, rim: 0.3, hub: 0.4 })
}
// The bell line hangs from the frame on the right; the hand draws it down a little.
const PULL = { x: 0.9, y: RAIL.y - 0.24, long: 0.42 }
const tugOf = ({ state, time }) => (state === 'draws' ? Math.sin(Math.min(1, time / 0.4) * Math.PI) * 0.1 : 0)
export const beadsGrip = ({ pebble }) => ({ x: X + PULL.x, y: UPPER + PULL.y - PULL.long + 0.08 - tugOf(pebble) })
export function drawStarBeads(pen, { pebble, star }, time) {
  if (!pen.sees(X - 2, X + 2)) return
  pen.frame(X, UPPER, 0, () => {
    drawPiece(pen, FRAME)
    drawBeads(pen, pebble)
    drawClock(pen, clockOf(pebble) ?? 0)
    const sway = wind(time, X) * 0.012, low = PULL.y - PULL.long - tugOf(pebble)
    pen.rope([[PULL.x, PULL.y], [PULL.x + sway, low + 0.1]], 0.018)
    pen.line(arc(PULL.x + sway, low + 0.05, 0.045, 0, Math.PI * 2, 12), 0.018)
    const { r, R } = pebble.q
    pen.g.save()
    pen.g.globalAlpha *= plateSeen(pen, star)
    drawSign(pen, -0.52, 0, ['до камешка', `${number(r)} м`], { seed: 5, size: 0.24, middle: BOARDS })
    drawSign(pen, 0.8, 0, ['до шеста', `${number(R)} м`], { seed: 9, size: 0.24, middle: BOARDS })
    pen.g.restore()
  })
}
