import { SIDING, siblingX } from '../couple.js'
import { clamp, smooth } from './ease.js'
import { drawPiece, drawSpring, join, piece, placed, plankEnds, strap, timber } from './joinery.js'
import { LEVER, REACH } from './handlever.js'
import { random } from './parts.js'
import { arc, rect, ring } from './shapes.js'
import { paintText } from './sign.js'
import { stone } from './tackle.js'

// The siding of the experiment. A spring sends the left wagon off, a hook couples it to the right one, and a rope draws both home. The
// second iron comes down on the right one from a crane. All places are metres from the middle of the left wagon and from the ground.
const { half: HALF, gap: GAP, room: ROOM, push: PUSH, post: POST } = SIDING, RIGHT = siblingX, R = 0.1, RAIL = 0.1, HUB = RAIL + R, AXLE = 0.25, TOP = 0.42, LINE = 0.33
const FROM = -HALF - 0.62, TO = RIGHT + ROOM + HALF + 0.42
const rails = (() => {
  const next = random(701), solids = [], bolts = []
  for (let x = FROM + 0.12; x < TO; x += 0.44) {
    const a = (next() - 0.5) * 0.02
    solids.push([[x - 0.075, -0.05], [x + 0.075 + a, -0.05], [x + 0.07, 0.05], [x - 0.07 + a, 0.052]])
    bolts.push([x, 0.058, 0.012])
  }
  return { solids: [...solids, rect(FROM, RAIL - 0.03, TO, RAIL)], bolts }
})()
const TRACK = piece(join(rails,
  // The stop with the spring at the left, the bale of straw at the right.
  timber([FROM + 0.09, -0.25], [FROM + 0.09, 0.62], 0.12, { seed: 703, wear: 0.05, end: 0.1 }), timber([FROM - 0.28, -0.05], [FROM + 0.06, 0.44], 0.07, { seed: 704 }), strap(FROM + 0.02, 0.27, FROM + 0.16, 0.39, [[FROM + 0.09, 0.33]]),
  timber([TO, -0.25], [TO, 0.6], 0.11, { seed: 705, wear: 0.05, end: 0.1 }), { solids: [stone(TO + 0.13, 0.02, 0.2, 0.13, 7)] },
))
const BALE = (() => {
  const next = random(711), stalks = Array.from({ length: 16 }, () => { const x = 0.02 + next() * 0.16, y = 0.17 + next() * 0.34; return [[x, y], [x + 0.05 + next() * 0.06, y + (next() - 0.5) * 0.05]] })
  return { solids: [[[0, 0.14], [0.27, 0.15], [0.28, 0.34], [0.265, 0.54], [0.01, 0.53], [-0.012, 0.33]]], lines: stalks }
})()
const STRAW = piece(BALE)
const PEDESTAL = { solids: [[[-0.075, 0.28], [0.075, 0.28], [0.035, HUB - 0.025], [-0.035, HUB - 0.025]]], bolts: [[0, HUB, 0.022]] }
const HEAD = { solids: [rect(HALF - 0.045, 0.24, HALF - 0.005, TOP - 0.01), [[HALF - 0.012, LINE - 0.05], [HALF, LINE - 0.03], [HALF, LINE + 0.03], [HALF - 0.012, LINE + 0.05]]], bolts: [[HALF - 0.025, 0.28], [HALF - 0.025, 0.38]] }
const wagon = (seed) => piece(join(
  placed(PEDESTAL, -AXLE), placed(PEDESTAL, AXLE), timber([-HALF + 0.04, 0.315], [HALF - 0.04, 0.315], 0.15, { seed, wear: 0.02, flat: 1, count: 0 }), plankEnds(-HALF + 0.01, HALF - 0.01, TOP, 0.034, 8, seed + 1), HEAD, placed(HEAD, 0, -1),
))
const WAGONS = [wagon(721), wagon(731)]
// The iron that makes 100 kg out of 50, with an eye for the hook of the crane.
const IRON = piece({ solids: [[[-0.2, 0], [0.2, 0], [0.21, 0.03], [0.17, 0.2], [0.06, 0.22], [-0.06, 0.22], [-0.17, 0.2], [-0.21, 0.03]], ring(0, 0.255, 0.04)], lines: [[[-0.18, 0.04], [0.18, 0.04]]] })
const CRANE = { x: RIGHT - 0.62, y: 2.1, hang: 0.62 }
const STAND = piece(join(
  timber([CRANE.x, -0.3], [CRANE.x, CRANE.y + 0.1], 0.1, { seed: 741, wear: 0.05, end: 0.085, count: 2, knots: 3 }), timber([CRANE.x - 0.18, CRANE.y], [RIGHT + 0.16, CRANE.y], 0.075, { seed: 742, wear: 0.05 }),
  timber([CRANE.x + 0.03, CRANE.y - 0.45], [RIGHT - 0.16, CRANE.y - 0.03], 0.05, { seed: 743, count: 1 }), strap(CRANE.x - 0.055, CRANE.y - 0.05, CRANE.x + 0.055, CRANE.y + 0.05, [[CRANE.x, CRANE.y]]),
  { solids: [stone(CRANE.x - 0.14, 0.01, 0.17, 0.11, 21), stone(CRANE.x + 0.13, 0.01, 0.15, 0.1, 23)] },
))
const PLATE = piece(join(timber([POST, -0.3], [POST, 0.72], 0.08, { seed: 751, wear: 0.05, end: 0.07 }), strap(POST - 0.05, 0.6, POST + 0.05, 0.7)))
const LOCK = piece({ solids: [[[-0.02, -0.012], [0.2, -0.012], [0.21, 0.035], [0.18, 0.035], [0.175, 0.012], [-0.02, 0.012]]], bolts: [[0, 0, 0.012]] }, false)

const leverAt = (side) => (side.state === 'rolls' ? -0.5 : 0.42)
// The hand is on the lever: leaned back before, thrown to the right after.
export function sidingGrip({ couple: { side } }) {
  const a = leverAt(side)
  return { x: SIDING.x + POST - Math.sin(a) * REACH, y: 1.9 + 0.66 + Math.cos(a) * REACH }
}
const sagging = (x0, x1, y, deep) => Array.from({ length: 7 }, (_, i) => [x0 + ((x1 - x0) * i) / 6, y - deep * 4 * (i / 6) * (1 - i / 6)])
export function drawSiding(pen, { side }, lean) {
  if (!pen.sees(SIDING.x + FROM - 0.5, SIDING.x + TO + 0.5)) return
  pen.frame(SIDING.x, 1.9, 0, () => {
    const { a, b, load, together, state } = side, right = RIGHT + b, draws = state === 'home'
    drawPiece(pen, STAND)
    drawPiece(pen, TRACK)
    const pressed = Math.max(0, right + HALF - (TO - 0.38))
    pen.frame(TO - 0.36 + pressed, 0, 0, () => { pen.g.scale(1 - pressed * 0.9, 1); drawPiece(pen, STRAW) })
    // The spring follows the wagon as far as it reaches.
    const face = -HALF + Math.min(a, PUSH)
    drawSpring(pen, FROM + 0.16, face - 0.02, LINE, 0.06, 6, 0.016)
    pen.rect(face - 0.022, LINE - 0.07, 0.02, 0.14)
    drawPiece(pen, PLATE)
    pen.frame(POST, 0.66, lean, () => drawPiece(pen, LEVER))
    pen.line([[POST, 0.62], [POST - 0.05, 0.07], [-HALF + 0.12, 0.07]], 0.012)
    // Both ropes come home to a small roller under the stop.
    const taut = draws ? 0.004 : 0.05
    pen.rope(sagging(FROM + 0.16, a - HALF, 0.21, Math.min(taut, a * 0.05 + 0.002)), 0.014, -a)
    if (!together) pen.rope(sagging(a + HALF, right - HALF, 0.24, Math.min(taut, 0.03)), 0.014, -b)
    for (const [i, x, moved] of [[0, a, a], [1, right, b]]) pen.frame(x, 0, 0, () => {
      for (const at of [-AXLE, AXLE]) pen.wheel(at, HUB, R, -moved / R, { spokes: 5, rim: 0.22 })
      if (!i) pen.frame(HALF - 0.02, LINE + 0.02, together ? 0 : 0.42, () => drawPiece(pen, LOCK))
      drawPiece(pen, WAGONS[i])
      pen.edge([[-HALF, TOP - 0.004], [HALF, TOP - 0.004]], 0.009)
      const size = clamp(12 / pen.scale(), 0.14, 0.2)
      paintText(pen, i && load > 0.98 ? '100 кг' : '50 кг', 0, 0.315, size)
    })
    // The crane lets the iron down and keeps its hook up there while the wagon is away with it.
    const down = smooth(load), low = TOP + (1 - down) * CRANE.hang, away = load === 1 && (b > 0 || state === 'rolls')
    pen.frame(load === 1 ? right : RIGHT, low, 0, () => {
      drawPiece(pen, IRON)
      paintText(pen, '50', 0, 0.1, 0.13)
    })
    const hook = away ? TOP + 0.75 : low + 0.3
    pen.chain([[RIGHT, CRANE.y - 0.08], [RIGHT, hook + 0.06]], -hook, 0.04)
    pen.line(arc(RIGHT, hook, 0.036, 1.8, 6.2, 9), 0.018)
    pen.wheel(RIGHT, CRANE.y - 0.07, 0.055, hook * 12, { spokes: 3, rim: 0.3, hub: 0.4 })
  })
}
export const leverLean = leverAt
