import { TAU } from '../units.js'
import { pebbleAt, roundTime } from '../pebble.js'
import { clamp, smooth } from './ease.js'
import { drawPiece, join, piece } from './joinery.js'
import { LIGHT, rgba } from './parts.js'
import { drawRound, drawStone } from './pebble.js'
import { arc, rect, ring } from './shapes.js'
import { LOW } from './wire.js'

// The sling over the star, seen from the star: a rod hangs from the wire and carries a small blue ring that stands upright on the circle of
// the pebble. A band goes from the ring round the pebble and is drawn back by a line. A feather hangs into the ring; whatever flies through
// moves it, and with it the line that leads to the counting frame.
const HOOP = { x: 0.07, a: 0.042, b: 0.17 }, PULLEY = [-0.42, 0.3], DRAWN = 0.3
const CLAMP = piece(join(
  { solids: [rect(-0.05, -0.035, 0.05, 0.035), rect(-0.017, -0.12, 0.017, 0)], bolts: [[-0.03, 0], [0.03, 0]] },
  { solids: [ring(0, -0.11, 0.026, 12)], bolts: [[0, -0.11]] },
), false)
// The yoke round the ring and the arm for the line that draws the band. The middle is the place from which the pebble flies.
const YOKE = piece(join(
  { solids: [[[-0.012, 0.52], [0.012, 0.52], [0.018, 0.3], [HOOP.x + 0.012, HOOP.b + 0.05], [HOOP.x + 0.018, HOOP.b - 0.012], [HOOP.x - 0.018, HOOP.b - 0.012], [HOOP.x - 0.022, HOOP.b + 0.04], [-0.014, 0.28]]] },
  { solids: [[[-0.01, 0.4], [-0.01, 0.43], [PULLEY[0], PULLEY[1] + 0.022], [PULLEY[0], PULLEY[1] - 0.014]], rect(-0.032, 0.36, 0.032, 0.46)], bolts: [[0, 0.41, 0.018]] },
), false)
const half = (from) => arc(0, 0, 1, from, from + Math.PI, 20).map(([x, y]) => [HOOP.x + x * HOOP.a, y * HOOP.b])
const NEAR = half(-Math.PI / 2), FAR = half(Math.PI / 2)
function drawHalf(pen, points, flare) {
  pen.line(points, 0.036)
  pen.line(points, 0.02, rgba(LIGHT.weight, 0.5 + 0.5 * flare))
  pen.line(points, 0.007, rgba([214, 234, 255], 0.55 + 0.45 * flare))
}
// A tenth of a second after something has gone through the ring it shines, and the feather swings out.
function passing({ shots, round, q, state, time }) {
  if (round !== null) return (round % roundTime(q)) / 0.5
  return state === 'flies' && shots.length ? shots.at(-1).age / 0.5 : 1
}
// The dotted ways of the pebbles stay until the third has gone round once, then they fade.
const DOTS = 0.026
function drawWays({ g }, { shots, round, q }) {
  const left = 1 - smooth(((round ?? 0) - roundTime(q)) / 0.6)
  if (!shots.length || left <= 0) return
  const lay = (points, alpha) => {
    g.fillStyle = `rgba(244,248,246,${alpha * left})`
    g.beginPath()
    for (const [x, y] of points) {
      g.moveTo(x + DOTS, y)
      g.arc(x, y, DOTS, 0, TAU)
    }
    g.fill()
  }
  for (const { way } of shots) lay(way.filter((_, i) => i % 2 === 0), 0.85)
  if (round !== null) lay(arc(0, 0, q.r, TAU / 4, TAU / 4 - Math.min(TAU, (TAU * round) / roundTime(q)), Math.max(1, Math.round(Math.min(1, round / roundTime(q)) * 60))), 0.85)
}
function drawFlash({ g }, { flash }) {
  if (!flash) return
  const r = 0.5 + (1 - flash) * 0.7, light = g.createRadialGradient(0, 0.35, 0, 0, 0.35, r)
  for (const [t, alpha] of [[0, 1], [0.3, 0.7], [1, 0]]) light.addColorStop(t, `rgba(255,255,252,${alpha * smooth(flash)})`)
  g.fillStyle = light
  g.fillRect(-r, 0.35 - r, r * 2, r * 2)
}
export function drawPebbleSling(pen, pebble, time) {
  const { q: { r }, shots, state, drawn, round } = pebble, since = passing(pebble), flare = Math.exp(-3 * since) * (since < 1 || round !== null ? 1 : 0)
  drawWays(pen, pebble)
  // The rod is let down as far as the circle of the night lies under the wire.
  pen.line([[0, LOW - 0.1], [0, r + 0.42]], 0.026)
  pen.trace([[[0.004, LOW - 0.12], [0.004, r + 0.44]]], 0.006)
  pen.frame(0, LOW, 0, () => drawPiece(pen, CLAMP))
  pen.frame(0, r, 0, () => {
    const loaded = state === 'ready' || state === 'draws', back = loaded ? -DRAWN * smooth(drawn) : 0.045 * Math.exp(-6 * since) * Math.sin(since * 26)
    drawHalf(pen, FAR, flare)
    drawPiece(pen, YOKE)
    const pouch = HOOP.x + back - 0.07 - (loaded ? 0.05 : 0)
    pen.line([[...PULLEY], loaded ? [pouch - 0.03, 0] : [PULLEY[0] + 0.05, PULLEY[1] - 0.2]], 0.011)
    pen.wheel(...PULLEY, 0.042, back * 20, { spokes: 3, rim: 0.3, hub: 0.4 })
    for (const side of [1, -1]) pen.line([[HOOP.x, side * HOOP.b], [pouch, side * 0.035]], 0.016)
    pen.line([[pouch + 0.02, 0.05], [pouch - 0.024, 0.02], [pouch - 0.024, -0.02], [pouch + 0.02, -0.05]], 0.022)
    if (loaded) drawStone(pen, pouch + 0.05, 0, time * 0.05)
    drawHalf(pen, NEAR, flare)
    // The feather hangs from the upper edge of the ring.
    pen.frame(HOOP.x, HOOP.b - 0.01, 1.3 * Math.exp(-4 * since) * Math.cos(since * 9), () => {
      pen.shape([[-0.004, 0], [0.004, 0], [0.018, -0.06], [0.006, -0.125], [-0.014, -0.06]])
    })
  })
  const { g } = pen
  for (const { x, y, end, age } of shots) if (!end) drawStone(pen, x, y, time + age)
  if (round !== null) drawRound(pen, pebble, time)
  drawFlash({ g }, pebble)
}
export const flyingAt = (pebble) => {
  if (pebble.round !== null) return pebbleAt(pebble)
  const shot = pebble.shots.at(-1)
  return shot && !shot.end ? shot : null
}
// How far the bead `i` has slid over, 0 to 1.
export function beadAt(pebble, i) {
  const { beads, from, round, known, q } = pebble
  if (from === null) return known ? 1 : 0
  const since = round - from - (i + 1) * roundTime(q)
  return i < beads ? smooth(clamp(since / 0.18)) : 0
}
