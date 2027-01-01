import { MEET } from '../meet.js'
import { drawChain, drawDrive, drawSlats, loopOf, sprocketOf } from './belts.js'
import { drawPiece, join, nut, piece, strap, timber } from './joinery.js'
import { arc, rect } from './shapes.js'
import { PAINT, drawSign } from './sign.js'
import { stone } from './tackle.js'

// The two belts on their trestles. Along the way in metres from the hatch, up from the ground.
const TEETH = 8, R = sprocketOf(TEETH), AXLE = MEET.top - 0.046 - R, DRUM = 0.155
// How far apart the feet of a trestle stand, and about how far the trestles.
const SPREAD = 0.2, EACH = 2.3
// The planks on which a box goes from belt to belt and from the belt to the hatch.
const plank = (x0, x1) => ({ solids: [[[x0, MEET.top - 0.034], [x0 + 0.03, MEET.top - 0.004], [x1 - 0.03, MEET.top - 0.004], [x1, MEET.top - 0.034]]], bolts: [[(x0 + x1) / 2, MEET.top - 0.02]] })

function trestle(x, seed) {
  const legs = [-1, 1].map((side) => timber([x + side * SPREAD, -0.2], [x + side * 0.045, AXLE], 0.062, { seed: seed + side, end: 0.055, wear: 0.07, count: 1 }))
  return join(
    ...legs, timber([x - 0.18, 0.27], [x + 0.18, 0.275], 0.05, { seed: seed + 3, wear: 0.06, count: 1 }),
    strap(x - 0.1, AXLE - 0.075, x + 0.1, AXLE + 0.052, [[x - 0.07, AXLE - 0.05], [x + 0.07, AXLE - 0.05], [x, AXLE + 0.026]]),
    { solids: [stone(x + SPREAD + 0.03, 0.015, 0.13, 0.08, seed)], bolts: [[x - 0.13, 0.272], [x + 0.13, 0.272]] },
  )
}
function buildBelt(x0, x1, seed) {
  const left = x0 + DRUM, right = x1 - DRUM, long = right - left, gaps = Math.max(1, Math.round((long - 0.7) / EACH)), feet = []
  for (let i = 0; i <= gaps; i++) feet.push(left + 0.35 + ((long - 0.7) * i) / gaps)
  // Every second field has a brace, so that the frame does not lean over.
  const braces = feet.slice(1).flatMap((x, i) => (i % 2 ? [] : [timber([feet[i] + 0.12, 0.3], [x - 0.06, AXLE - 0.03], 0.04, { seed: seed + i * 7, wear: 0.07, count: 1 })]))
  const beam = timber([left - 0.1, AXLE], [right + 0.1, AXLE], 0.1, { seed, wear: 0.05, count: 2 })
  const bearings = [left, right].map((x) => ({ solids: [rect(x - 0.075, AXLE - 0.07, x + 0.075, AXLE + 0.066)], lines: [arc(x, AXLE, 0.036, 0, Math.PI * 2, 14)], bolts: [-1, 1].flatMap((s) => [[x + s * 0.055, AXLE - 0.05], [x + s * 0.055, AXLE + 0.046]]) }))
  const idlers = []
  for (let x = left + 0.45; x < right - 0.3; x += 0.5) idlers.push(x)
  const hangers = idlers.map((x) => ({ ...nut(x, AXLE - 0.05, -1) }))
  // White arrows on the beam tell which way the belt runs.
  const arrows = feet.slice(1).map((x, i) => (feet[i] + x) / 2)
  return { x0, x1, chain: loopOf(left, right, R), frame: piece(join(...braces, beam, ...hangers, ...feet.map((x, i) => trestle(x, seed + 11 + i * 5)), ...bearings)), idlers, arrows }
}
const built = new Map()
// The belts of a night: both depend only on where the seam is.
function beltsOf(L) {
  if (!built.has(L)) built.set(L, [buildBelt(MEET.from, -L, 60), buildBelt(-L, -MEET.hole - 0.04, 90), piece(join(plank(-L - 0.1, -L + 0.1), plank(-MEET.hole - 0.17, -MEET.hole)))])
  return built.get(L)
}
function drawBelt(pen, { x0, x1, chain, frame, idlers, arrows }, offset) {
  if (!pen.sees(MEET.x + x0, MEET.x + x1)) return
  pen.frame(0, MEET.top, 0, () => {
    drawSlats(pen, chain, offset)
    drawChain(pen, chain, offset)
    for (const x of [chain.left, chain.right]) pen.wheel(x, chain.axle, R - 0.02, Math.PI / 2 - offset / R, { spokes: 4, rim: 0.2, hub: 0.3, teeth: TEETH })
  })
  const r = 0.032
  for (const x of idlers) if (pen.sees(MEET.x + x, MEET.x + x)) pen.wheel(x, MEET.top - 0.063 - r, r, -offset / r, { spokes: 2, hub: 0.4 })
  drawPiece(pen, frame)
  pen.frame(0, MEET.top, 0, () => drawDrive(pen, chain, offset, -MEET.top))
  for (const x of arrows) pen.line([[x - 0.045, AXLE + 0.026], [x + 0.02, AXLE], [x - 0.045, AXLE - 0.026]], 0.013, PAINT)
}
export function drawMeetBelts(pen, { q, offsets: [one, two] }, late) {
  const [first, second, planks] = beltsOf(q.L)
  drawBelt(pen, first, one - q.v * late)
  drawBelt(pen, second, two - q.u * late)
  drawPiece(pen, planks)
}

// The boards stand on posts behind the belts.
const BOARD = 2.55
const POST = piece(join(
  timber([0, -0.25], [0, BOARD], 0.085, { seed: 71, end: 0.062, knots: 3, wear: 0.06 }), strap(-0.055, 0.03, 0.055, 0.11, [[0, 0.07]]),
  { solids: [stone(0.09, 0.01, 0.15, 0.1, 5), stone(-0.09, 0, 0.12, 0.07, 9)] },
))
const FIRST = MEET.from + 1.35
export function drawBoards(pen, words) {
  for (const [x, rows, seed] of [[FIRST, words.first, 5], [-words.L / 2, words.second, 8]]) {
    if (!pen.sees(MEET.x + x - 2, MEET.x + x + 2)) continue
    pen.frame(x, 0, 0, () => drawPiece(pen, POST))
    drawSign(pen, x, 0, rows, { seed, size: 0.22, middle: BOARD })
  }
}
