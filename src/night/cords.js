import { BEAM } from './beam.js'
import { CART, cartSeat } from './cart.js'
import { CLOCK } from './clock.js'
import { COUPLE } from './couple.js'
import { DROP } from './drop.js'
import { DRUM } from './drum.js'
import { HAUL, seatOf } from './haul.js'
import { MEET } from './meet.js'
import { SLING } from './sling.js'
import { SLOPE } from './slope.js'
import { THROW } from './throw.js'
import { WEIGHT } from './weight.js'
import { WHEEL } from './wheel.js'
import { WINCH } from './winch.js'

// Where the red tassel of a place hangs, in the metres of the world: whoever pulls it from further away than an arm is long steps up
// to it first. On the star the hero sits beside it, so that place is left out. The drawings in look/ hang it at the same places.
const ARM = 0.14
export const CORDS = {
  meet: () => MEET.x + MEET.cord - 0.26,
  cart: ({ cart }) => cartSeat(cart).x + CART.cord,
  drop: () => DROP.x + DROP.cord + ARM,
  weight: () => WEIGHT.x + WEIGHT.cord - 0.15,
  haul: ({ haul }) => seatOf(haul).x + HAUL.cord,
  winch: () => WINCH.x + WINCH.cord + 0.13,
  push: ({ ownBody }) => ownBody.translation().x - 0.46,
  throw: () => THROW.edge + THROW.cord + ARM,
  sling: () => SLING.x + SLING.cord + ARM,
  slope: () => SLOPE.liftX + SLOPE.cord,
  clock: () => CLOCK.cord + 0.16,
  wheel: () => WHEEL.x + 0.62,
  beam: () => BEAM.x + BEAM.cord,
  couple: () => COUPLE.x + COUPLE.cord,
  drum: () => DRUM.x + DRUM.cord,
}
// From so near the hand takes hold of it, and so far before it the hero stops.
export const AT_HAND = 0.34, BEFORE = 0.24
