import { LOWER, AT, endOf } from '../way.js'
import { MEET } from '../meet.js'

export const GATE_MEET = { x: MEET.x + MEET.gate, w: 0.35, h: 3.4, bottom: LOWER }
export const land = {
  start: { x: AT.meet + 1.3, y: LOWER },
  ground: [{ x0: AT.meet, x1: endOf('meet'), top: LOWER }],
  low: [[MEET.x + MEET.basket - 0.4, GATE_MEET.x]],
}
