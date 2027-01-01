import { GROUND, SLING, drawnBack } from '../sling.js'
import { number } from '../lessons.js'
import { ARM, cordPost, drawCordPost, postGrip } from './cordpost.js'
import { crankHandle, drawCrank } from './crank.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { rect } from './shapes.js'
import { PAINT, drawSign } from './sign.js'
import { stone } from './tackle.js'

// The gutter with its spring and the two laths that make a right-angled triangle with it, the crank and the post of the cord. All
// places are metres from the upper end of the gutter, whose axis is the way of the middle of the bundle.
const { r } = SLING, BED = -r - 0.045, POST = 0.21, BACK = -0.64
const GUIDE = 0.15
const letters = (pen, size) => Math.max(size, 12 / pen.scale())

// The trough in its own frame: along from its lower end, up away from its bed.
function trough(l) {
  const count = Math.max(2, Math.round(l / 0.55)), hoops = Array.from({ length: count + 1 }, (_, i) => 0.05 + ((l - 0.1) * i) / count)
  return piece(join(
    timber([BACK, BED], [l, BED], 0.09, { seed: 161 + l, wear: 0.03, flat: 1, count: 3 }),
    { solids: [rect(0, GUIDE, l - 0.05, GUIDE + 0.018)] },
    ...hoops.map((x) => ({ solids: [rect(x - 0.011, BED, x + 0.011, GUIDE + 0.018)], bolts: [[x, BED, 0.014]] })),
    ...[0.03, l - 0.04].map((x) => strap(x - 0.03, BED - 0.055, x + 0.03, BED + 0.055, [[x, BED]])),
    // The housing of the spring: a stout board at its back and two rods.
    { solids: [rect(BACK - 0.03, BED - 0.06, BACK + 0.035, 0.17), rect(BACK, 0.125, 0.02, 0.143)], bolts: [[BACK, 0.1, 0.014], [BACK, -0.08, 0.014]] },
  ))
}
const built = new Map()
function partsFor({ l, a, b }) {
  const key = `${l} ${a} ${b}`
  if (!built.has(key)) {
    const foot = -a + Math.min(0.3, a * 0.3), under = (x) => (b / a) * x - (0.17 * l) / a
    built.set(key, {
      trough: trough(l),
      stand: piece(join(
        // The post under the upper end never moves; the trestle stands wherever the lower end is.
        timber([POST, GROUND - 0.28], [POST, -0.16], 0.13, { seed: 171, end: 0.1, knots: 2, wear: 0.05 }), timber([POST + 0.02, -0.2], [-0.12, -0.2 - (0.1 * b) / a], 0.06, { seed: 172, count: 1 }),
        strap(POST - 0.072, -0.25, POST + 0.072, -0.17, [[POST, -0.21]]), strap(POST - 0.08, GROUND + 0.03, POST + 0.08, GROUND + 0.12, [[POST, GROUND + 0.075]]),
        { solids: [stone(POST - 0.16, GROUND + 0.02, 0.18, 0.12, 5), stone(POST + 0.18, GROUND + 0.02, 0.2, 0.14, 8)] },
        ...[-1, 1].map((s) => timber([foot + s * 0.27, GROUND - 0.12], [foot + s * 0.03, under(foot) + 0.02], 0.07, { seed: 174 + s, wear: 0.06 })),
        timber([foot - 0.17, GROUND + 0.24], [foot + 0.17, GROUND + 0.24], 0.045, { seed: 177, count: 1 }),
      )),
      laths: piece(join(timber([-a - 0.04, -b], [POST, -b], 0.056, { seed: 178, wear: 0.03, count: 1 }), timber([0, 0.03], [0, -b - 0.05], 0.056, { seed: 179, wear: 0.03, count: 1 }))),
    })
  }
  return built.get(key)
}
// A painted way with a tick and an arrow head at each of its ends.
function drawPainted(pen, [ax, ay], [bx, by]) {
  const d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d, at = (s, up) => [ax + ux * s - uy * up, ay + uy * s + ux * up]
  pen.line([[ax, ay], [bx, by]], 0.014, PAINT)
  for (const [s, way] of [[0, 1], [d, -1]]) {
    pen.line([at(s, -0.03), at(s, 0.03)], 0.02, PAINT)
    pen.line([at(s + way * 0.09, 0.026), at(s + way * 0.01, 0), at(s + way * 0.09, -0.026)], 0.014, PAINT)
  }
}
// The board with the length stands off the gutter, so that it hides neither the bundle nor the laths.
function drawLength(pen, { l, a, b }) {
  const size = letters(pen, 0.22), off = 0.24 + size * ((0.85 * a + 1.5 * b) / l), x = -a / 2 - (b / l) * off, y = -b / 2 + (a / l) * off
  pen.line([[-a / 2 + (b / l) * 0.1, -b / 2 - (a / l) * 0.1], [x, y]], 0.024)
  drawSign(pen, x, 0, [`${number(l)} м`], { seed: 15, size: 0.22, middle: y })
}
export function drawGutterBack(pen, { q }) {
  const { l, a, b } = q, { stand, laths } = partsFor(q)
  drawPiece(pen, stand)
  drawPiece(pen, laths)
  drawPainted(pen, [-a, -b], [0, -b])
  drawPainted(pen, [0, 0], [0, -b])
}
const inGutter = (pen, { l, a, b }, draw) => pen.frame(-a, -b, Math.atan2(b, a), draw)
// `back` is how far the crank has drawn the pusher, `shot` 1 once it has sprung forward.
export function drawTrough(pen, { q }, back, shot) {
  inGutter(pen, q, () => {
    const plate = -back * (1 - shot) - r - 0.012
    pen.line([[BACK - 0.16, 0], [plate, 0]], 0.022)
    pen.coil(BACK + 0.03, 0, plate - 0.02, 0, 0.075, 7, 0.02)
    pen.rect(plate - 0.026, -0.085, 0.03, 0.17)
    pen.rect(plate - 0.05, -0.055, 0.026, 0.11)
    drawPiece(pen, partsFor(q).trough)
    pen.traceRing(BACK - 0.17, 0, 0.026, 0.014)
    drawPainted(pen, [0, BED], [q.l, BED])
  })
}
// The boards of the triangle hang before the trough: a steep one would hide them.
export function drawBoards(pen, { q }) {
  const { a, b } = q, size = letters(pen, 0.22), x = Math.max(-a / 2, 0.1 - a + size * 1.5)
  for (const dx of [-0.12, 0.12]) pen.line([[x + dx, -b], [x + dx, -b - 0.12]], 0.012)
  drawSign(pen, x, -b - 0.09, [`${number(a)} м`], { seed: 17, size: 0.22 })
  drawSign(pen, POST + 0.07 + size * 1.55, 0, [`${number(b)} м`], { seed: 19, size: 0.22, middle: Math.min(-b / 2, -0.12 - size * 0.8) })
  drawLength(pen, q)
}
// Where the rope of the crank is hooked to the rod of the spring, and where the wire of the cord lifts the catch.
const inWorld = ({ l, a, b }, s, up) => [-a + (a * s - b * up) / l, -b + (b * s + a * up) / l]

const turnOf = (speed) => speed * 2.4, { crank, cord } = SLING
export const gutterCrankGrip = (speed) => crankHandle(SLING.x + crank, SLING.top + GROUND, turnOf(speed))
export function drawGutterCrank(pen, { q }, speed, set) {
  const [x, y] = inWorld(q, BACK - 0.19, 0), low = GROUND + 0.14
  // The rope runs from the drum of the crank to a pulley near the ground and up to the spring.
  const turn = [x - 0.32, low]
  pen.line([[turn[0], GROUND - 0.1], [turn[0], low + 0.05]], 0.05)
  pen.rope([[crank, low + 0.05], [turn[0], low + 0.05], [x, y]], 0.018)
  pen.wheel(turn[0], low, 0.055, turnOf(speed), { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.wheel(crank, low, 0.07, turnOf(speed), { spokes: 4, rim: 0.3, hub: 0.4 })
  drawCrank(pen, crank, GROUND, turnOf(speed), `${number(set)} м/с`)
}
const CORD_POST = cordPost({ seed: 181, eye: 2.09 })
export const gutterCordGrip = (pulled) => postGrip(SLING.x + cord, SLING.top + GROUND, pulled)
export function drawGutterCord(pen, { q }, pulled, time) {
  const [x, y] = inWorld(q, -drawnBack(6) - 0.1, 0.17 + 0.06 * pulled)
  pen.line([[cord + ARM.x, GROUND + ARM.y + 0.03], [cord, GROUND + 2.12], [x, y]], 0.011)
  inGutter(pen, q, () => pen.line([[-0.42, 0.14], [-0.2, 0.165 + 0.06 * pulled], [-0.17, 0.08 + 0.06 * pulled]], 0.024))
  pen.frame(cord, GROUND, 0, () => {
    drawCordPost(pen, CORD_POST, SLING.x + cord, pulled, time)
  })
}
