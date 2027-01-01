import { DRUM } from '../drum.js'
import { UPPER } from '../world.js'
import { clamp, near } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { wind } from './parts.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'
import { stone } from './tackle.js'

// The gallows beside the shaft, in metres from the axis of the drum and from the bank. The cord goes over its arm, down along the
// post and into the shaft to the catches. It is as long as the drum hangs low that night.
const POST = -1.42, ARM = 1.98, END = DRUM.cord, BANK = UPPER - DRUM.low
const FRAME = piece(join(
  timber([POST, -0.3], [POST, ARM + 0.12], 0.1, { seed: 821, wear: 0.06, end: 0.08, count: 2, knots: 3 }), timber([POST - 0.14, ARM], [END + 0.1, ARM], 0.07, { seed: 822, wear: 0.05 }),
  timber([POST + 0.02, ARM - 0.46], [POST + 0.42, ARM - 0.03], 0.048, { seed: 823, count: 1 }), strap(POST - 0.055, ARM - 0.05, POST + 0.055, ARM + 0.05, [[POST, ARM]]),
  { solids: [stone(POST - 0.15, 0.01, 0.16, 0.12, 31), stone(POST + 0.13, 0.01, 0.13, 0.09, 33)] },
))
const from = ARM - 0.05
const longFor = ({ h }) => from - 0.05 - (h - BANK + DRUM.grip)

const pulls = new WeakMap()
function pulledOf(sim, time) {
  const goal = ['ready', 'up', 'land', 'hang'].includes(sim.drum.state) ? 0 : 1, m = pulls.get(sim) ?? { at: goal, time }
  Object.assign(m, { at: near(m.at, goal, 14, clamp(time - m.time, 0, 0.1)), time })
  pulls.set(sim, m)
  return m.at * TUG
}
export function drawDrumCord(pen, { sim, time }) {
  if (!pen.sees(DRUM.x - 2, DRUM.x)) return
  const pulled = pulledOf(sim, time)
  pen.frame(DRUM.x, UPPER, 0, () => {
    drawPiece(pen, FRAME)
    pen.rope([[END, ARM + 0.045], [POST + 0.1, ARM + 0.05]], 0.016, pulled)
    pen.rope([[POST + 0.065, ARM - 0.02], [POST + 0.07, 0.2], [-DRUM.shaft - 0.06, 0.02], [-DRUM.shaft + 0.04, -0.12]], 0.016, pulled)
    pen.wheel(END, ARM + 0.012, 0.045, -pulled / 0.045, { spokes: 4, rim: 0.3, hub: 0.3 })
    pen.wheel(POST + 0.02, ARM + 0.012, 0.045, -pulled / 0.045, { spokes: 4, rim: 0.3, hub: 0.3 })
    drawTassel(pen, END, from, longFor(sim.drum.q), pulled, wind(time, DRUM.x) * 0.02)
  })
}
export const cordGrip = (sim) => ({ x: DRUM.x + END, y: UPPER + tasselGrip(from, longFor(sim.drum.q), (pulls.get(sim)?.at ?? 0) * TUG) })
