import { play, px, thing, tx, walkTo } from '../bot.js'
import { WEIGHT } from '../weight.js'
import { GATE } from '../world.js'

const use = (sim) => play(sim, () => ({ use: true }), () => true)
export const hands = {
  irons: (sim) => sim.weightIrons,
  known: (sim) => sim.weight.known,
  // Takes the gravity out of the boulder, rolls it over the bridge on the plate and gives it back.
  measure(sim) {
    walkTo(sim, tx(sim, 'boulder') - 1.2)
    use(sim)
    play(sim, () => ({ dir: 1 }), (s) => tx(s, 'boulder') > WEIGHT.x - 0.02 || s.over, 25)
    play(sim, () => ({}), () => false, 0.2)
    if (thing(sim, 'boulder').gifts.length === 0) use(sim)
  },
  toTool: (sim) => walkTo(sim, WEIGHT.x + WEIGHT.rack),
  toCord: (sim) => walkTo(sim, WEIGHT.x + WEIGHT.cord),
  onwards: (sim) => ({ dir: sim.gate > 0.6 || px(sim) < GATE.x - 1.2 ? 1 : 0 }),
}
