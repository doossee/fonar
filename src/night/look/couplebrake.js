import { COUPLE } from '../couple.js'
import { number } from '../lessons.js'
import { TAU } from '../units.js'
import { crankHandle, drawCrank } from './crank.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { arc, ring } from './shapes.js'
import { PAINT, drawSign } from './sign.js'

// The brake: a long bar lies beside the rail and is lifted against the wheels. A drum with pegs turns while it grips, and the white peg,
// which the crank has set, throws it off again.
const { grip: GRIP } = COUPLE, FROM = GRIP - 0.5, TO = -0.25, DRUM = { x: 0.5, y: 0.98, r: 0.21 }
const MOST = 3, SWEEP = TAU * 0.82, TRIP = Math.PI * 0.5
const LINKS = Array.from({ length: 6 }, (_, i) => FROM + 0.55 + i * 1.1)
const BEAM = piece(join(
  timber([FROM, 0], [TO, 0], 0.1, { seed: 541, wear: 0.03, count: 2 }),
  ...LINKS.map((x) => strap(x - 0.05, -0.054, x + 0.05, 0.054, [[x - 0.025, 0], [x + 0.025, 0]])),
  { solids: [[[FROM - 0.12, 0.01], [FROM, -0.05], [FROM, 0.05], [FROM - 0.1, 0.03]]] },
))
const DISC = piece({
  solids: [ring(0, 0, DRUM.r, 30), ...Array.from({ length: 12 }, (_, i) => {
    const a = TRIP + (i / 12) * TAU, [c, s] = [Math.cos(a), Math.sin(a)], on = (r, side) => [c * r - s * side, s * r + c * side]
    return [on(DRUM.r - 0.01, -0.014), on(DRUM.r + 0.045, -0.01), on(DRUM.r + 0.045, 0.01), on(DRUM.r - 0.01, 0.014)]
  })],
  lines: [ring(0, 0, DRUM.r - 0.03, 30), ring(0, 0, 0.07, 14)], bolts: [[0, 0, 0.03], [0.12, 0, 0.012], [-0.12, 0, 0.012], [0, 0.12, 0.012], [0, -0.12, 0.012]],
})
const STAND = piece(join(
  timber([DRUM.x, -0.3], [DRUM.x, DRUM.y + 0.03], 0.085, { seed: 551, wear: 0.05, count: 2 }), timber([DRUM.x - 0.02, 0.5], [0.02, 0.86], 0.05, { seed: 552, count: 1 }),
  strap(DRUM.x - 0.05, DRUM.y - 0.1, DRUM.x + 0.05, DRUM.y - 0.02),
))
const TRIPPER = piece({ solids: [[[-0.03, -0.02], [0.24, -0.012], [0.24, 0.014], [-0.03, 0.022]], [[0.2, -0.06], [0.235, -0.06], [0.24, 0.01], [0.2, 0.01]], ring(0, 0, 0.034)], bolts: [[0, 0, 0.018]] }, false)
const POST = { x: GRIP + 2.55, y: 2.42 }
const SIGNPOST = piece(timber([POST.x, -0.3], [POST.x, POST.y + 0.1], 0.075, { seed: 556, wear: 0.06, end: 0.065, knots: 2 }))

const turnOf = (seconds) => (seconds / MOST) * SWEEP
export const brakeHandle = (set) => {
  const { x, y } = crankHandle(GRIP, 0, -turnOf(set) * 2)
  return { x, y }
}
// `notch` is what the counter shows, `set` where the moving parts are by now, `worked` are the seconds that the brake has gripped by now, `gripping` how far the bar is up, 0 to 1.
export function drawBrake(pen, { q }, notch, set, worked, gripping) {
  drawPiece(pen, SIGNPOST)
  drawSign(pen, POST.x, 0, ['тормоз', `${number(q.F)} Н`], { seed: 31, size: 0.24, middle: POST.y })
  const lift = gripping * 0.1
  for (const x of LINKS) pen.line([[x - 0.12, -0.06], [x, 0.0 + lift]], 0.03)
  pen.frame(0.05 * gripping, 0.0 + lift, 0, () => drawPiece(pen, BEAM))
  pen.frame(GRIP, 0, 0, () => {
    // From the tripping lever a rod goes down to the bar.
    drawPiece(pen, STAND)
    const thrown = gripping > 0.02 ? 0 : 0.16
    pen.line([[DRUM.x + 0.3, DRUM.y + DRUM.r + 0.12 - thrown * 0.1], [DRUM.x + 0.3, lift]], 0.018)
    pen.frame(DRUM.x, DRUM.y, turnOf(worked) , () => {
      drawPiece(pen, DISC)
      const a = TRIP - turnOf(set), out = DRUM.r + 0.06
      pen.line([[Math.cos(a) * 0.12, Math.sin(a) * 0.12], [Math.cos(a) * out, Math.sin(a) * out]], 0.034, PAINT)
    })
    pen.frame(DRUM.x + 0.24, DRUM.y + DRUM.r + 0.12, Math.PI + thrown, () => drawPiece(pen, TRIPPER))
    pen.disc(DRUM.x + 0.3, DRUM.y + DRUM.r + 0.12, 0.024)
    const chain = [arc(0, 0.95, 0.07, 1.3, 1.8, 3), arc(DRUM.x, DRUM.y, 0.07, 1.3, 1.8, 3)].map((points) => points[1])
    pen.chain([chain[0], chain[1]], turnOf(set) * 0.07, 0.035)
    pen.chain([[0, 0.88], [DRUM.x, DRUM.y - 0.07]], -turnOf(set) * 0.07, 0.035)
  })
  drawCrank(pen, GRIP, 0, -turnOf(set) * 2, `${number(notch, 2)} с`)
}
