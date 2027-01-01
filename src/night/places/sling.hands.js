import { px, walkTo } from '../bot.js'
import { SLING } from '../sling.js'

export const hands = {
  toTool: (sim) => walkTo(sim, SLING.x + SLING.crank),
  toCord: (sim) => walkTo(sim, SLING.x + SLING.cord),
  // Whoever goes up to the bridge waits until it lies.
  onwards: (sim) => ({ dir: sim.slinger.bridge === 1 || px(sim) < SLING.x + SLING.hinge - 1 ? 1 : 0 }),
}
