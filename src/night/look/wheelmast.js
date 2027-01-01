import { GATE_WHEEL } from '../lands/wheel.js'
import { number } from '../lessons.js'
import { CIRCLE, turnsOf } from '../tasks/wheel.js'
import { WHEEL } from '../wheel.js'
import { UPPER } from '../world.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { INK, random, rough } from './parts.js'
import { drawPlate } from './plate.js'
import { PAINT, drawSign } from './sign.js'
import { rect } from './shapes.js'
import { stone } from './tackle.js'

// The mast with the bar, from the axle: the bar slides along it and hangs on one chain with the gate. The nets are here as well.
const { y: Y } = WHEEL, GROUND = UPPER - Y
export const MAST = { x: 3.5, top: 4.42, half: 0.085 }
const ZERO = WHEEL.grip, REACH = [-2.95, 3.5], GRIPS = [-CIRCLE, CIRCLE]
const POST = piece(join(
  timber([MAST.x, GROUND - 0.3], [MAST.x, MAST.top], 0.17, { seed: 71, end: 0.13, knots: 5, count: 3, wear: 0.04 }),
  { solids: [stone(MAST.x - 0.2, GROUND + 0.02, 0.22, 0.14, 4), stone(MAST.x + 0.18, GROUND + 0.03, 0.25, 0.17, 9)] },
  strap(MAST.x - 0.095, GROUND + 0.12, MAST.x + 0.095, GROUND + 0.22, [[MAST.x - 0.05, GROUND + 0.17], [MAST.x + 0.05, GROUND + 0.17]]),
  strap(MAST.x - 0.08, MAST.top - 0.13, MAST.x + 0.08, MAST.top - 0.03, [[MAST.x, MAST.top - 0.08]]),
  { solids: [rect(MAST.x - 0.03, MAST.top - 0.02, MAST.x + 0.03, MAST.top + 0.1)] },
))
const CHAIN = 0.115
export function drawMast(pen, { sink, q }) {
  drawPiece(pen, POST)
  // The staff in white paint: a stroke for every half metre, and a long one at zero.
  for (let i = 0; i <= 7; i++) pen.line([[MAST.x - (i ? 0.06 : 0.22), ZERO + i / 2], [MAST.x - (i ? (i % 2 ? 0.03 : 0.0) : -0.07), ZERO + i / 2]], i ? 0.018 : 0.05, i ? PAINT : INK)
  // Tonight's way from there up to the bar, with an arrow at its end.
  const high = ZERO + q.H
  for (const y of [ZERO, high]) pen.line([[MAST.x - 0.18, y], [MAST.x + 0.07, y]], 0.024, PAINT)
  pen.line([[MAST.x + 0.03, ZERO + 0.02], [MAST.x + 0.03, high - 0.03]], 0.016, PAINT)
  pen.line([[MAST.x - 0.01, high - 0.12], [MAST.x + 0.03, high - 0.015], [MAST.x + 0.07, high - 0.12]], 0.016, PAINT)
  drawPlate(pen, MAST.x - 0.2, ZERO - 0.17, '0', { half: 0.13, high: 0.25, size: 0.24 })
  // The chain of the bar goes over the wheel at the top and down on the other side to the drum of the gate.
  const bar = ZERO + q.H - sink
  pen.chain([[MAST.x - CHAIN, bar + 0.2], [MAST.x - CHAIN, MAST.top + 0.06]], sink, 0.055)
  pen.chain([[MAST.x + CHAIN, MAST.top + 0.06], [MAST.x + CHAIN, GROUND + 0.34]], sink, 0.055)
  pen.wheel(MAST.x, MAST.top + 0.08, CHAIN, -sink / CHAIN, { spokes: 4, rim: 0.26, hub: 0.32 })
  pen.wheel(MAST.x + 0.02, GROUND + 0.34, 0.12, -sink / 0.12, { spokes: 4, rim: 0.26, hub: 0.32 })
  pen.line([[MAST.x + 0.1, GROUND + 0.27], [GATE_WHEEL.x - WHEEL.x - 0.4, GROUND + 0.1]], 0.014)
}
const COLLAR = piece(join(
  { solids: [rect(MAST.x - 0.12, -0.09, MAST.x + 0.11, 0.24)], lines: [[[MAST.x - 0.1, -0.06], [MAST.x + 0.09, -0.06]], [[MAST.x - 0.1, 0.21], [MAST.x + 0.09, 0.21]]], bolts: [[MAST.x - 0.07, 0], [MAST.x + 0.06, 0], [MAST.x - 0.07, 0.15], [MAST.x + 0.06, 0.15]] },
))
// The bar itself reaches over the whole wheel, so that it does not tell on which side somebody rises. `bend` is how far it gives way at the hands.
export function drawBar(pen, { sink, bend, q }) {
  const y = ZERO + q.H - sink, [from, to] = REACH, hands = turnsOf(q) * CIRCLE, bow = (x) => bend * Math.exp(-(((x - hands) / 1.3) ** 2))
  const rod = Array.from({ length: 27 }, (_, i) => { const x = to + ((from - to) * i) / 26; return [x, bow(x)] })
  pen.frame(0, y, 0, () => {
    pen.line([[to - 0.05, 0.21], [1.5, bow(1.5) + 0.01]], 0.026)
    pen.line(rod, 0.055)
    pen.trace([rod.map(([x, up]) => [x, up + 0.004])], 0.011)
    // Hemp is wound round the places for the hands.
    for (const middle of GRIPS) {
      pen.line([-0.4, 0, 0.4].map((dx) => [middle + dx, bow(middle + dx)]), 0.078)
      pen.trace(Array.from({ length: 14 }, (_, i) => { const x = middle - 0.3 + i * 0.045; return [[x, bow(x) - 0.034], [x + 0.022, bow(x) + 0.034]] }), 0.009)
    }
    pen.disc(from, bow(from), 0.045)
    pen.edge(rod.map(([x, up]) => [x, up + 0.027]), 0.012)
    drawPiece(pen, COLLAR)
  })
}
// The board with the height of tonight hangs beside the mast.
export function drawHeight(pen, { q }) {
  const x = MAST.x + 0.92, y = 2.25
  pen.line([[MAST.x, y + 0.12], [x + 0.32, y + 0.12]], 0.034)
  pen.line([[MAST.x + 0.02, y + 0.42], [x - 0.1, y + 0.13]], 0.014)
  for (const dx of [-0.24, 0.24]) pen.chain([[x + dx, y + 0.1], [x + dx, y - 0.02]], 0, 0.045)
  drawSign(pen, x, y, ['подъём', `${number(q.H)} м`], { seed: 17, size: 0.27 })
}

const MESH = 0.17
// A net seen nearly from its edge. `out` is how far whoever flew into it has pushed it at the height `at`.
function drawNet(pen, x, side, low, high, out, at) {
  const { g } = pen, n = Math.round((high - low) / MESH), wide = 0.2
  const bow = (y) => side * (out * Math.exp(-(((y - at) / 0.9) ** 2)) + 0.05 * Math.sin(((y - low) / (high - low)) * Math.PI)) + rough(y * 0.7, side) * 0.012
  const edge = (shift) => Array.from({ length: n + 1 }, (_, i) => { const y = low + i * MESH; return [x + bow(y) + shift, y] })
  const near = edge(0), far = edge(side * wide)
  g.lineCap = 'round'
  pen.line(near, 0.024)
  pen.line(far, 0.018)
  g.beginPath()
  for (let i = 0; i < n; i++) {
    g.moveTo(...near[i])
    g.lineTo(...far[i + 1])
    g.moveTo(...far[i])
    g.lineTo(...near[i + 1])
  }
  g.lineWidth = 0.011
  g.stroke()
  g.lineCap = 'butt'
}
export function drawNets(pen, { net }) {
  const out = (side) => (net.side === side ? net.out : 0)
  drawNet(pen, WHEEL.left - 0.12, -1, GROUND + 0.02, 6.4, out(-1), net.y - Y)
  drawNet(pen, WHEEL.right + 0.06, 1, WHEEL.hem, MAST.top - 0.1, net.y - Y > WHEEL.hem ? out(1) : 0, net.y - Y)
  // The lower hem of the short net is rolled round a rod.
  pen.line([[WHEEL.right - 0.02, WHEEL.hem], [MAST.x, WHEEL.hem]], 0.05)
}

// Sacks full of straw hang on the gate, for whoever comes along the ground.
const SACK = (() => {
  const next = random(33), half = 0.15, high = 0.44, points = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
    return [Math.sign(c) * Math.abs(c) ** 0.6 * half * (0.94 + next() * 0.1), Math.sign(s) * Math.abs(s) ** 0.6 * (high / 2) * (0.96 + next() * 0.06)]
  })
  return piece({ solids: [points], lines: [[[-0.11, 0.12], [0, 0.09], [0.11, 0.13]], [[-0.12, -0.1], [0.01, -0.13], [0.12, -0.09]], [[-0.03, 0.05], [-0.01, -0.06]], [[0.05, 0.02], [0.04, -0.05]]] })
})()
export function drawSacks(pen, level) {
  const x = GATE_WHEEL.x - WHEEL.x - GATE_WHEEL.w / 2 - 0.13, y = GROUND + level * (GATE_WHEEL.h - 0.6)
  pen.line([[x + 0.03, y + 1.62], [x + 0.03, y + 0.1]], 0.016)
  for (let i = 0; i < 3; i++) pen.frame(x, y + 0.28 + i * 0.46, (i - 1) * 0.05, () => drawPiece(pen, SACK))
}
