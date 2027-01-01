import { TAU } from '../units.js'
import { ROUND, WEIGHT, forceOn } from '../weight.js'
import { clamp, smooth } from './ease.js'
import { LOCK_WHEEL } from './gates.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { PAINT, paintText } from './sign.js'
import { arc, polar, rect, ring } from './shapes.js'
import { stone } from './tackle.js'
import { ROPE_AT } from './weightplate.js'
import { UPPER } from '../world.js'

// The dial that a rope from the plate turns. Its scale is turned every night so that the needed force lies before the lock: there the
// iron rim has its only hole, and the pin of the pointer gets through it when the pointer stands there. Until the cord a catch holds the
// pointer at 0: what the boulder alone presses with is for the player to find.
// All places are metres from the axle.
const R = 0.62
// The lowest digits on the face, in pixels.
const READABLE = 10
const AXLE = 2.45
const HUB = { x: ROPE_AT + 0.07, y: 0.82 }
const POST = piece(join(
  timber([0, -AXLE - 0.3], [0, 1.02], 0.13, { seed: 63, wear: 0.05, end: 0.105, count: 3, knots: 4 }),
  timber([0.1, HUB.y + 0.09], [ROPE_AT - WEIGHT.dial - 0.08, HUB.y + 0.09], 0.075, { seed: 64, wear: 0.05, flat: 1 }),
  timber([-0.04, HUB.y - 0.3], [-0.42, HUB.y + 0.06], 0.05, { seed: 65, wear: 0.04 }),
  strap(-0.072, HUB.y + 0.03, 0.072, HUB.y + 0.15, [[-0.035, HUB.y + 0.09], [0.035, HUB.y + 0.09]]), strap(-0.078, -AXLE + 0.04, 0.078, -AXLE + 0.16, [[-0.035, -AXLE + 0.1], [0.035, -AXLE + 0.1]]),
  { solids: [stone(-0.18, -AXLE + 0.02, 0.22, 0.14, 13), stone(0.17, -AXLE + 0.02, 0.2, 0.16, 15)] },
))
const CASE = piece({
  solids: [ring(0, 0, R, 48)], lines: [ring(0, 0, R - 0.012, 48), ring(0, 0, R - 0.055, 48)],
  bolts: Array.from({ length: 10 }, (_, i) => polar(R - 0.034, ((i + 0.5) / 10) * TAU)),
})
// The housing of the bolt beside the rim. The weight of the wire hangs with its ring on the end of the bolt.
const WAITS = WEIGHT.lock - WEIGHT.dial
const HOUSING = piece(join(
  { solids: [rect(R - 0.02, -0.085, WAITS - 0.12, 0.085)], lines: [rect(R + 0.012, -0.055, WAITS - 0.15, 0.055)], bolts: [[R + 0.03, 0.07], [WAITS - 0.15, 0.07], [R + 0.03, -0.07], [WAITS - 0.15, -0.07]] },
))
const LUMP = piece({
  solids: [ring(0, 0, 0.042, 16), rect(-0.012, -0.12, 0.012, -0.03), [[-0.07, -0.13], [-0.045, -0.105], [0.045, -0.105], [0.07, -0.13], [0.095, -0.38], [0.08, -0.4], [-0.08, -0.4], [-0.095, -0.38]]],
  lines: [ring(0, 0, 0.024, 12), [[-0.066, -0.145], [0.066, -0.145]], [[-0.088, -0.36], [0.088, -0.36]]],
})
// What the pointer shows: let go by the catch, it runs up to the force on the plate.
const LET_GO = 0.9
const shownBy = (weight) => (weight.state === 'waits' ? 0 : forceOn(weight) * smooth(weight.since / LET_GO))
const pointerAngle = (weight) => (-(shownBy(weight) - weight.q.F) / ROUND) * TAU
// How far the pin comes out: into the hole, or against the rim.
function pinOf({ state, time, opened }) {
  if (state !== 'tries' && state !== 'done') return 0
  const out = state === 'done' ? 1 : smooth(time / 0.45)
  return opened ? 0.05 + 0.15 * out : 0.075 * out
}

function drawFace(pen, weight) {
  const zero = (weight.q.F / ROUND) * TAU, at = (r, a) => polar(r, a), size = Math.max(0.13, READABLE / pen.scale())
  drawPiece(pen, CASE)
  for (let i = 0; i < 20; i++) {
    const a = zero - (i / 20) * TAU, big = i % 10 === 0
    pen.line([at(i % 2 ? 0.505 : big ? 0.45 : 0.47, a), at(0.55, a)], big ? 0.026 : i % 2 ? 0.009 : 0.015, PAINT)
    if (big) paintText(pen, String((i / 20) * ROUND), ...at(0.43 - size * 0.55, a), size)
  }
  // The painted place of the force that is needed.
  pen.g.fillStyle = PAINT
  pen.g.beginPath()
  for (const [x, y] of [[0.4, 0], [0.555, 0.055], [0.555, -0.055]]) pen.g.lineTo(x, y)
  pen.g.fill()
  // A small hand counts the whole turns, on the lower side between the two numbers.
  const turns = (force) => Math.PI / 2 - (force / ROUND / 5) * TAU, aside = Math.cos(zero) < 0 ? 1 : -1
  const [x, y] = at(0.24, zero + (aside * TAU) / 4)
  pen.traceRing(x, y, 0.115, 0.01)
  pen.frame(x, y, 0, () => {
    pen.line([at(0.08, turns(weight.q.F)), at(0.115, turns(weight.q.F))], 0.024, PAINT)
    pen.line([[0, 0], at(0.09, turns(shownBy(weight)))], 0.014, PAINT)
  })
}
function drawPointer(pen, weight) {
  const pin = pinOf(weight)
  pen.frame(0, 0, pointerAngle(weight), () => {
    if (pin) pen.line([[0.44, 0], [0.5 + pin, 0]], 0.022, PAINT)
    const hand = [[-0.2, -0.03], [-0.2, 0.03], [-0.06, 0.02], [0.4, 0.014], [0.5, 0], [0.4, -0.014], [-0.06, -0.02]]
    pen.line([...hand, hand[0]], 0.026)
    pen.g.fillStyle = PAINT
    pen.g.beginPath()
    for (const [x, y] of hand) pen.g.lineTo(x, y)
    pen.g.fill()
  })
  pen.disc(0, 0, 0.05)
  pen.bolts([[0, 0]], 0.02)
}
// `bolt` tells how far the lock is open, `level` how far up the gate is, `dropped` how far the plate is down.
export function drawDial(pen, weight, { bolt, level }) {
  const x = WEIGHT.x + WEIGHT.dial, y = UPPER + AXLE, { q, plate } = weight, spool = ROUND / (TAU * q.k)
  // The rope of the plate goes over a pulley to a small drum on the axle: how far it goes for one turn, the spring says.
  const edge = [HUB.x - 0.07 - WEIGHT.dial, HUB.y]
  pen.frame(x, y, 0, () => {
    drawPiece(pen, POST)
    pen.line([[HUB.x - WEIGHT.dial, HUB.y + 0.05], [0, spool]], 0.014)
    pen.rope([[edge[0], -AXLE - plate.at - 0.05], edge], 0.018, plate.at)
    pen.wheel(HUB.x - WEIGHT.dial, HUB.y, 0.07, -plate.at / 0.07, { spokes: 3, rim: 0.24, hub: 0.36 })
    drawFace(pen, weight)
    drawPointer(pen, weight)
    // The weight of the wire waits on the bolt and falls when the bolt goes back.
    const drop = level * 2.0, ringAt = WAITS - 0.0
    pen.line([[ringAt, LOCK_WHEEL.y - y], [ringAt, -drop + 0.03]], 0.013)
    pen.rect(WAITS - 0.16 - bolt * 0.12, -0.022, 0.2, 0.044)
    pen.frame(ringAt, -drop, 0, () => drawPiece(pen, LUMP))
    drawPiece(pen, HOUSING)
    pen.line([[R + 0.012, 0], [R + 0.012 + 0.03, 0]], 0.045, PAINT)
  })
}
// Strokes from the hole to the pointer, on the outside of the rim.
export function missArc(weight) {
  const a = pointerAngle(weight), turn = Math.atan2(Math.sin(a), Math.cos(a))
  const points = arc(WEIGHT.x + WEIGHT.dial, UPPER + AXLE, R + 0.08, 0, clamp(turn, -3, 3), 20)
  return points.slice(1).map((to, i) => [points[i], to])
}
