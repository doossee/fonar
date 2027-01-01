import { hands as meet } from './meet.hands.js'
import { hands as cart } from './cart.hands.js'
import { hands as drop } from './drop.hands.js'
import { hands as weight } from './weight.hands.js'
import { hands as haul } from './haul.hands.js'
import { hands as winch } from './winch.hands.js'
import { hands as push } from './push.hands.js'
import { hands as throwing } from './throw.hands.js'
import { hands as sling } from './sling.hands.js'
import { hands as slope } from './slope.hands.js'
import { hands as clock } from './clock.hands.js'
import { hands as wheel } from './wheel.hands.js'
import { hands as beam } from './beam.hands.js'
import { hands as star } from './star.hands.js'
import { hands as couple } from './couple.hands.js'
import { hands as drum } from './drum.hands.js'

// How the players of the tests work the machine of a place with a calculation:
//   toTool(sim), toCord(sim): walk to where E takes hold of the tool, and to where E pulls the cord
//   way:                      -1 where the right arrow makes the number smaller
//   irons(sim):               the row of irons, for a dial with the tool 'irons'
//   known(sim):               whether all that has to be measured has been measured; left out where everything can be read at once
//   measure(sim):             starts the experiment that a night cannot be calculated without; left out where the place runs it itself
//   toSecond(sim):            walk to the crank of the second dial, for a task that has one. Its right arrow makes the number larger
//   onwards(sim):             the input that leads out of the place once the way is open; walks and hops on if left out
export const HANDS = { meet, cart, drop, weight, haul, winch, push, throw: throwing, sling, slope, clock, wheel, beam, star, couple, drum }
