import { UPPER, endOf } from '../way.js'
import { DROP } from '../drop.js'

export const GATE_DROP = { x: DROP.x + DROP.gate, w: 0.35, h: 3.4, bottom: UPPER }
export const land = {
  start: { x: DROP.ledge + 2, y: UPPER },
  ground: [{ x0: DROP.ledge, x1: endOf('drop'), top: UPPER }],
  low: [[DROP.x + DROP.stone - 0.5, DROP.x + DROP.gate]],
}
