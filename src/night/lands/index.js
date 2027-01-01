import { WAY } from '../way.js'
import { land as belts } from './belts.js'
import { land as meet } from './meet.js'
import { land as cart } from './cart.js'
import { land as drop } from './drop.js'
import { land as forest } from './forest.js'
import { land as crate } from './crate.js'
import { land as weight } from './weight.js'
import { land as haul } from './haul.js'
import { land as winch } from './winch.js'
import { land as push } from './push.js'
import { land as throwing } from './throw.js'
import { land as sling } from './sling.js'
import { land as slope } from './slope.js'
import { land as swing } from './swing.js'
import { land as clock } from './clock.js'
import { land as wheel } from './wheel.js'
import { land as beam } from './beam.js'
import { land as star } from './star.js'
import { land as couple } from './couple.js'
import { land as drum } from './drum.js'
import { land as lever } from './lever.js'
import { land as end } from './end.js'

const ALL = {
  belts, meet, cart, drop, forest, crate, weight, haul, winch, push, throw: throwing, sling, slope, swing, clock, wheel, beam, star, couple, drum, lever, end,
}
// What stands still in every place, in the order of the way. A land has its `ground` and can have
//   start:  where its fire is, for a place with a machine; the hero begins there again
//   belts:  { id, x0, x1, speed, top } in m/s, to the right
//   things: what lies there and can be moved, as in world.js
//   water:  [{ x, y }]: the water stands at y in the pit that begins at x, where it is not the usual black one far down
// and for the drawing, as lists of [from, to]
//   bare:   nothing grows there, because a machine works there
//   low:    the grass stays short along the way of something
//   clear:  there is not even a stone
// A piece of the ground is { x0, x1, top }. `turf` names the ends, 'left' or 'right', where sods hang over a pit that no machine needs.
// The wall at the beginning of a `tight` piece is flat, because something runs or is fastened along it. `deep` is for rails: the
// drawn ground lies so much lower than the one that carries.
export const LANDS = WAY.map((id) => ({ id, belts: [], things: [], water: [], bare: [], low: [], clear: [], ...ALL[id] }))
