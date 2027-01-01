import { AT, UPPER, endOf } from '../way.js'
import { WHEEL } from '../wheel.js'
import { TRIAL } from '../wheeltrial.js'

const at = AT.wheel
export const GATE_WHEEL = { x: WHEEL.x + WHEEL.gate, w: 0.35, h: 3.4, bottom: UPPER }
export const land = {
  start: { x: at + 0.8, y: UPPER },
  ground: [{ x0: at, x1: endOf('wheel'), top: UPPER }],
  low: [[TRIAL.x - 0.8, GATE_WHEEL.x]],
}
