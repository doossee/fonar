import { judge, pullCord } from '../attempt.js'
import { FEET, letDown, rides, thingOf } from '../carry.js'
import { CART, cartSeat, createCart, pullCart, railAt, stepCart, tryCart } from '../cart.js'
import { takeHold } from '../dial.js'
import { DROP } from '../drop.js'
import { CHECKPOINTS } from '../world.js'
import { DT, towards } from '../units.js'

export const ridesCart = (sim) => rides(sim, sim.cartBody)
const OWN = CHECKPOINTS.findIndex(({ id }) => id === 'cart')
// So fast, in m/s, the shoe follows the notches.
const SHOE_SPEED = 2.4
function run(sim) {
  const { cart, tasks } = sim, { body, y } = thingOf(sim, 'shoe')
  cart.shoe = towards(cart.shoe, tasks.cart.set, SHOE_SPEED * DT)
  body.setNextKinematicTranslation({ x: railAt(cart, cart.shoe), y })
  const event = stepCart(cart, DT), seat = cartSeat(cart)
  sim.cartBody.setNextKinematicTranslation(seat)
  if (sim.rider !== null) sim.carried = { p: { x: seat.x + sim.rider, y: CART.top + FEET }, v: { x: cart.v, y: 0 }, frame: null }
  if (!event) return
  sim.events.push(event)
  // After a miss the hero holds on until it is dark.
  if (judge(sim, 'cart') === 'missed') return
  cart.hooked = true
  sim.gangway.setEnabled(true)
  sim.rider = null
  letDown(sim)
}

export const place = {
  bodies: ['cartBody'],
  camera: {
    // From the post to the hook. A view that is too narrow for that goes along with the hero.
    whole: { x: CART.x + 8.85, from: CART.x - 5, to: CART.x + CART.wall + 1.2, fits: 18 },
    far: [-Infinity, Infinity], level: [CART.x - 5, CART.x + CART.wall + 0.5, (y) => Math.min(y, 0.6)], across: [22, 0.5, 0.72],
  },
  create({ slab, moving, tasks }) {
    const cart = createCart(tasks.cart), deck = cartSeat(cart)
    // Level with the gondola: a step, however low, would swallow a jump. The feet are drawn on the board by `footing`.
    const { long, h } = CART.gangway, gangway = slab(DROP.ledge - long / 2, CART.top - h / 2, long, h)
    gangway.setEnabled(cart.hooked)
    // `rider` is how far from the middle of the gondola the hero holds on in it.
    return { cart, cartBody: moving(deck.x, deck.y, CART.half * 2, CART.h), gangway, rider: null }
  },
  ready(sim) {
    const { body, y } = thingOf(sim, 'shoe')
    body.setTranslation({ x: railAt(sim.cart, sim.cart.shoe), y }, true)
  },
  // The cord and what it depends on are locked once it has been pulled.
  handles(sim, reaches) {
    const { cart, tasks } = sim
    if (ridesCart(sim)) return cart.state === 'ready' && tasks.cart.state === 'set' && reaches(cartSeat(cart).x + CART.cord) ? 'cord' : null
    if (sim.player.translation().x > DROP.ledge) return null
    if (cart.state === 'ready' && reaches(railAt(cart, CART.rope))) return 'rope'
    return tasks.cart.state === 'set' && reaches(railAt(cart, cart.shoe)) ? 'shoe' : null
  },
  work: {
    rope: ({ cart }) => { tryCart(cart) },
    shoe: (sim) => takeHold(sim, 'cart', {
      stands: ({ cart }) => railAt(cart, cart.shoe), runs: ({ cart, tasks }) => Math.sign(tasks.cart.set - cart.shoe) * SHOE_SPEED,
    }),
    cord(sim) {
      sim.rider = sim.player.translation().x - cartSeat(sim.cart).x
      pullCart(sim.cart, sim.tasks.cart.set)
      pullCord(sim, 'cart')
    },
  },
  run,
  // Whoever has begun behind this place and falls off the ledge cannot get up again without the gondola.
  shut: ({ checkpoint, tasks: { cart } }, { x }) => x < DROP.ledge && cart.state === 'set' && checkpoint > OWN,
}
