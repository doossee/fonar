import { play, walkTo } from '../bot.js'
import { MEET, boxAt } from '../meet.js'

export const hands = {
  way: -1,
  known: (sim) => sim.meet.known,
  measure(sim) {
    walkTo(sim, MEET.x + MEET.basket)
    play(sim, () => ({ use: true }), () => true)
  },
  toTool: (sim) => walkTo(sim, boxAt(sim.meet) + 0.5),
  toCord: (sim) => walkTo(sim, MEET.x + MEET.cord),
}
