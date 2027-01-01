import { AT, UPPER, endOf } from '../way.js'

const at = AT.forest
export const land = {
  start: { x: at + 1.2, y: UPPER },
  ground: [{ x0: at, x1: at + 5, top: UPPER }, { x0: at + 5, x1: endOf('forest'), top: 0, turf: ['right'] }],
}
