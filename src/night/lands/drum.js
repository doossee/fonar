import { AT, UPPER, endOf } from '../way.js'
import { BALLS } from '../balls.js'
import { DRUM } from '../drum.js'

const at = AT.drum
// The floor of the shaft carries the springs, and the cliff behind it is as high as the child has to fly.
const SHAFT = [DRUM.x - DRUM.shaft, DRUM.x + DRUM.shaft], CLIFF = SHAFT[1] + 4.1, DOWN = 1.25
export const DRUM_FLOOR = DRUM.low - DRUM.tall - DRUM.under
export const land = {
  start: { x: at + 1.4, y: UPPER },
  // Nothing grows under the balls and the irons and before the foot of the oak.
  clear: [[BALLS.x - 1.6, BALLS.x + 1.6], [DRUM.x + DRUM.rack - 1.9, DRUM.x + DRUM.rack + 1.9], [DRUM.x + 2.45, DRUM.x + 4.85]],
  ground: [
    { x0: at, x1: SHAFT[0], top: UPPER }, { x0: SHAFT[0], x1: SHAFT[1], top: DRUM_FLOOR }, { x0: SHAFT[1], x1: CLIFF, top: DRUM.low + DRUM.bough },
    { x0: CLIFF, x1: CLIFF + DOWN, top: UPPER + 2 }, { x0: CLIFF + DOWN, x1: endOf('drum'), top: UPPER + 1 },
  ],
}
