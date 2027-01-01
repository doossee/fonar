import { play, px, walkTo } from '../bot.js'
import { STAR, sits } from '../star.js'

export const hands = {
  measure(sim) {
    walkTo(sim, STAR.x + STAR.beads)
    play(sim, () => ({ use: true }), () => true)
  },
  known: (sim) => sim.star.known,
  toTool: (sim) => walkTo(sim, STAR.x + STAR.crank - 0.35),
  // Onto the step: its cord hangs beside whoever sits there.
  toCord(sim) {
    walkTo(sim, STAR.x - STAR.bank)
    play(sim, () => ({ use: true }), () => true)
    play(sim, () => ({}), (s) => sits(s.star), 6)
  },
  // Whoever comes back to a solved place flies again, and climbs down from the other pole to the bank.
  onwards(sim) {
    const { star } = sim, dx = px(sim) - STAR.x
    if (star.state === 'free') return dx < 0 && dx > -STAR.bank - 0.1 && sim.grounded ? { use: true } : { dir: 1 }
    return star.side < 0 ? { use: sits(star) } : { dir: 1 }
  },
}
