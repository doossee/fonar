import { play, px, walkTo } from '../bot.js'
import { SLOPE } from '../slope.js'
import { handleAt } from './slope.js'

const inCabin = SLOPE.liftX + SLOPE.cord + 0.15
export const hands = {
  way: -1,
  toTool: (sim) => walkTo(sim, handleAt(sim.lift) - 0.5),
  toCord(sim) {
    walkTo(sim, inCabin)
    play(sim, () => ({}), () => false, 0.3)
  },
  // A solved night: into the cabin, up with the cord, and on over the bank.
  onwards(sim) {
    const x = px(sim), { lift } = sim, below = sim.player.translation().y < SLOPE.floor + 1.5
    if (below && x > inCabin - 0.1 && x < SLOPE.liftX + SLOPE.half) return { dir: 0, use: lift.state === 'ready' }
    return { dir: 1, jump: sim.grounded && !below }
  },
}
