import { look as belts } from './belts.js'
import { look as meet } from './meet.js'
import { look as cart } from './cart.js'
import { look as drop } from './drop.js'
import { look as forest } from './forest.js'
import { look as crate } from './crate.js'
import { look as weight } from './weight.js'
import { look as haul } from './haul.js'
import { look as winch } from './winch.js'
import { look as push } from './push.js'
import { look as throwing } from './throw.js'
import { look as sling } from './sling.js'
import { look as slope } from './slope.js'
import { look as swing } from './swing.js'
import { look as clock } from './clock.js'
import { look as wheel } from './wheel.js'
import { look as beam } from './beam.js'
import { look as star } from './star.js'
import { look as couple } from './couple.js'
import { look as drum } from './drum.js'
import { look as lever } from './lever.js'
import { look as end } from './end.js'
import { WAY } from '../../way.js'

const ALL = {
  belts, meet, cart, drop, forest, crate, weight, haul, winch, push, throw: throwing, sling, slope, swing, clock, wheel, beam, star, couple, drum, lever, end,
}
// How every place is drawn, in the order of the way. `stage` is one moment of the world: { sim, poses, near, time, late, walker }. All parts can
// be left out:
//   back(pen, stage):    the machine, behind plants, things and the hero
//   over(pen, stage):    before the plants, but behind the things
//   plates(pen, stage):  what has to be read over the things
//   front(pen, stage):   before the hero, behind the land
//   casters(stage):      outlines that stop the light of the lantern
//   lens(o):             the notes in chalk while the hero is in this place, `o` is { sim, poses, p, view } with the pieces of slate.js
//   outcome(o):          how the machine has ended, seen without the lens too
//   grips:               { event: (sim) => ({ x, y }) }, where the hand goes at an event; 'notch' and 'pulled' too
//   leads(sim):          { x, y }, where a hand stays while the hero leads something along by a rope. Left out, both hands push a shoe on the ground
//   answers:             { event: (sim, { x, y }, fx) }, dust, sparks and splinters at an event
//   loud:                [events] that frighten the birds
export const LOOKS = WAY.map((id) => ({ id, grips: {}, answers: {}, loud: [], ...ALL[id] }))
export const lookOf = (id) => LOOKS.find((look) => look.id === id)
