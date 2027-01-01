import { BEAM } from '../beam.js'
import { walkTo } from '../bot.js'

export const hands = {
  toTool: (sim) => walkTo(sim, BEAM.x + sim.beam.shoe - 0.4),
  toCord: (sim) => walkTo(sim, BEAM.x + BEAM.cord - 0.2),
}
