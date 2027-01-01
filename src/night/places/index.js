import { place as belts } from './belts.js'
import { place as meet } from './meet.js'
import { place as cart } from './cart.js'
import { place as drop } from './drop.js'
import { place as forest } from './forest.js'
import { place as crate } from './crate.js'
import { place as weight } from './weight.js'
import { place as haul } from './haul.js'
import { place as winch } from './winch.js'
import { place as push } from './push.js'
import { place as throwing } from './throw.js'
import { place as sling } from './sling.js'
import { place as slope } from './slope.js'
import { place as swing } from './swing.js'
import { place as clock } from './clock.js'
import { place as wheel } from './wheel.js'
import { place as beam } from './beam.js'
import { place as star } from './star.js'
import { place as couple } from './couple.js'
import { place as drum } from './drum.js'
import { place as lever } from './lever.js'
import { place as end } from './end.js'
import { WAY } from '../way.js'

const ALL = {
  belts, meet, cart, drop, forest, crate, weight, haul, winch, push, throw: throwing, sling, slope, swing, clock, wheel, beam, star, couple, drum, lever, end,
}
// What lives in every place, in the order of the way. All parts can be left out:
//   gates:   { name: gate }, a gate is { x, w, h, bottom, wire }. `wire` is the height over the ground
//            at which the wire of its counterweight comes along, usually 0.1. The world has its height as sim[name], 0 to 1, and `run` moves it with moveGate
//   create({ world, fixed, slab, moving, tasks }): the state of the machine, all its keys go into `sim`. `slab(x, y, w, h)` stands still,
//            `moving` is a body that `run` leads; `tasks[id]` is the attempt with the numbers of the night
//   ready(sim): called once when things and hero are there as well
//   bodies:  keys of the bodies in `sim` that are drawn between two steps
//   handles(sim, reaches, x): the name of what E would do here now, or null. It is asked only while the hero stands free
//   work:    { name(sim) }: does it. The name goes out as an event for sounds and pictures, unless 'later' is returned
//   letGo(sim): E while a machine carries the hero. Returns whether they have let go
//   steer(sim, input): the input that is left for the feet
//   run(sim): one step of the machine
//   risers(sim): [[body, { v }]], floors that go up and down with a speed of their own
//   bottom(x): the depth at which the hero is lost in a pit deeper than usual; `shut(sim, p)`: whether there is no way out at p
//   keep(sim, was, places): takes over from the world before a new try what the player had set; `places` tells by id where the things
//            were. Settings of a task are kept anyway
//   camera:  see camera.js
export const PLACES = WAY.map((id) => ({ id, gates: {}, bodies: [], work: {}, camera: {}, ...ALL[id] }))
export const GATES = PLACES.flatMap(({ gates }) => Object.entries(gates).map(([name, gate]) => ({ name, gate, ...gate })))
