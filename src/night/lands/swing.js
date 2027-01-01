import { AT, UPPER, endOf } from '../way.js'
import { SWING } from '../swing.js'

const at = AT.swing
export const land = {
  start: { x: at + 1.5, y: UPPER },
  ground: [{ x0: at, x1: at + 5.9, top: UPPER, turf: ['right'] }, { x0: at + 14.2, x1: endOf('swing'), top: UPPER, turf: ['left'] }],
  bare: [[SWING.crankX - 0.28, SWING.crankX + 0.28]],
}
