import { AT, UPPER, endOf } from '../way.js'
import { WAGONS } from '../wagons.js'

export const GATE1 = { x: WAGONS.x + WAGONS.gate, w: 0.35, h: 3.4, bottom: UPPER }
export const land = {
  start: { x: AT.push + 1, y: UPPER },
  ground: [{ x0: AT.push, x1: endOf('push'), top: UPPER }],
  low: [[AT.push + 1.8, GATE1.x]],
}
