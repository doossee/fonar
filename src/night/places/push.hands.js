import { play, px, walkTo } from '../bot.js'
import { FEET } from '../carry.js'
import { UPPER } from '../way.js'
import { ownX } from '../wagons.js'
import { ridesWagon } from './push.js'

const feet = (sim) => sim.player.translation().y - FEET - UPPER
export const hands = {
  irons: (sim) => sim.irons,
  toTool: (sim) => walkTo(sim, sim.irons.x),
  // Up on the second wagon, which stands in the way, and over the gap.
  toCord(sim) {
    const to = ownX(sim.wagons) - 0.4
    play(sim, (s) => ({ dir: Math.sign(to - px(s)), jump: s.grounded && feet(s) < 0.3 }), (s) => ridesWagon(s) && Math.abs(to - px(s)) < 0.15, 12)
    play(sim, () => ({}), () => false, 0.4)
  },
}
