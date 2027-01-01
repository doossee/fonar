import { THROW } from '../throw.js'
import { TAU } from '../units.js'
import { GROUND } from './throwbelt.js'
import { drawRope } from './craft.js'
import { mix } from './ease.js'
import { INK } from './parts.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { stone } from './tackle.js'

// The bridge of logs lies rolled up on the far bank. When the pin is out, a stone in the pit draws the roll over by its axle, along two
// ropes, and it becomes smaller while it lays itself down behind. Metres from the end of the belt.
const TOP = GROUND, LOG = 0.043, THICK = 0.092, PITCH = 0.094, CORE = 0.085
const FROM = THROW.bank + 0.62, TO = -0.24, LONG = FROM - TO
const LOGS = Math.floor(LONG / PITCH)
// The radius of the roll when `left` metres are still wound.
const radius = (left) => Math.sqrt(CORE ** 2 + (THICK * left) / Math.PI)
const ROLL = { x: FROM, y: TOP + radius(LONG), r: radius(LONG) }

function logs(pen, tip, left) {
  const { g } = pen, r = radius(left), lines = [], places = []
  for (let i = 0; i < LOGS; i++) {
    const s = tip - (FROM - (i + 0.5) * PITCH)
    // What the roll has not reached yet is still wound: the way along the winding tells the angle.
    if (s <= 0) places.push([tip - s, TOP - LOG])
    else {
      const inner = radius(Math.max(0, left - s)), turn = (TAU / THICK) * (r - inner), d = inner - LOG
      places.push([tip - Math.sin(turn) * d, TOP + r - Math.cos(turn) * d])
    }
  }
  g.fillStyle = INK
  g.beginPath()
  for (const [x, y] of places) {
    g.moveTo(x + LOG, y)
    g.arc(x, y, LOG + 0.003, 0, TAU)
  }
  g.fill()
  places.forEach(([x, y], i) => lines.push(Array.from({ length: 6 }, (_, k) => [x + Math.cos(i + k * 0.8) * LOG * 0.5, y + Math.sin(i + k * 0.8) * LOG * 0.5])))
  pen.trace(lines, 0.007)
  const laid = places.filter(([, y]) => y < TOP)
  if (laid.length > 1) pen.edge([[tip, TOP + 0.002], [FROM, TOP + 0.002]], 0.01)
}
const STAKES = piece(join(
  timber([-0.62, TOP - 0.3], [-0.5, TOP + 0.2], 0.075, { seed: 141, wear: 0.06 }), strap(-0.6, TOP + 0.02, -0.47, TOP + 0.07),
))
const CRADLE = piece(join(
  timber([FROM + 0.5, TOP - 0.3], [FROM + 0.5, TOP + 0.62], 0.08, { seed: 143, wear: 0.06 }),
  timber([FROM + 0.47, TOP + 0.5], [FROM + 0.1, TOP + 0.03], 0.055, { seed: 144 }), strap(FROM + 0.45, TOP + 0.52, FROM + 0.55, TOP + 0.58, [[FROM + 0.5, TOP + 0.55]]),
))
const SINKER = piece({ solids: [stone(0, -0.3, 0.34, 0.4, 11)], lines: [[[-0.16, -0.28], [0.16, -0.3]], [[-0.03, -0.11], [-0.05, -0.49]], [[0.05, -0.36], [0.12, -0.42]]] })
const BLOCK = { x: 0.2, y: TOP - 0.22 }
export function drawRollBridge(pen, bridge, pinned) {
  const tip = mix(FROM, TO, bridge), left = LONG * (1 - bridge), r = radius(left), axle = [tip, TOP + r]
  // The ropes on which the logs lie, and the one that draws the roll.
  drawRope(pen, [[-0.55, TOP - 0.03], [0, TOP - LOG * 2 - 0.02], [THROW.bank / 2, TOP - LOG * 2 - 0.035], [THROW.bank, TOP - LOG * 2 - 0.02], [FROM + 0.4, TOP - 0.05]], 0.026)
  drawPiece(pen, STAKES)
  drawPiece(pen, CRADLE)
  if (bridge < 1) pen.line([axle, [BLOCK.x + 0.03, BLOCK.y + 0.14]], 0.014)
  const deep = BLOCK.y - 0.35 - 2.1 * bridge
  for (const dx of [-0.045, 0.045]) pen.line([[BLOCK.x + dx, BLOCK.y], [BLOCK.x + dx, deep + 0.02]], 0.012)
  pen.line([[-0.1, TOP - 0.12], [BLOCK.x + 0.05, BLOCK.y + 0.04]], 0.045)
  pen.wheel(BLOCK.x, BLOCK.y + 0.04, 0.09, -(tip - FROM) * 4, { spokes: 4, rim: 0.24, hub: 0.3 })
  pen.wheel(BLOCK.x, deep, 0.06, (tip - FROM) * 5, { spokes: 3, rim: 0.3, hub: 0.3 })
  pen.frame(BLOCK.x, deep - 0.03, 0, () => drawPiece(pen, SINKER))
  logs(pen, tip, left)
  if (bridge < 1) {
    pen.disc(...axle, 0.05)
    pen.traceRing(...axle, 0.026, 0.01)
  }
  // The pin before the roll.
  pen.frame(FROM - ROLL.r - 0.05, TOP, 0, () => {
    pen.rect(-0.05, -0.1, 0.03, 0.42)
    pen.rect(0.012, -0.1, 0.022, 0.42)
    pen.line([[-0.004, 0.02 + (1 - pinned) * 0.34], [-0.004, 0.5 + (1 - pinned) * 0.34]], 0.03)
  })
}
export const pinTop = (pinned) => TOP + 0.5 + (1 - pinned) * 0.34
export const PIN = FROM - ROLL.r - 0.054
