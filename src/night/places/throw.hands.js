import { px, walkTo } from '../bot.js'
import { THROW } from '../throw.js'

export const hands = {
  toTool: (sim) => walkTo(sim, THROW.edge + THROW.crank),
  toCord: (sim) => walkTo(sim, THROW.edge + THROW.cord),
  // Nobody steps out over the pit before the bridge lies.
  onwards: (sim) => ({ dir: sim.thrower.bridge === 1 || px(sim) < THROW.edge - 1 ? 1 : 0 }),
}
