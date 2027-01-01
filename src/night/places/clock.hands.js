import { play, walkTo } from '../bot.js'
import { CLOCK } from '../clock.js'

export const hands = {
  known: ({ clock }) => clock.known,
  measure(sim) {
    walkTo(sim, CLOCK.bell)
    play(sim, () => ({ use: true }), () => true)
  },
  toTool: (sim) => walkTo(sim, CLOCK.crank - 0.3),
  toCord(sim) {
    walkTo(sim, CLOCK.cord)
    play(sim, () => ({}), (s) => s.clock.state === 'home', 12)
  },
}
