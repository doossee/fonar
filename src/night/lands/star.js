import { AT, UPPER, endOf } from '../way.js'
import { STAR } from '../star.js'

const PIT = [STAR.x - STAR.wall, STAR.x + STAR.wall]
export const land = {
  start: { x: AT.star + 1.1, y: UPPER },
  ground: [{ x0: AT.star, x1: PIT[0], top: UPPER }, { x0: PIT[1], x1: endOf('star'), top: UPPER }],
  // Nobody can see the bottom of this pit.
  water: [{ x: PIT[0], y: STAR.y - STAR.deep - 1 }],
}
