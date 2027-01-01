import { SLING } from '../sling.js'
import { AT, UPPER, endOf } from '../way.js'

const { x, hinge, gap, rope, cord } = SLING
export const land = {
  start: { x: AT.sling + 0.6, y: UPPER },
  ground: [{ x0: AT.sling, x1: x + hinge, top: UPPER }, { x0: x + hinge + gap, x1: endOf('sling'), top: UPPER }],
  low: [[x + rope - 0.4, x + cord + 0.4], [x + hinge - 0.7, x + hinge]],
}
