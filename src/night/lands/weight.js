import { AT, UPPER, endOf } from '../way.js'
import { WEIGHT } from '../weight.js'

const at = AT.weight
export const BRIDGE_LIMIT = 90
export const LEDGE = { x0: at + 1.3, x1: at + 12, top: UPPER, turf: ['left'] }
export const BRIDGE = { x0: at + 12, x1: at + 17, top: UPPER, h: 0.16 }
export const GATE = { x: WEIGHT.x + WEIGHT.gate, w: 0.35, h: 3.4, bottom: UPPER }
// The shaft of the plate. A footboard leads over it, so that nobody ever stands on the plate itself.
export const SHAFT = { x0: WEIGHT.x - WEIGHT.shaft, x1: WEIGHT.x + WEIGHT.shaft, top: UPPER - WEIGHT.deep, tight: true }
export const BOULDER = { size: 1.2, x: at + 7.6 }

export const land = {
  start: { x: at + 2.2, y: UPPER },
  ground: [LEDGE, { x0: BRIDGE.x1, x1: SHAFT.x0, top: UPPER }, SHAFT, { x0: SHAFT.x1, x1: endOf('weight'), top: UPPER }],
  bare: [[SHAFT.x0 - 0.1, SHAFT.x1 + 0.1]],
  low: [[WEIGHT.x + WEIGHT.dial - 0.7, GATE.x]],
  // Under the rope bridge the water stands high.
  water: [{ x: BRIDGE.x0, y: UPPER - 1.2 }],
  // The night says how heavy the boulder is.
  things: [{ id: 'boulder', shape: 'ball', size: BOULDER.size, mass: 100, x: BOULDER.x, y: UPPER + BOULDER.size / 2, gift: { kind: 'weight', amount: 100 }, until: GATE.x }],
}
