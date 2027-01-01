import { settingOf } from '../pages/parts.js'
import { lookOf } from './places/index.js'
import { TASKS } from '../tasks/index.js'

// A setting with the unit of its dial, in the letters of the player: `part` is 'set' or 'second'.
function sayDial(id, attempt, part = 'set') {
  const { dial, second } = TASKS[id]
  return settingOf({ dial: part === 'set' ? dial : second }, attempt[part])
}
// What stands large over the hero whose hands are on a shoe or a crank, or who stands at the irons, whether the lens is on or not.
export function drawHeld(chalk, sim, p, scale) {
  const id = sim.hold?.id ?? sim.beside
  if (!id) return
  // Where the place has better room for it than over the head, the number stands there. At the irons the board with
  // their numbers is over the head, and the sum stands over that.
  const size = Math.max(0.42, 22 / scale), value = sayDial(id, sim.tasks[id], sim.hold?.part)
  const { x, y } = (sim.hold && lookOf(id).heldAt?.(sim)) ?? { x: p.x, y: p.y + (sim.hold ? 1.35 : 1.25 + size * 0.55) }
  chalk.text(x, y, value, { size })
  if (!sim.hold) return
  const half = chalk.width(value, size) / 2 + 0.2
  for (const way of [-1, 1]) chalk.arrow(x + way * half, y, way * 0.3, 0)
}
