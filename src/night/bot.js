import { DT } from './units.js'
import { CHECKPOINTS } from './world.js'
import { startSim, stepSim } from './sim.js'

// What the tests play with: a hero who is led by a function.
export const AREA = Object.fromEntries(CHECKPOINTS.map((c, i) => [c.id, i]))
export const startAt = (id) => startSim(AREA[id])
export const thing = (sim, id) => sim.things.find((t) => t.id === id)
export const px = (sim) => sim.player.translation().x
export const tx = (sim, id) => thing(sim, id).body.translation().x

// Runs `brain(sim)`, which returns the input for a step, until `done(sim)` or the time is out.
export function play(sim, brain, done, seconds = 30) {
  for (let i = 0; i < seconds / DT; i++) {
    stepSim(sim, { dir: 0, ...brain(sim) })
    if (done(sim)) return true
  }
  return false
}
export const walkTo = (sim, x, seconds) =>
  play(sim, (s) => ({ dir: Math.sign(x - px(s)) }), (s) => Math.abs(px(s) - x) < 0.08, seconds)
export const jumpFrom = (edge) => (s) => ({ dir: 1, jump: s.grounded && px(s) > edge })
