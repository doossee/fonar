import { AT, UPPER, endOf } from '../way.js'
import { THROW } from '../throw.js'

const { edge, bank, tries } = THROW
export const land = {
  start: { x: AT.throw + 1.2, y: UPPER },
  ground: [{ x0: AT.throw, x1: edge, top: UPPER }, { x0: edge + bank, x1: endOf('throw'), top: UPPER }],
  low: [[edge + tries - 0.6, edge], [edge + bank, edge + bank + 1.4]],
}
