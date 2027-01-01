import { play, px, walkTo } from '../bot.js'
import { HAUL, seatOf } from '../haul.js'
import { GATE_HAUL } from '../world.js'

export const hands = {
  irons: (sim) => sim.haulIrons,
  toTool: (sim) => walkTo(sim, HAUL.x + HAUL.rack),
  // Up onto the wagon with a hop.
  toCord(sim) {
    const x = seatOf(sim.haul).x + HAUL.cord, edge = seatOf(sim.haul).x - HAUL.half
    play(sim, (s) => ({ dir: Math.sign(x - px(s)), jump: s.grounded && px(s) < edge && px(s) > edge - 0.8 }), (s) => Math.abs(px(s) - x) < 0.1 && s.grounded, 12)
    play(sim, () => ({}), () => false, 0.4)
  },
  // Over the wagon, wherever it stands, and on through the gate.
  onwards(sim) {
    const dx = px(sim) - seatOf(sim.haul).x, waits = sim.gateHaul < 0.6 && px(sim) > GATE_HAUL.x - 1.2
    return { dir: waits ? 0 : 1, jump: sim.grounded && dx > -HAUL.half - 0.9 && dx < -HAUL.half }
  },
}
