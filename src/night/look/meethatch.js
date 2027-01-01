import { number } from '../lessons.js'
import { MEET } from '../meet.js'
import { TAU } from '../units.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { random, wind } from './parts.js'
import { polar, rect, ring } from './shapes.js'
import { PAINT, drawSign } from './sign.js'
import { stone } from './tackle.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'

// The hatch with its lid, the pan under it, the straw behind it, and the clock. Metres from the middle of the hatch and from the ground.
const { top: TOP, hole: HOLE, deep: DEEP, sinks: SINKS } = MEET
const FRAME = piece(join(
  ...[-1, 1].flatMap((side) => [
    timber([side * (HOLE + 0.05), -0.25], [side * (HOLE + 0.05), TOP - 0.01], 0.07, { seed: 81 + side, wear: 0.05, count: 1 }),
    strap(side * (HOLE + 0.05) - 0.045, TOP - 0.1, side * (HOLE + 0.05) + 0.045, TOP - 0.004, [[side * (HOLE + 0.05), TOP - 0.05]]),
    { solids: [stone(side * (HOLE + 0.09), 0, 0.17, 0.09, 13 + side)] },
  ]),
))
const FLAP = piece(join(timber([0, -0.02], [HOLE - 0.008, -0.02], 0.034, { seed: 85, wear: 0.03, count: 1 }), strap(0.03, -0.04, 0.09, 0.0, [[0.06, -0.02]]), strap(HOLE - 0.075, -0.04, HOLE - 0.025, 0.0, [[HOLE - 0.05, -0.02]])))
export function drawHatch(pen, open) {
  for (const side of [-1, 1]) pen.flipped(side * HOLE, TOP - 0.004, -side, () => {
    pen.frame(0, 0, -open * 1.5, () => drawPiece(pen, FLAP))
    pen.disc(0, -0.018, 0.024)
    pen.bolts([[0, -0.018]], 0.008)
  })
  drawPiece(pen, FRAME)
}

// A scale beam: the box sinks with the pan on its left end, and the right end draws the wire of the gate.
const PIVOT = { x: 0.93, y: 0.26 }, RIGHT = 0.76, WIRE = 0.1, GATE_WIRE = MEET.gate - 0.72
const SCALE = piece(join(
  timber([-PIVOT.x, 0], [RIGHT, 0], 0.07, { seed: 91, end: 0.055, wear: 0.05 }),
  strap(-0.06, -0.045, 0.06, 0.045, [[0, 0]]), strap(RIGHT - 0.07, -0.036, RIGHT, 0.036, [[RIGHT - 0.035, 0]]),
  { solids: [[[RIGHT - 0.24, -0.02], [RIGHT - 0.1, -0.02], [RIGHT - 0.09, -0.15], [RIGHT - 0.25, -0.15]]], lines: [[[RIGHT - 0.24, -0.05], [RIGHT - 0.1, -0.05]]] },
))
const STAND = piece(join(timber([PIVOT.x - 0.17, -0.12], [PIVOT.x - 0.01, PIVOT.y + 0.02], 0.055, { seed: 93, count: 1 }), timber([PIVOT.x + 0.17, -0.12], [PIVOT.x + 0.01, PIVOT.y + 0.02], 0.055, { seed: 94, count: 1 })))
const PAN = piece(join(
  { solids: [[[-0.25, -0.035], [0.25, -0.035], [0.27, 0.03], [0.245, 0.03], [0.23, 0], [-0.23, 0], [-0.245, 0.03], [-0.27, 0.03]]], lines: [[[-0.22, -0.018], [0.22, -0.018]]] },
  { solids: [[[-0.05, -0.03], [0.05, -0.03], [0.02, -0.13], [-0.02, -0.13]]], bolts: [[0, -0.11, 0.02]] },
))
export function drawPan(pen, sunk) {
  const down = SINKS * sunk, y = TOP - DEEP - down, tilt = Math.asin(down / PIVOT.x), end = { x: PIVOT.x + Math.cos(tilt) * (RIGHT - 0.035), y: PIVOT.y + Math.sin(tilt) * RIGHT }
  drawPiece(pen, STAND)
  pen.line([[end.x, end.y], [end.x, WIRE + 0.02], [end.x + 0.05, WIRE], [GATE_WIRE, WIRE]], 0.013)
  pen.wheel(end.x + 0.055, WIRE + 0.055, 0.055, -down * 9, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.frame(PIVOT.x, PIVOT.y, tilt, () => drawPiece(pen, SCALE))
  pen.disc(PIVOT.x, PIVOT.y, 0.035)
  pen.bolts([[PIVOT.x, PIVOT.y]], 0.011)
  pen.frame(0, y, 0, () => drawPiece(pen, PAN))
}

// Behind the hatch a short table with rollers leads into a bundle of straw before a stop.
const TABLE = { from: HOLE + 0.1, to: 1.2 }, ROLLERS = [0.48, 0.6, 0.72, 0.84]
const STOP = piece(join(
  timber([1.12, -0.2], [1.12, TOP + 0.36], 0.07, { seed: 97, end: 0.06, wear: 0.05, count: 1 }),
  timber([TABLE.from - 0.05, TOP - 0.1], [TABLE.to, TOP - 0.1], 0.06, { seed: 98, wear: 0.04 }),
  strap(1.075, TOP - 0.145, 1.165, TOP - 0.055, [[1.12, TOP - 0.1]]),
))
const STRAW = (() => {
  const next = random(77), stalks = []
  for (let i = 0; i < 54; i++) {
    const y = next(), from = next() * 0.28, long = 0.55 + next() * 0.6
    stalks.push([[from, y + (next() - 0.5) * 0.12], [Math.min(1.08, from + long), y + (next() - 0.5) * 0.12]])
  }
  // Loose ends that stand out.
  for (let i = 0; i < 22; i++) {
    const y = next()
    stalks.push([[0.12, y], [-0.16 - next() * 0.22, y + (next() - 0.6) * 0.16]])
  }
  return stalks
})()
// `box` is the right side of a box that lies in it, or null.
export function drawStraw(pen, box) {
  const right = 1.09, left = Math.max(0.8, Math.min(1, (box ?? 0) - 0.02)), low = TOP - 0.07, high = 0.38 + (left - 0.8) * 0.2, wide = right - left
  const at = ([u, v]) => [left + u * wide, low + v * high]
  pen.shape([[left + 0.02, low], [right, low], [right, low + high * 0.96], [left + wide * 0.5, low + high], [left + 0.03, low + high * 0.92], [left - 0.012, low + high * 0.5]])
  pen.g.lineCap = 'round'
  for (const stalk of STRAW.slice(54)) pen.line(stalk.map(at), 0.009)
  pen.g.lineCap = 'butt'
  pen.trace(STRAW.slice(0, 54).map((stalk) => stalk.map(at)), 0.0065)
  for (const v of [0.28, 0.7]) pen.line([[left - 0.005, low + high * v], [right + 0.02, low + high * v]], 0.018)
}
export function drawTable(pen, rolled) {
  for (const x of ROLLERS) pen.wheel(x, TOP - 0.036, 0.034, -rolled / 0.034, { spokes: 3, rim: 0.3, hub: 0.4 })
  drawPiece(pen, STOP)
}

// The clock: one round of its only hand takes twelve seconds, and a white notch with an iron catch stands at the time of the night.
const ROUND = 12, DIAL = { y: 1.98, r: 0.43 }, HIGH = 2.62
// The tassel hangs a hand before whoever has come to it.
const CORD = { x: MEET.cord - 0.26 - MEET.clock, y: 1.92, long: 0.66 }
export const CLOCK = { x: MEET.clock, ...DIAL }
export const handAt = (seconds) => Math.PI / 2 - (TAU * seconds) / ROUND
const POST = piece(join(
  timber([0, -0.3], [0, HIGH], 0.105, { seed: 101, end: 0.075, knots: 3, wear: 0.05 }),
  strap(-0.066, 0.03, 0.066, 0.12, [[-0.03, 0.075], [0.03, 0.075]]), { solids: [stone(0.12, 0.01, 0.19, 0.12, 21), stone(-0.13, 0, 0.15, 0.09, 24)] },
  // The iron arm of the cord.
  { solids: [rect(0, CORD.y - 0.014, CORD.x + 0.03, CORD.y + 0.014), [[0.36, CORD.y - 0.16], [0.4, CORD.y - 0.18], [CORD.x, CORD.y], [CORD.x - 0.06, CORD.y]]] },
))
const FACE = (() => {
  const { r } = DIAL, boards = [-0.22, 0, 0.21].map((x) => [[x, -Math.sqrt(r * r - x * x) + 0.06], [x + 0.004, 0], [x, Math.sqrt(r * r - x * x) - 0.06]])
  return piece({ solids: [ring(0, 0, r, 48)], lines: [ring(0, 0, r - 0.03, 48), ...boards], bolts: [0.6, 2.5, 3.8, 5.6].map((a) => polar(r - 0.015, a)) })
})()
export const cordGrip = (pulled) => ({ x: MEET.x + MEET.clock + CORD.x, y: tasselGrip(CORD.y, CORD.long, TUG * pulled) })
export function drawClock(pen, { q, time }, pulled, world) {
  const now = Math.min(time, q.T), notch = handAt(q.T), { r } = DIAL
  pen.frame(MEET.clock, 0, 0, () => {
    // The wire that lets the lid fall.
    pen.line([[-0.1, DIAL.y - 0.3], [HOLE + 0.02 - MEET.clock, TOP + 0.06], [HOLE + 0.02 - MEET.clock, TOP - 0.02]], 0.011)
    drawPiece(pen, POST)
    pen.frame(0, DIAL.y, 0, () => {
      drawPiece(pen, FACE)
      for (let i = 0; i < ROUND; i++) pen.line([polar(r - (i % 3 ? 0.075 : 0.11), handAt(i)), polar(r - 0.042, handAt(i))], i % 3 ? 0.012 : 0.02, PAINT)
      pen.frame(0, 0, notch, () => {
        pen.shape([[r - 0.03, -0.035], [r + 0.075, -0.028], [r + 0.075, 0.028], [r - 0.03, 0.035]])
        pen.g.fillStyle = PAINT
        pen.g.beginPath()
        for (const point of [[r - 0.15, 0], [r + 0.05, -0.032], [r + 0.05, 0.032]]) pen.g.lineTo(...point)
        pen.g.fill()
      })
      pen.frame(0, 0, handAt(now), () => {
        pen.line([[0.04, 0], [0.285, 0]], 0.024, PAINT)
        pen.line([[0.05, 0], [0.24, 0]], 0.008)
        pen.disc(0, 0, 0.042)
        pen.bolts([[0, 0]], 0.013)
      })
    })
    pen.wheel(CORD.x - 0.05, CORD.y + 0.045, 0.045, -pulled * 3, { spokes: 3, rim: 0.3, hub: 0.4 })
    drawTassel(pen, CORD.x, CORD.y, CORD.long, TUG * pulled, wind(world, MEET.x + MEET.cord) * 0.014)
    drawSign(pen, 0, 0, ['люк через', `${number(q.T)} с`], { seed: 17, size: 0.22, middle: Math.max(HIGH + 0.18, DIAL.y + r + 0.12 + 1.1 * Math.max(0.22, 12 / pen.scale())) })
  })
}
// Where the wire to the carriage leaves the clock.
export const WIRE_END = [MEET.clock - 0.2, DIAL.y + 0.02]
