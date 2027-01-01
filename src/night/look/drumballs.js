import { ASIDE, BALLS } from '../balls.js'
import { UPPER } from '../world.js'
import { mix, near, smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { LEVER, REACH } from './handlever.js'
import { paintText } from './sign.js'
import { stone } from './tackle.js'

// The two balls of the experiment on their gallows, in metres from where they touch and from the ground. A cord from each side draws a
// ball back and holds it at the end of its way; the ball that is not needed waits on a peg of the left post.
const { long: LONG, low: LOW, post: POST } = BALLS, BEAM = LOW + LONG + 0.06, SIDE = LOW + 0.1
// One metal: three times the mass is 1.44 times as wide.
const radiusOf = (kg) => 0.088 * Math.cbrt(kg)
const FRAME = piece(join(
  ...[-1, 1].flatMap((side) => [
    timber([side * POST, -0.3], [side * (POST - 0.08), BEAM + 0.1], 0.095, { seed: 831 + side, wear: 0.06, end: 0.08, count: 2, knots: 2 }),
    timber([side * (POST - 0.09), BEAM - 0.5], [side * (POST - 0.52), BEAM - 0.02], 0.05, { seed: 834 + side, count: 1 }),
    { solids: [stone(side * (POST + 0.13), 0.01, 0.16, 0.11, 41 + side), stone(side * (POST - 0.14), 0.01, 0.12, 0.08, 45 + side)] },
  ]),
  timber([-POST - 0.12, BEAM + 0.03], [POST + 0.12, BEAM + 0.03], 0.085, { seed: 837, wear: 0.05, count: 2 }),
  ...[-1, 1].map((side) => strap(side * (POST - 0.08) - 0.05, BEAM - 0.02, side * (POST - 0.08) + 0.05, BEAM + 0.08, [[side * (POST - 0.08), BEAM + 0.03]])),
  { bolts: [[-0.1, BEAM + 0.02, 0.02], [0.1, BEAM + 0.02, 0.02]] },
))
const PEG = { x: -POST + 0.16, y: 1.62 }
const SHELF = piece(join(timber([-POST + 0.03, PEG.y - 0.1], [PEG.x + 0.12, PEG.y - 0.1], 0.04, { seed: 841, count: 1 }), timber([-POST + 0.03, PEG.y - 0.28], [PEG.x + 0.06, PEG.y - 0.12], 0.03, { seed: 842, count: 0 })))
const PIN = { x: -POST + 0.02, y: 0.62 }

const leans = new WeakMap(), leanOf = ({ state }) => (state === 'held' ? 0.42 : -0.5)
export function ballsGrip({ balls }) {
  const a = leanOf(balls)
  return { x: BALLS.x + PIN.x - Math.sin(a) * REACH, y: UPPER + PIN.y + Math.cos(a) * REACH }
}

function drawBall(pen, kg, x, y, turn, label) {
  const r = radiusOf(kg)
  pen.frame(x, y, turn, () => {
    pen.disc(0, 0, r)
    pen.line([[-0.02, r - 0.005], [0, r + 0.03], [0.02, r - 0.005]], 0.012)
    pen.traceRing(0, 0, r * 0.82, 0.006)
    pen.rimRound(0, 0, r - 0.004, 0.012)
  })
  const size = Math.max(0.13, 12 / pen.scale())
  if (!label) return
  pen.line([[x + label * r * 0.6, y - r * 0.7], [x + label * (r + 0.06 + size), y - r - size * 0.05]], 0.008)
  paintTag(pen, `${kg} кг`, x + label * (r + 0.06 + size), y - r - size * 0.75, size)
}
// The mass stands on a chip of slate that hangs under the ball.
function paintTag(pen, words, x, y, size) {
  const half = size * 1.35, high = size * 0.72
  pen.shape([[x - half, y - high], [x + half, y - high + 0.01], [x + half - 0.01, y + high], [x - half + 0.012, y + high - 0.008]])
  paintText(pen, words, x, y, size)
}
const hangs = (side, r, along) => {
  const a = along / LONG
  return { top: [side * r, BEAM - 0.02], x: side * r + Math.sin(a) * LONG, y: BEAM - 0.02 - Math.cos(a) * (LONG + 0.04), a }
}
function drawHanging(pen, side, kg, along, pullsAside) {
  const r = radiusOf(kg), { top, x, y, a } = hangs(side, r, along), dx = Math.sin(a), up = Math.cos(a), wheel = [side * (POST - 0.12), SIDE + 0.12]
  const slack = pullsAside ? 0 : Math.max(0, ASIDE - side * along) * 0.35
  const eye = [x + side * r * 0.9, y], middle = [(eye[0] + wheel[0]) / 2, Math.max(0.05, (eye[1] + wheel[1]) / 2 - slack)]
  pen.rope([eye, middle, wheel], 0.01)
  pen.line([top, [x - dx * (r + 0.02), y + up * (r + 0.02)]], 0.014)
  drawBall(pen, kg, x, y, a, side)
}
export function drawBalls(pen, balls, time) {
  if (!pen.sees(BALLS.x - 2, BALLS.x + 2)) return
  const goal = leanOf(balls), m = leans.get(balls) ?? { at: goal, time }
  Object.assign(m, { at: near(m.at, goal, 14, Math.min(0.1, Math.max(0, time - m.time))), time })
  leans.set(balls, m)
  pen.frame(BALLS.x, UPPER, 0, () => {
    const { a, b, heavy, changed, state } = balls, kg = BALLS.left[heavy], other = BALLS.left[1 - heavy], over = smooth(changed), still = state !== 'swings'
    drawPiece(pen, FRAME)
    drawPiece(pen, SHELF)
    for (const side of [-1, 1]) pen.wheel(side * (POST - 0.09), SIDE + 0.12, 0.05, 0, { spokes: 4, rim: 0.3, hub: 0.3 })
    drawHanging(pen, 1, BALLS.right, b, still)
    // The one goes up to the peg while the other comes down to the string.
    const place = (mass) => hangs(-1, radiusOf(mass), a), rest = (mass) => ({ x: PEG.x, y: PEG.y - 0.08 + radiusOf(mass) })
    const goes = (mass, share) => {
      const down = place(mass), up = rest(mass)
      drawBall(pen, mass, mix(up.x, down.x, share), mix(up.y, down.y, share) + Math.sin(share * Math.PI) * 0.25, 0, 0)
    }
    if (over < 1) {
      const { top } = place(kg)
      goes(kg, over)
      goes(other, 1 - over)
      pen.line([top, [top[0] + Math.sin(a / LONG) * LONG * 0.95, top[1] - Math.cos(a / LONG) * LONG * 0.95]], 0.014)
    } else {
      const up = rest(other)
      drawBall(pen, other, up.x, up.y, 0, 0)
      drawHanging(pen, -1, kg, a, still)
    }
    pen.frame(PIN.x, PIN.y, m.at, () => drawPiece(pen, LEVER))
  })
}
