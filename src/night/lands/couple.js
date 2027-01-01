import { COUPLE } from '../couple.js'
import { AT, UPPER, endOf } from '../way.js'

const [NEAR, FAR] = COUPLE.ravine.map((x) => COUPLE.x + x)
export const land = {
  start: { x: AT.couple + 1.3, y: UPPER },
  ground: [{ x0: AT.couple, x1: NEAR, top: UPPER }, { x0: FAR, x1: endOf('couple'), top: UPPER }],
  low: [[AT.couple + 2, NEAR], [FAR, FAR + 1.5]],
}
