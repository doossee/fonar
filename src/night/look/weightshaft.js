import { WEIGHT } from '../weight.js'
import { UPPER } from '../world.js'
import { mix, smooth } from './ease.js'
import { canvas, soften, tapered } from './forest.js'
import { steps } from './lines.js'
import { random, rough } from './parts.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { rect } from './shapes.js'

// The far wall of the shaft of the plate, pale with mist, so that the black irons before it are easy to read, and the timber
// that lines the shaft. All places are metres from the middle of the plate and from the ground.
const { shaft: HALF, deep: DEEP } = WEIGHT, SHARP = 110, ABOVE = 0.06
const dark = (a) => `rgba(34,40,39,${a})`, pale = (a) => `rgba(232,238,235,${a})`
// How bright it is by its depth, and how much of the forest it hides.
const LIGHT = [[-ABOVE, 176, 0], [0.16, 166, 0.7], [0.42, 152, 1], [1.5, 146, 1], [2.4, 134, 1], [DEEP, 118, 1]]

function paintWall() {
  const image = canvas(HALF * 2 * SHARP, (DEEP + ABOVE) * SHARP), g = image.getContext('2d'), next = random(4177)
  g.setTransform(SHARP, 0, 0, -SHARP, HALF * SHARP, ABOVE * SHARP)
  const light = g.createLinearGradient(0, ABOVE, 0, -DEEP)
  for (const [down, v, a] of LIGHT) light.addColorStop((down + ABOVE) / (DEEP + ABOVE), `rgba(${v - 3},${v + 3},${v + 1},${a})`)
  g.fillStyle = light
  g.fillRect(-HALF, -DEEP, HALF * 2, DEEP + ABOVE)
  g.globalCompositeOperation = 'source-atop'
  // Courses of rough stone: the joints wander, and every stone has its own shade.
  for (let y = -0.2, row = 0; y > -DEEP; row++) {
    const high = 0.24 + next() * 0.16
    for (let x = -HALF - next() * 0.4; x < HALF;) {
      const wide = 0.32 + next() * 0.5
      g.fillStyle = next() < 0.5 ? dark(0.03 + next() * 0.07) : pale(0.02 + next() * 0.06)
      g.fillRect(x + 0.012, y - high + 0.012, wide - 0.024, high - 0.024)
      g.fillStyle = dark(0.24)
      tapered(g, steps(0, 1, 6).map((t) => [x + rough(t * 3 + row, x) * 0.014, y - high * t]), 0.008, 0.013)
      x += wide
    }
    g.fillStyle = dark(0.26)
    tapered(g, steps(-HALF, HALF, 26).map((x) => [x, y + rough(x * 4, row * 7) * 0.014]), 0.009, 0.014)
    g.fillStyle = pale(0.12)
    tapered(g, steps(-HALF, HALF, 26).map((x) => [x, y - 0.014 + rough(x * 4, row * 7) * 0.014]), 0.004, 0.007)
    y -= high
  }
  // The sides are the darkest, there the wall meets the black earth.
  for (const side of [-1, 1]) {
    const shade = g.createLinearGradient(side * HALF, 0, side * (HALF - 0.5), 0)
    for (const [stop, a] of [[0, 0.5], [0.4, 0.18], [1, 0]]) shade.addColorStop(stop, dark(a))
    g.fillStyle = shade
    g.fillRect(side > 0 ? HALF - 0.5 : -HALF, -DEEP, 0.5, DEEP + ABOVE)
  }
  // Water has run down over the stones.
  for (const [x, from, wide] of [[-0.72, 0.5, 0.09], [0.55, 1.1, 0.07], [0.1, 0.3, 0.05]]) {
    g.fillStyle = dark(0.08)
    tapered(g, [[x, -from], [x + 0.02, mix(-from, -DEEP, 0.5)], [x - 0.01, -DEEP]], wide * 0.4, wide)
  }
  const mist = g.createLinearGradient(0, -DEEP, 0, -DEEP + 1.1)
  for (const [stop, a] of [[0, 0.5], [0.5, 0.2], [1, 0]]) mist.addColorStop(stop, `rgba(170,177,174,${a * smooth(1)})`)
  g.fillStyle = mist
  g.fillRect(-HALF, -DEEP, HALF * 2, 1.1)
  return soften(image, 1.1)
}

const POST = HALF - 0.09
const LINING = piece(join(
  ...[-1, 1].map((side) => timber([side * POST, -DEEP], [side * POST, -0.05], 0.12, { seed: 71 + side, wear: 0.05, count: 3, knots: 2 })),
  timber([-HALF, -DEEP + 0.06], [HALF, -DEEP + 0.06], 0.14, { seed: 75, wear: 0.05, flat: 1 }),
  ...[-1, 1].flatMap((side) => [0.5, 1.75, 2.5].map((down) => strap(side * POST - 0.07, -down - 0.035, side * POST + 0.07, -down + 0.035, [[side * POST, -down]]))),
  // The cast shoe in which the spring stands.
  { solids: [rect(-0.4, -DEEP + 0.12, 0.4, -DEEP + 0.19), rect(-0.3, -DEEP + 0.19, 0.3, -DEEP + 0.25)], lines: [[[-0.38, -DEEP + 0.175], [0.38, -DEEP + 0.175]]], bolts: [[-0.35, -DEEP + 0.15], [0.35, -DEEP + 0.15]] },
))
export const SPRING_FOOT = -DEEP + 0.24
let wall = null
export function drawShaft(pen) {
  const { g } = pen
  wall ??= paintWall()
  g.save()
  g.translate(WEIGHT.x - HALF, UPPER + ABOVE)
  g.scale(1, -1)
  g.drawImage(wall, 0, 0, HALF * 2, DEEP + ABOVE)
  g.restore()
  pen.frame(WEIGHT.x, UPPER, 0, () => drawPiece(pen, LINING))
}
