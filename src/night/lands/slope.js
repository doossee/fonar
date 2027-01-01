import { AT, UPPER, endOf } from '../way.js'
import { SLOPE } from '../slope.js'

const at = AT.slope, { topX, floor, rise, h } = SLOPE, bank = topX + 2.1
export const land = {
  start: { x: at + 1.6, y: UPPER },
  ground: [
    { x0: at, x1: topX + 0.2, top: floor }, { x0: topX + 0.2, x1: bank, top: floor - h - 0.03 },
    { x0: bank, x1: bank + 3.1, top: floor + rise, tight: true }, { x0: bank + 3.1, x1: endOf('slope'), top: floor + rise / 2 },
  ],
  bare: [[topX + 0.2, bank + 0.05]],
  low: [[at + 4, topX]],
}
