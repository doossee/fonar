import { AT, UPPER, endOf } from '../way.js'
import { BEAM } from '../beam.js'

export const GATE_BEAM = { x: BEAM.x + BEAM.gate, w: 0.35, h: 3.4, bottom: UPPER }
// The floor is flat, so that the arms can be judged by eye.
export const land = {
  start: { x: AT.beam + 0.9, y: UPPER },
  ground: [{ x0: AT.beam, x1: endOf('beam'), top: UPPER }],
  low: [[BEAM.x + BEAM.trial - 0.6, BEAM.x + BEAM.gate]],
}
