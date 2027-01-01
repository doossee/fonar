import { DRUM } from '../drum.js'
import { RACK, isBeside, ironAt } from '../irons.js'
import { mix } from './ease.js'
import { drawIrons, slotOf } from './irons.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'

// The irons of the drum hang on a rack on the bank. There is a gallery in the rock: an iron goes down into it behind a curb of
// timber, comes out in the shaft below the drum and is drawn up on its hook.
const CURB = piece(join(
  timber([-RACK.half + 0.16, 0.06], [RACK.half - 0.16, 0.06], 0.17, { seed: 811, wear: 0.04, count: 2 }),
  ...[-1, 0, 1].map((side) => strap(side * (RACK.half - 0.4) - 0.035, -0.04, side * (RACK.half - 0.4) + 0.035, 0.15, [[side * (RACK.half - 0.4), 0.1]])),
))
const DOWN = 1.1, UNDER = 0.36, TURN = 0.5
// Down behind the curb, and in the shaft from the wall to its place and up.
function through(on, from, to) {
  if (on <= TURN) return { x: from.x, y: from.y - (on / TURN) * (from.y - (DRUM.low + 1.2) + DOWN) }
  const s = (on - TURN) / (1 - TURN), along = Math.min(1, s / 0.75), up = Math.max(0, (s - 0.6) / 0.4)
  return { x: mix(DRUM.x - DRUM.shaft - 0.4, to.x, along * (2 - along)), y: to.y - UNDER * 0.4 * (1 - up * up * (3 - 2 * up)) }
}
// `bottom` is the lower side of the drum.
export function drawDrumIrons(pen, sim, bottom, swing) {
  const row = sim.drumIrons, { x } = sim.player.translation()
  const near = sim.tasks.drum.state === 'set' && isBeside(row, sim.player.translation()) ? Math.round((x - ironAt(row, 0)) / (ironAt(row, 1) - ironAt(row, 0))) : -1
  const hook = (kg) => slotOf(kg, { x: DRUM.x, y: bottom + 0.02 })
  for (const kg of [2, 4, 8, 16, 32, 64]) {
    const at = hook(kg)
    pen.line([[at.x, bottom], [at.x, at.y + 0.02], [at.x + 0.018, at.y], [at.x + 0.038, at.y + 0.022]], 0.014)
  }
  drawIrons(pen, row, hook, { chosen: near, swing, way: through })
  if (pen.sees(row.x - RACK.half, row.x + RACK.half)) pen.frame(row.x, row.y, 0, () => drawPiece(pen, CURB))
}
