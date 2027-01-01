import { CLOCK } from '../clock.js'
import { UPPER, endOf } from '../way.js'

const { x, water, bank, below } = CLOCK
export const land = {
  start: { x: x + 1.5, y: UPPER },
  ground: [{ x0: x, x1: water, top: UPPER }, { x0: bank, x1: endOf('clock'), top: UPPER }],
  water: [{ x: water, y: UPPER - below }],
  low: [[x + 2.6, x + 4.8]],
}
