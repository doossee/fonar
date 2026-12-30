import { TAU } from '../units.js'
import { DRUM } from '../drum.js'
import { UPPER } from '../world.js'
import { during, mix, smooth } from './ease.js'
import { drawPiece, join, piece } from './joinery.js'
import { arc, mirror, polar, rect, ring } from './shapes.js'

// The lever on the bank that tells how many weights go under the drum. Its own frame begins at the pin on which it turns.
const PIN = { x: DRUM.lever, y: UPPER + 0.13 }
const PLACES = DRUM.hooks.length + 1, STEP = 0.29
// The turn of the lever, to the left from upright, that calls for so many weights.
export const placed = (set) => ((PLACES - 1) / 2 - set) * STEP
const UPRIGHT = TAU / 4
const QUADRANT = { in: 0.29, out: 0.4, half: 0.83 }

// Gaps are cut into the quadrant for the pawl. It hangs beside the shaft of the lever, so each gap is as far beside its number.
const PAWL = { aside: 0.105, tip: 0.37, half: 0.024 }
const GAPS = Array.from({ length: PLACES }, (_, set) => UPRIGHT + placed(set) - PAWL.aside)
  .flatMap((a) => [[0.05, 0], [0.03, -0.032], [-0.03, -0.032], [-0.05, 0]].map(([turn, deep]) => polar(QUADRANT.out + deep, a + turn)))
// Its left end, with the corners taken off.
const END = [[QUADRANT.in + 0.02, 0], [QUADRANT.out - 0.02, 0], [QUADRANT.out, -0.04]].map(([r, turn]) => polar(r, UPRIGHT + QUADRANT.half + turn))
const SECTOR = piece(join(
  {
    solids: [[[-0.3, -0.16], [0.3, -0.16], [0.29, -0.1], [0.13, -0.085], [0.05, 0.03], [-0.05, 0.03], [-0.13, -0.085], [-0.29, -0.1]]],
    lines: [[[-0.27, -0.112], [-0.135, -0.1], [-0.065, 0]], [[0.27, -0.112], [0.135, -0.1], [0.065, 0]]],
    bolts: [[-0.24, -0.118], [0.24, -0.118]],
  },
  ...[1, -1].map((side) => ({
    solids: [[[side * 0.17, -0.105], [side * 0.205, -0.105], [side * 0.252, 0.24], [side * 0.222, 0.25]]],
  })),
  {
    solids: [[...END, ...GAPS, ...mirror(END), ...arc(0, 0, QUADRANT.in, UPRIGHT - QUADRANT.half + 0.05, UPRIGHT + QUADRANT.half - 0.05, 14)]],
    lines: [arc(0, 0, QUADRANT.in + 0.012, UPRIGHT - QUADRANT.half + 0.05, UPRIGHT + QUADRANT.half - 0.05, 14)],
  },
))
// The numbers of the places stand on the quadrant, and the lever has an eye through which its own can be read.
const NUMBER = { r: 0.337, size: 0.058, eye: 0.035 }
// The handle seen from the pin upwards, with the trigger and the rod of the latch beside it.
const GRIP = 0.86
const shaft = [[0.028, -0.1], [0.03, 0], [0.022, 0.2], [0.017, 0.7], [0.022, 0.745], [0.026, 0.79], [0.021, 0.9], [0.026, 0.93], [0.016, 0.952], [0, 0.957]]
const LEVER = piece(join(
  {
    solids: [[...shaft, ...mirror(shaft)], ring(0, 0, 0.044, 28), ring(0, NUMBER.r, NUMBER.eye + 0.012, 28)],
    lines: [ring(0, 0, 0.03, 28), ring(0, NUMBER.r, NUMBER.eye, 28), [[-0.02, 0.75], [0.02, 0.75]], [[-0.022, 0.905], [0.022, 0.905]]], bolts: [[0, 0, 0.018]],
  },
))
const atPawl = (r, turn) => polar(r, UPRIGHT - PAWL.aside + turn)
const LATCH = piece({
  solids: [
    rect(0.034, 0.41, 0.042, 0.78),
    [[PAWL.tip, -1], [0.402, -1.8], [0.43, -1.8], [0.437, 0], [0.43, 1.8], [0.402, 1.8], [PAWL.tip, 1]].map(([r, share]) => atPawl(r, share * PAWL.half)),
    [[0.018, 0.77], [0.05, 0.775], [0.062, 0.83], [0.066, 0.9], [0.056, 0.9], [0.05, 0.84], [0.036, 0.795], [0.018, 0.79]],
  ],
})
const EYELETS = piece({ solids: [rect(-0.02, 0.5, 0.048, 0.52), rect(-0.02, 0.68, 0.048, 0.7)] })

// The bar goes from the foot of the lever along the ground and then down into it, towards the shaft.
const FOOT = 0.09, RUN = { y: -0.07, to: 0.98 }
const GUIDES = piece({
  solids: [
    ...[0.42, 0.72].flatMap((x) => [[[x - 0.03, -0.16], [x + 0.03, -0.16], [x + 0.012, RUN.y - 0.008], [x - 0.012, RUN.y - 0.008]], ring(x, RUN.y - 0.022, 0.018, 10)]),
    [[RUN.to - 0.06, -0.16], [RUN.to + 0.16, -0.16], [RUN.to + 0.15, -0.075], [RUN.to + 0.06, -0.035], [RUN.to - 0.05, -0.035]],
  ],
  bolts: [[RUN.to + 0.1, -0.115]],
})

// How the lever stands `since` seconds after the hand has gone out to it: its turn, and how far the pawl is out of its gap. The
// lever waits for the hand; over a long way it falls on by itself. At the end it knocks and trembles for a moment.
const WAITS = 0.09
export function swung({ from, to }, since) {
  const t = since - WAITS, lasts = 0.22 + 0.17 * Math.abs(to - from), after = Math.max(0, t - lasts)
  const knock = 0.014 * Math.sign(to - from) * Math.exp(-15 * after) * Math.sin(55 * after)
  return { angle: mix(from, to, smooth(t / lasts)) + knock, lift: during(t, -0.05, lasts + 0.02, 0.05) }
}
export function gripAt(angle) {
  const [x, y] = polar(GRIP, UPRIGHT + angle)
  return { x: PIN.x + x, y: PIN.y + y }
}
function drawNumbers(pen) {
  for (let set = 0; set < PLACES; set++) pen.engrave(String(set), ...polar(NUMBER.r, UPRIGHT + placed(set)), NUMBER.size)
}
export function drawSelector(pen, { angle, lift }) {
  if (!pen.sees(PIN.x - 0.6, PIN.x + 1.3)) return
  const { g } = pen
  pen.frame(PIN.x, PIN.y, 0, () => {
    drawPiece(pen, SECTOR, 0.009)
    drawNumbers(pen)
    const [x, y] = polar(FOOT, UPRIGHT + angle + Math.PI)
    pen.line([[x, y], [0.3, RUN.y], [RUN.to + 0.02 + x, RUN.y]], 0.018)
    drawPiece(pen, GUIDES, 0.009)
    pen.frame(0, 0, angle, () => {
      pen.frame(0, lift * 0.045, 0, () => drawPiece(pen, LATCH, 0.007))
      drawPiece(pen, LEVER, 0.009)
      drawPiece(pen, EYELETS, 0.007)
    })
    g.beginPath()
    g.arc(...polar(NUMBER.r, UPRIGHT + angle), NUMBER.eye, 0, TAU)
    g.clip()
    drawNumbers(pen)
  })
}
