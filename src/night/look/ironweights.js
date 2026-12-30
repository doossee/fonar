import { TAU } from '../units.js'
import { DRUM } from '../drum.js'
import { smooth } from './ease.js'
import { random } from './parts.js'
import { assemble, both, drawLayer, reliefOf } from './carpentry.js'
import { mirror, rect, ring } from './shapes.js'

// A weight in its own frame hangs from the place where its ring lies on the hook.
const EYE = { y: -0.034, in: 0.034, out: 0.052 }
const FOOT = EYE.y + EYE.out - 0.35
function casting(seed) {
  const next = random(seed), chip = 0.004 + next() * 0.01, side = next() < 0.5 ? 1 : -1
  const half = [[0, FOOT], [0.13, FOOT], [0.14, FOOT + 0.007], [0.142, FOOT + 0.016], [0.142, FOOT + 0.042], [0.132, FOOT + 0.052], [0.124, -0.148],
    [0.132, -0.138], [0.132, -0.112], [0.122, -0.102], [0.052, -0.098], [0.036, -0.086], [0.032, -0.066], [0, -0.066]]
  // Each was dropped on an upper corner once, so the castings are not all alike.
  const outline = [...half, ...mirror(half).slice(1, -1)].map(([x, y]) => (x === 0.122 * side ? [x - chip * side, y - chip * 0.5] : [x, y]))
  const panel = [[-0.092, -0.272], [0.092, -0.272], [0.098, -0.266], [0.094, -0.162], [0.088, -0.156], [-0.088, -0.156], [-0.094, -0.162], [-0.098, -0.266], [-0.092, -0.272]]
  const pits = Array.from({ length: 22 }, () => [(next() - 0.5) * 0.24, FOOT + 0.01 + next() * 0.21])
    .filter(([x, y]) => Math.abs(x) > 0.1 || y < -0.28 || y > -0.15)
  return assemble([{
    shapes: [outline, ring(0, EYE.y, EYE.out, 24)], holes: [ring(0, EYE.y, EYE.in, 18)],
    lines: [...both([[0, FOOT + 0.047], [0.134, FOOT + 0.047]]), ...both([[0, -0.143], [0.126, -0.143]]), panel], nails: pits,
  }])
}
const WEIGHTS = DRUM.hooks.map((_, i) => casting(11 + i * 7))
export const SHELF = { top: DRUM.low - DRUM.tall - 0.05 - 0.06 + FOOT + 0.002 }
const RESTING = SHELF.top - FOOT

// Every hook is a steep screw in the beam of the drum. It turns into the ring, and turning on it draws the weight up from the
// shelf: 0 is a free hook, 1 one that carries.
const SCREW = { turns: 2.25, long: 0.085, bowl: 0.049, reach: 0.04, width: 0.017 }
const bearing = (hold) => -SCREW.bowl - SCREW.long * (1 - smooth(hold))
const TAKEN = 0.4
// `bottom` is the lower side of the drum. Returns where the ring of a weight is.
const ringAt = (bottom, hold) => (hold > TAKEN ? Math.max(RESTING, bottom + bearing(hold)) : RESTING)

const threadFrom = (down) => Array.from({ length: 4 }, (_, i) => [[-0.0105, down - i * 0.014], [0.0105, down - i * 0.014 - 0.007]])
function drawHook(pen, x, bottom, hold) {
  const low = bottom + bearing(hold) - SCREW.width / 2, side = Math.sin((1 - smooth(hold)) * SCREW.turns * TAU) * SCREW.reach
  pen.shape(rect(x - 0.03, bottom - 0.013, x + 0.03, bottom + 0.004))
  pen.line([[x, bottom], [x, low + 0.014], [x + side * 0.2, low], [x + side * 0.8, low], [x + side, low + 0.014], [x + side, low + 0.04]], SCREW.width)
  pen.trace(threadFrom(bottom - 0.016).map((line) => line.map(([dx, y]) => [x + dx, y])), 0.005)
}
// `holds` tells how far each hook has turned, `swing` how far the weights that hang swing to the side.
export function drawWeights(pen, bottom, holds, swing) {
  DRUM.hooks.forEach((at, i) => {
    const y = ringAt(bottom, holds[i]), free = y - RESTING
    drawHook(pen, at, bottom, holds[i])
    pen.frame(at, y, free > 0.03 ? swing(i) : 0, () => {
      const relief = reliefOf(pen, 0)
      for (const layer of WEIGHTS[i].layers) drawLayer(pen, layer, relief)
      pen.engrave(String(DRUM.weight), 0, -0.216, 0.105)
    })
  })
}
