import { DRUM } from '../drum.js'
import { BRIDGE, BUTTON, PLATE } from '../world.js'
import { TREAD_DOWN } from './gates.js'
import { deckHeight } from './ropebridge.js'

const share = (v) => Math.max(0, Math.min(1, v))
// 1 on a thing that is `w` wide, 0 beside it, and a short slope at both edges.
const upon = ({ x, w }, at) => share((w / 2 + 0.1 - Math.abs(at - x)) / 0.12)

// The planks of the bridge, the button, the heavy plate and the hide of the drum give way under a load, but in the physics
// they stay still. So whatever stands on them is drawn a little lower or higher: `foot` is its lowest point, `load` is where
// the hero stands.
export function footing(sim, x, foot, load) {
  const over = (level) => share(1 - (foot - level) / 0.3)
  const deck = sim.bridge && x > BRIDGE.x0 && x < BRIDGE.x1 ? deckHeight(sim.bridgeSag, load, x) * over(BRIDGE.top) : 0
  const hide = sim.drum.dent * over(DRUM.low + sim.drum.y) * upon({ x: DRUM.x, w: DRUM.half * 2 }, x)
  return deck + TREAD_DOWN * over(0) * upon(BUTTON, x) - sim.plateSag * over(PLATE.top) * upon(PLATE, x) - (sim.carried ? 0 : hide)
}
