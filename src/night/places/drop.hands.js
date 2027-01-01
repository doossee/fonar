import { walkTo } from '../bot.js'
import { DROP } from '../drop.js'

export const hands = {
  way: -1,
  known: (sim) => sim.drop.known,
  toTool: (sim) => walkTo(sim, DROP.x + DROP.crank),
  toCord: (sim) => walkTo(sim, DROP.x + DROP.cord),
}
