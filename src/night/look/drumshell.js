import { DRUM } from '../drum.js'
import { TAU } from '../units.js'
import { clamp } from './ease.js'
import { INK, random } from './parts.js'
import { drawPiece, join, piece } from './joinery.js'
import { paintText } from './sign.js'
import { flowing } from './craft.js'
import { steps } from './lines.js'
import { follow, mirror, rect, ring } from './shapes.js'

// The drum in its own frame: x from its axis, y from the hide when nothing presses it. It is laced: a cord runs in a zigzag
// between the pegs under its upper hoop and the lower hoop, and leather sleeves on the cord tighten the hide.
const BOTTOM = -DRUM.tall
const UPPER = { top: -0.05, low: -0.118, half: 0.742 }, LOWER = { top: -0.478, low: -0.54, half: 0.738 }
const CORD = { r: 0.722, top: -0.14, low: -0.484, turn: Math.PI / 10 }

// The staves bulge in the middle.
const bulge = (y) => 0.65 + 0.046 * Math.cos(((y - (UPPER.low + LOWER.top) / 2) / 0.44) * Math.PI)
const next = random(35)
const STAVES = Array.from({ length: 13 }, (_, i) => (i - 6) * 0.232 + (next() - 0.5) * 0.06)
  .map((a) => steps(UPPER.low, LOWER.top, 6).map((y) => [bulge(y) * Math.sin(a), y]))
const SIDE = steps(UPPER.low, LOWER.low, 8).map((y) => [bulge(y), y])
const BODY = piece(join({ solids: [[...SIDE, ...mirror(SIDE)]], lines: STAVES }))

// A place on the hoops: `turn` counts the pegs from the middle.
const onHoop = (turn, y) => [CORD.r * Math.sin(turn * CORD.turn), y]
const hoop = ({ top, low, half }) => ({
  solids: [[[-half + 0.007, low], [half - 0.007, low], [half, low + 0.009], [half, top - 0.009], [half - 0.007, top],
    [-half + 0.007, top], [-half, top - 0.009], [-half, low + 0.009]]],
  lines: [[[-half + 0.012, top - 0.012], [half - 0.012, top - 0.012]], [[-half + 0.012, low + 0.012], [half - 0.012, low + 0.012]]],
})

// The drum stands on a forged beam that carries the weights. Its ends are the ears: each has a shoe that glides on the guide
// rail and a pin with a round head for the catch.
export const EAR = { pin: 0.812, pinY: -0.492, shoe: 0.885, foot: -0.602 }
const ARM = [
  [0, BOTTOM], [0.64, BOTTOM], [0.78, -0.61], [EAR.shoe - 0.024, EAR.foot], [EAR.shoe + 0.022, EAR.foot], [EAR.shoe + 0.026, EAR.foot + 0.006],
  [EAR.shoe + 0.026, -0.496], [EAR.shoe + 0.02, -0.488], [EAR.shoe - 0.014, -0.488], [EAR.shoe - 0.022, -0.498], [EAR.shoe - 0.026, -0.546],
  [0.78, -0.558], [0.745, -0.532], [0.7, -0.528], [0.68, -0.576], [0, -0.576],
]
const PIN = [rect(EAR.pin - 0.008, -0.57, EAR.pin + 0.008, EAR.pinY), ring(EAR.pin, EAR.pinY, 0.018, 14)]
const BASE = piece(join(
  { solids: [rect(-0.7, -0.585, 0.7, -0.53)] },
  hoop(LOWER), { bolts: steps(-4.5, 4.5, 9).map((turn) => [...onHoop(turn, (LOWER.top + LOWER.low) / 2), 0.013]) },
  {
    solids: [[...ARM, ...mirror(ARM)], ...PIN, ...PIN.map(mirror)],
    lines: [[[-0.64, -0.586], [0.64, -0.586]], ...[-1, 1].map((side) => [[side * 0.725, -0.543], [side * 0.782, -0.572], [side * 0.86, -0.56]])],
    bolts: [-0.6, -0.355, 0, 0.355, 0.6].map((x) => [x, -0.603, 0.012]),
  },
))

const LACES = steps(-5, 5, 40).map((turn) => {
  const share = Math.abs((((turn * 2) % 2) + 2) % 2 - 1)
  return onHoop(turn, CORD.low + (CORD.top - CORD.low) * share)
})
const PEGS = steps(-4, 4, 8).map((turn) => onHoop(turn, CORD.top + 0.002))
// The leather sleeves: [x, y, half of the width].
const SLEEVES = steps(-4.5, 4.5, 9).map((turn, i) => [...onHoop(turn, -0.392 - ((i * 7) % 3) * 0.011), 0.01 + 0.031 * Math.cos(turn * CORD.turn)])
const LEATHER = piece(join(...SLEEVES.map(([x, y, w]) => {
  const low = w * 0.55
  return {
    solids: [[[x - w, y + 0.036], [x, y + 0.029], [x + w, y + 0.036], [x + low, y - 0.036], [x, y - 0.046], [x - low, y - 0.036]]],
    lines: [[[x - w * 0.8, y + 0.024], [x, y + 0.017], [x + w * 0.8, y + 0.024]], [[x, y + 0.017], [x, y - 0.034]]],
  }
})))
const inSleeve = (x, y) => SLEEVES.some(([sx, sy, w]) => Math.abs(x - sx) < w + 0.012 && y < sy + 0.046 && y > sy - 0.05)
// The cord is laid from strands: slanting marks run along it.
const LAY = 0.019, STRANDS = new Path2D()
LACES.slice(1).reduce((left, [bx, by], i) => {
  const [ax, ay] = LACES[i], d = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / d, uy = (by - ay) / d
  let at = left
  for (; at < d; at += LAY) {
    const x = ax + ux * at, y = ay + uy * at
    if (!inSleeve(x, y)) follow(STRANDS, [[x - ux * 0.0075 - uy * 0.007, y - uy * 0.0075 + ux * 0.007], [x + ux * 0.0075 + uy * 0.007, y + uy * 0.0075 - ux * 0.007]])
  }
  return at - d
}, 0)

// The rim with the hide folded over it: its outline on the right side, from the hide down to where the staves are bare.
const RIM = 0.7
const FOLDED = [
  [0.717, -0.004], [0.728, -0.013], [0.732, -0.028], [0.73, UPPER.top], [UPPER.half - 0.006, UPPER.top], [UPPER.half, UPPER.top - 0.008],
  [UPPER.half, UPPER.low + 0.008], [UPPER.half - 0.006, UPPER.low], [0.73, -0.126], [0.748, -0.121], [0.757, -0.126], [0.758, -0.138],
  [0.75, -0.146], [0.728, -0.148], [0.69, -0.16], [0.65, -0.17],
]
const HEAD = [...FOLDED, ...mirror(FOLDED)]
const pull = (turn) => (Math.cos(turn * TAU) * 0.5 + 0.5) ** 2
// The hide ends below the hoop in points: every peg pulls one of them down, and creases run up from there to the rim.
const HEM = steps(-4.6, 4.6, 92).map((turn) => onHoop(turn, -0.138 - pull(turn) * 0.036))
const CREASES = PEGS.flatMap((_, i) => [-0.24, 0.02, 0.27].map((off, k) => {
  const turn = i - 4 + off, [x] = onHoop(turn, 0), lean = (next() - 0.5) * 0.014
  return [[x + lean, -0.012 - next() * 0.008], [x + lean * 0.3, -0.03], [x - off * 0.02, UPPER.top + (k === 1 ? 0.002 : 0.008)]]
}))
const FINE = flowing([HEM, ...CREASES])
const BANDS = new Path2D()
for (const line of [...hoop(UPPER).lines, [[-0.735, UPPER.top], [0.735, UPPER.top]], [[-0.735, UPPER.low], [0.735, UPPER.low]]]) follow(BANDS, line)

// The light on the hide goes round the fold at both ends.
const CORNER = [[0.712, -0.009], [0.722, -0.018], [0.7255, -0.034]], OTHER = CORNER.map(([x, y]) => [-x, y]).toReversed()
const litHide = (hide) => [...OTHER, ...hide.map(([x, y]) => [x, y - 0.006]), ...CORNER]
const ACROSS = steps(-RIM, RIM, 44)
// A tight hide with a load: under the boots it is flat, from there it rises to the rim, steeply first. Returns its height at x.
export function hideUnder({ dent, at, ripple }) {
  const flat = 0.185, slack = 0.16
  return (x) => {
    const far = Math.max(0, Math.abs(x - at) - flat), room = RIM - flat + (x > at ? -at : at)
    return ripple * Math.sin((x / RIM + 1) * Math.PI * 2.5) - dent * (1 - Math.log(1 + far / slack) / Math.log(1 + Math.max(far, room) / slack))
  }
}
// The far half of a hide that is pressed in: seen from the side its creases are the same curve, only narrower.
const TURNS = [-0.82, -0.5, -0.17, 0.17, 0.5, 0.82]
function drawFunnel(pen, hide, at) {
  const { g } = pen, half = (side) => hide.filter(([x], i) => !(i % 2) && (x - at) * side > 0.17)
  g.globalAlpha = 0.55
  pen.shape(hide)
  g.globalAlpha = 1
  pen.trace(TURNS.map((turn) => half(Math.sign(turn)).map(([x, y]) => [at + (x - at) * Math.abs(turn), y])), 0.006)
}
function drawHead(pen, hide) {
  const { g } = pen
  g.fillStyle = INK
  g.beginPath()
  for (const [x, y] of [...hide, ...HEAD]) g.lineTo(x, y)
  g.closePath()
  g.fill()
  pen.tracePath(BANDS, 0.009)
  pen.tracePath(FINE, 0.006, 0.75)
}
function drawLaces(pen) {
  pen.g.lineJoin = 'round'
  pen.line(LACES, 0.023)
  pen.g.lineJoin = 'miter'
  pen.tracePath(STRANDS, 0.0075)
  for (const [x, y] of PEGS) pen.disc(x, y, 0.017)
  pen.bolts(PEGS, 0.011)
  drawPiece(pen, LEATHER, 0.007)
}

// A plate of oak on the cord tells the mass of the drum. On a small screen its letters are larger.
const READABLE = 12.5, PLATE = { y: -0.315, half: 0.27, high: 0.2 }
const PLAQUE = piece(join({
  solids: [[[-PLATE.half, PLATE.y - PLATE.high / 2 + 0.01], [PLATE.half - 0.006, PLATE.y - PLATE.high / 2], [PLATE.half, PLATE.y + PLATE.high / 2 - 0.006], [-PLATE.half + 0.008, PLATE.y + PLATE.high / 2]]],
  bolts: [-1, 1].map((side) => [side * (PLATE.half - 0.03), PLATE.y, 0.014]),
}))
function drawPlaque(pen, words) {
  drawPiece(pen, PLAQUE, 0.007)
  paintText(pen, words, 0, PLATE.y, Math.min(0.2, Math.max(0.15, READABLE / pen.scale())))
}

// The side of the drum up to the hide: where it is pressed in, nothing of the side stands over it.
function drawSide(pen, hide, deep, words) {
  const { g } = pen
  g.save()
  if (deep) {
    g.beginPath()
    for (const [x, y] of [...hide, [1, 0], [1, BOTTOM - 0.05], [-1, BOTTOM - 0.05], [-1, 0]]) g.lineTo(x, y)
    g.clip()
  }
  drawPiece(pen, BODY, 0.005)
  drawPiece(pen, BASE, 0.009)
  drawHead(pen, hide)
  drawLaces(pen)
  drawPlaque(pen, words)
  g.restore()
}
const DEEP = 0.004
const curveOf = (press) => {
  const under = hideUnder(press)
  return ACROSS.map((x) => [x, under(x)])
}
// `press` tells how the hide gives way: how deep, where the feet are, and what is left of its trembling. `words` stand on the plate.
export function drawShell(pen, press, words) {
  const hide = curveOf(press), deep = press.dent > DEEP
  drawSide(pen, hide, deep, words)
  if (deep) drawFunnel(pen, hide, press.at)
  pen.edge(litHide(hide), 0.012)
}
// What of the drum is on the viewer's side of whoever is pressed into the hide: the side under it, and the rim, which does not
// give way.
export function drawNearSide(pen, press, words) {
  if (press.dent < DEEP) return
  const thick = 0.02 * clamp(press.dent / 0.02)
  const hide = curveOf(press)
  drawSide(pen, hide, true, words)
  pen.edge(litHide(hide), 0.012)
  pen.rect(-0.725, -thick, 1.45, thick)
  pen.edge([[-0.72, -0.006], [0.72, -0.006]], 0.01)
}
