import { SCALES } from '../tasks/weight.js'
import { WEIGHT } from '../weight.js'
import { UPPER } from '../world.js'
import { drawLayer, reliefOf } from './carpentry.js'
import { clamp, mix, near, smooth } from './ease.js'
import { casting } from './ironweights.js'
import { drawPiece, drawSpring, join, piece, strap, timber } from './joinery.js'
import { PAINT } from './sign.js'
import { arc, rect } from './shapes.js'
import { stone } from './tackle.js'

// The small scales of the experiment: two irons of 10 kg wait on a block, one by one they go on the hook under the spring. All places are
// metres from the hook and from the ground.
const ARM = 2.5, COIL = { top: ARM - 0.14, long: 0.42, r: 0.075 }, HOOK = COIL.top - COIL.long - 0.1
const POST_X = 0.5, BLOCK = { x: -0.62, high: 0.36 }
const STAND = piece(join(
  timber([POST_X, -0.3], [POST_X, ARM + 0.16], 0.12, { seed: 91, wear: 0.05, end: 0.09, count: 3, knots: 4 }),
  timber([POST_X + 0.08, ARM], [-0.16, ARM], 0.08, { seed: 92, wear: 0.05, end: 0.065, flat: 0 }),
  timber([POST_X - 0.02, ARM - 0.36], [POST_X - 0.34, ARM - 0.03], 0.05, { seed: 93, wear: 0.04 }),
  strap(POST_X - 0.068, ARM - 0.055, POST_X + 0.068, ARM + 0.055, [[POST_X - 0.03, ARM], [POST_X + 0.03, ARM]]),
  { solids: [stone(POST_X - 0.16, 0.02, 0.2, 0.13, 23), stone(POST_X + 0.17, 0.01, 0.24, 0.15, 25)] },
))
// The board with the marks stands behind the hook: one mark for the free spring and one for every iron.
const BOARD = piece(join(
  { solids: [rect(0.13, HOOK - 0.38, 0.27, HOOK + 0.2)], lines: [[[0.15, HOOK - 0.36], [0.15, HOOK + 0.18]], [[0.25, HOOK - 0.36], [0.25, HOOK + 0.18]]] },
  timber([0.24, HOOK + 0.1], [POST_X, HOOK + 0.1], 0.04, { seed: 94 }), timber([0.24, HOOK - 0.28], [POST_X, HOOK - 0.28], 0.04, { seed: 95 }),
))
const LOG = piece(join(
  { solids: [[[BLOCK.x - 0.3, -0.05], [BLOCK.x + 0.3, -0.05], [BLOCK.x + 0.27, BLOCK.high - 0.02], [BLOCK.x + 0.25, BLOCK.high], [BLOCK.x - 0.26, BLOCK.high], [BLOCK.x - 0.28, BLOCK.high - 0.03]]],
    lines: [-0.2, -0.09, 0.04, 0.17].map((x) => [[BLOCK.x + x, 0.03], [BLOCK.x + x * 0.97, BLOCK.high * 0.5], [BLOCK.x + x * 0.95, BLOCK.high - 0.05]]) },
))
const SIZE = 0.68, HIGH = 0.35 * SIZE
const CASTS = [casting(211), casting(223)]
function drawTen(pen, i, x, y, turn) {
  pen.frame(x, y, turn, () => {
    const relief = reliefOf(pen, 0), { g } = pen
    // A hook under its foot carries the next one.
    g.save()
    g.scale(SIZE, SIZE)
    for (const layer of CASTS[i].layers) drawLayer(pen, layer, relief)
    g.restore()
    pen.engrave('10', 0, -0.216 * SIZE, 0.105 * SIZE)
    pen.line(arc(0, -HIGH + 0.0, 0.024, Math.PI, TWO, 8), 0.011)
  })
}
const TWO = 2 * Math.PI
const hookLevel = ({ spring }) => HOOK - spring.at
// How far each iron is on its way to the hook.
export function followIrons(on, { count }, dt) {
  return on.map((value, i) => near(value, count > i ? 1 : 0, 9, dt)).map((value, i) => (Math.abs(value - (count > i ? 1 : 0)) < 0.004 ? (count > i ? 1 : 0) : value))
}
export function drawScales(pen, { scales }, on) {
  pen.frame(WEIGHT.scales, UPPER, 0, () => {
    const y = hookLevel(scales)
    drawPiece(pen, LOG)
    drawPiece(pen, BOARD)
    for (const way of [0, ...SCALES.irons.map((iron) => iron.way)]) pen.line([[0.14, HOOK - way], [way ? 0.26 : 0.23, HOOK - way]], 0.02, PAINT)
    drawPiece(pen, STAND)
    pen.line([[0, ARM - 0.03], [0, COIL.top]], 0.02)
    const low = y + 0.1
    pen.frame(0, low, Math.PI / 2, () => drawSpring(pen, 0, COIL.top - low, 0, COIL.r, 7, 0.02))
    pen.line([[0, low], [0, y + 0.03]], 0.02)
    pen.line(arc(0, y, 0.03, Math.PI / 2, -Math.PI * 0.75, 9), 0.015)
    // The pointer runs beside the marks.
    pen.shape([[0, y + 0.075], [0.12, y + 0.004], [0.12, y - 0.004], [0, y + 0.045]])
    on.forEach((share, i) => {
      const t = smooth(share), rest = { x: BLOCK.x + (i ? 0.13 : -0.13), y: BLOCK.high + HIGH - 0.02 }, to = { x: 0, y: y - 0.026 - i * (HIGH + 0.02) }
      drawTen(pen, i, mix(rest.x, to.x, t), mix(rest.y, to.y, t) + Math.sin(t * Math.PI) * 0.3, 0)
    })
  })
}
export const scalesGrip = ({ weight }) => ({ x: WEIGHT.scales, y: UPPER + clamp(hookLevel(weight.scales), 0, 2) - 0.1 })
export const marksOf = (weight) => SCALES.irons.map(({ way }) => UPPER + HOOK - way).slice(0, weight.scales.count)
