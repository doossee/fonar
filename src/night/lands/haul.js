import { HAUL } from '../haul.js'
import { AT, UPPER, endOf } from '../way.js'

export const GATE_HAUL = { x: HAUL.x + HAUL.gate, w: 0.35, h: 3.4, bottom: UPPER, wire: 0.1 }
export const land = {
  start: { x: AT.haul + 1.6, y: UPPER },
  ground: [{ x0: AT.haul, x1: endOf('haul'), top: UPPER }],
  low: [[AT.haul, GATE_HAUL.x + 0.4]],
  bare: [[HAUL.x - 1.4, HAUL.x + HAUL.winch + 0.8]],
}
