import { play, px, walkTo } from '../bot.js'
import { DRUM } from '../drum.js'

const onto = (sim) => ({ dir: 1, jump: sim.grounded && px(sim) > DRUM.x - DRUM.shaft - 0.45 && px(sim) < DRUM.x - DRUM.shaft })
export const hands = {
  irons: (sim) => sim.drumIrons,
  toTool: (sim) => walkTo(sim, DRUM.x + DRUM.rack),
  toCord(sim) {
    play(sim, onto, (s) => px(s) > DRUM.x - 0.45 && s.grounded, 12)
    walkTo(sim, DRUM.x - 0.1, 3)
    play(sim, () => ({}), () => false, 0.3)
  },
  // Along the bough to the cliff; whoever comes back later pulls the cord once more.
  onwards: (sim) => ({ ...onto(sim), use: sim.drum.state === 'ready' && sim.grounded && px(sim) > DRUM.x - DRUM.half + 0.1 }),
}
