import { play, px } from '../bot.js'
import { CART, cartSeat, railAt } from '../cart.js'

// Walks to x and hops onto and off the gondola when it stands in the way.
function walkOver(sim, x) {
  const near = (s) => Math.abs(px(s) - cartSeat(s.cart).x) < CART.half + 0.45
  return play(sim, (s) => ({ dir: Math.sign(x - px(s)), jump: s.grounded && near(s) }), (s) => Math.abs(px(s) - x) < 0.08 && s.grounded, 20)
}
export const hands = {
  // Along the ground under the parked gondola's edge: a hop over its floor and on to the shoe.
  toTool: (sim) => walkOver(sim, railAt(sim.cart, sim.cart.shoe) - 0.6),
  toCord(sim) {
    const seat = cartSeat(sim.cart).x
    walkOver(sim, seat + CART.half + 0.7)
    play(sim, (s) => ({ dir: Math.sign(seat + 0.1 - px(s)), jump: s.grounded && px(s) > seat + CART.half }), (s) => Math.abs(px(s) - seat - 0.1) < 0.15 && s.grounded, 6)
    play(sim, () => ({}), () => false, 0.4)
  },
  // Up onto the gondola, and off it only at its far edge.
  onwards(sim) {
    const dx = px(sim) - cartSeat(sim.cart).x
    return { dir: 1, jump: sim.grounded && (dx > 0.6 || (dx > -1.5 && dx < -CART.half)) }
  },
}
