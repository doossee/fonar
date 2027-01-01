import { turnDial } from './attempt.js'
import { createHold, stepHold } from './hold.js'
import { TASKS } from './tasks/index.js'
import { DT } from './units.js'
import { PLAYER } from './world.js'

// The hands on a shoe or a crank. The arrows move what is held and no longer the hero.

// `way` is -1 where the right arrow makes the number smaller, `part` 'second' for the second dial of a task. With `stands(sim)`, the
// place of a shoe, the hero goes along with it on the side from which they have taken it, and `runs(sim)` is its speed.
// Without it, at a crank, they stand still. The hero stays so `far` from the shoe, and the hands so `high` over their middle.
export function takeHold(sim, id, { part = 'set', way = 1, high = -0.2, far = 0.5, stands = null, runs = () => 0 } = {}) {
  const { tool } = part === 'set' ? TASKS[id].dial : { tool: 'crank', ...TASKS[id].second }
  const side = stands ? Math.sign(sim.player.translation().x - stands(sim)) || -1 : -1
  sim.hold = Object.assign(createHold(id, tool, sim.input.dir), { part, way, high, far, stands, runs, side })
}
export function releaseHold(sim) {
  sim.hold = null
  sim.events.push('release')
  return true
}
// Returns the input that is left for the feet.
export function workDial(sim, input) {
  const { hold } = sim
  if (input.jump) return releaseHold(sim) && { dir: 0 }
  const notches = stepHold(hold, input, DT)
  if (notches && turnDial(sim, hold.id, hold.way * notches, hold.part)) sim.events.push('notch')
  if (!hold.stands) return { dir: 0 }
  const away = hold.stands(sim) + hold.side * hold.far - sim.player.translation().x
  if (Math.abs(away) > 1.2) return releaseHold(sim) && { dir: 0 }
  sim.face = -hold.side
  return { dir: Math.max(-1, Math.min(1, (away * 8 + hold.runs(sim)) / PLAYER.speed)), keepsFace: true }
}
