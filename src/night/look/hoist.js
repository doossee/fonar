import { TAU } from '../units.js'
import { DRUM } from '../drum.js'
import { DRUM_FLOOR } from '../world.js'
import { INK } from './parts.js'
import { EAR } from './drumshell.js'
import { drawPiece, join, piece } from './joinery.js'
import { arc, mirror, rect, ring } from './shapes.js'

// What lowers and raises the drum. Everything here has its x from the axis of the drum; the left side is the mirror of the right.
// Each chain goes from its catch over a wheel under the edge of the shaft into the rock.
const WALL = DRUM.shaft, LINK = 0.042
const WHEEL = { r: 0.058, y: 1.84 }, HUB = EAR.pin + WHEEL.r
const RAIL = { x: 0.892, half: 0.012 }
const RAILS = piece(join(
  { solids: [rect(RAIL.x - RAIL.half, DRUM_FLOOR - 0.05, RAIL.x + RAIL.half, WHEEL.y)] },
  ...[0.6, 1.08, 1.5].map((y) => ({
    solids: [rect(RAIL.x - 0.004, y - 0.013, WALL + 0.06, y + 0.013), rect(WALL - 0.016, y - 0.034, WALL + 0.06, y + 0.034)], bolts: [[RAIL.x + 0.004, y, 0.01]],
  })),
))
const CONSOLE = piece({
  solids: [
    rect(HUB, WHEEL.y - 0.011, WALL + 0.06, WHEEL.y + 0.011), [[RAIL.x + 0.01, WHEEL.y], [WALL + 0.01, WHEEL.y - 0.1], [WALL + 0.06, WHEEL.y - 0.1], [WALL + 0.06, WHEEL.y]],
    rect(WALL - 0.016, WHEEL.y - 0.12, WALL + 0.06, WHEEL.y + 0.05), ring(HUB, WHEEL.y, 0.021, 14),
  ],
  bolts: [[HUB, WHEEL.y, 0.016]],
})

// A spring of steel wire stands round the lower part of each rail, so that it cannot bend aside. It ends where the ears are
// when the drum lies on it.
const SPRING = { r: 0.044, turns: 11, wire: 0.014, cup: 0.014, free: DRUM.low + EAR.foot }
// The wire seen from the side is a wave: `half` 0 gives the halves of its turns in front, 1 those behind.
function turnsOf(top, shiver, half) {
  const long = top - SPRING.cup - DRUM_FLOOR
  return Array.from({ length: SPRING.turns }, (_, i) => Array.from({ length: 9 }, (_, k) => {
    const share = (i + half / 2 + k / 16) / SPRING.turns
    return [RAIL.x - Math.cos((half + k / 8) * Math.PI) * SPRING.r, DRUM_FLOOR + long * share + shiver * Math.sin(share * TAU)]
  }))
}
function drawWire({ g }, lines, width) {
  g.strokeStyle = INK
  g.lineWidth = width
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  for (const points of lines) points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
  g.lineCap = 'butt'
  g.lineJoin = 'miter'
}
function drawSpring(pen, y, shiver) {
  const top = SPRING.free + Math.min(0, y), front = turnsOf(top, shiver, 0)
  drawWire(pen, turnsOf(top, shiver, 1), SPRING.wire * 0.62)
  drawPiece(pen, RAILS)
  drawWire(pen, front, SPRING.wire)
  pen.trace(front, 0.005)
  for (const level of [top - SPRING.cup, DRUM_FLOOR]) pen.rect(RAIL.x - 0.052, level, 0.104, SPRING.cup)
}

// The catch: two jaws that close under the round head of the pin. Its own frame begins in the middle of that head.
const JOINT = { x: 0.009, y: 0.066 }, WIDE = 0.55, TOP = 0.108
const JAW = [[0, 0.012], [0.014, 0.006], [0.03, -0.03], [0.031, -0.066], [0.02, -0.09], [-0.006, -0.1], [-0.006, -0.088], [0.008, -0.08], [0.017, -0.062], [0.014, -0.034], [0.002, -0.012]]
const HEAD = piece({
  solids: [[[-0.018, 0.05], [0.018, 0.05], [0.022, 0.07], [0.01, 0.094], [-0.01, 0.094], [-0.022, 0.07]], ring(0, 0.1, 0.012, 10)],
  bolts: [[0, JOINT.y, 0.012]],
})
function drawCatch(pen, y, open, swing) {
  const top = Math.min(y + TOP, WHEEL.y), x = EAR.pin + Math.sin(swing) * (WHEEL.y - top), c = Math.cos(open * WIDE), s = Math.sin(open * WIDE)
  pen.chain([[x, top], ...arc(HUB, WHEEL.y, WHEEL.r, Math.PI, 0.5, 7), [WALL + 0.02, WHEEL.y - 0.06]], 0, LINK)
  pen.frame(x - Math.sin(swing) * TOP, y, swing, () => {
    const jaw = JAW.map(([u, v]) => [JOINT.x + u * c - v * s, JOINT.y + v * c + u * s])
    pen.shape(jaw)
    pen.shape(mirror(jaw))
    drawPiece(pen, HEAD)
  })
}
const twice = (pen, draw) => {
  for (const side of [1, -1]) pen.flipped(0, 0, side, draw)
}
// `y` is the height of the drum above its place on the springs.
export function drawRig(pen, { y, shiver }) {
  twice(pen, () => drawSpring(pen, y, shiver))
}
// `high` is the height of the catches above the place where they hold the drum on its springs, `top` the highest one.
export function drawCatches(pen, { high, top, open, swing }) {
  twice(pen, () => {
    pen.wheel(HUB, WHEEL.y, WHEEL.r - 0.008, (top - high) / WHEEL.r, { spokes: 4, rim: 0.28, hub: 0.3 })
    drawPiece(pen, CONSOLE)
    drawCatch(pen, DRUM.low + high + EAR.pinY, open, swing)
  })
}
