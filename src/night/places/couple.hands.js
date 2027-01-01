import { play, px } from '../bot.js'
import { FEET } from '../carry.js'
import { COUPLE, SIDING, TOP } from '../couple.js'
import { ownSeat, ridesOwn } from './couple.js'

const { x: X, y: Y, half: HALF } = COUPLE, WAGON = TOP - HALF
const stop = (sim) => play(sim, () => ({}), () => false, 0.4)
// Walks to `x` and hops up wherever something stands in the way.
function hopTo(sim, x) {
  let last = null, stuck = 0
  play(sim, (s) => {
    const at = px(s)
    stuck = last !== null && Math.abs(at - last) < 0.004 ? stuck + 1 : 0
    last = at
    return { dir: Math.sign(x - at), jump: s.grounded && stuck > 5 }
  }, (s) => Math.abs(px(s) - x) < 0.08 && s.grounded, 40)
  stop(sim)
}
export const besideWagon = X + WAGON - 0.4
export const hands = {
  known: ({ couple }) => couple.known,
  measure(sim) {
    hopTo(sim, besideWagon)
    play(sim, () => ({ use: true }), () => true)
  },
  toTool: (sim) => hopTo(sim, X + COUPLE.grip),
  // Up the hill and onto the wagon with a hop, as soon as the tether has brought it home.
  toCord(sim) {
    hopTo(sim, X + TOP + HALF + 0.5)
    play(sim, () => ({}), (s) => s.couple.state === 'ready', 15)
    const x = ownSeat(sim.couple).x
    play(sim, (s) => ({ dir: Math.sign(x - px(s)), jump: s.grounded && !ridesOwn(s) }), (s) => Math.abs(px(s) - x) < 0.12 && ridesOwn(s), 12)
    stop(sim)
  },
  // Up onto whatever stands in the way: the hill, both wagons.
  onwards(sim) {
    const x = px(sim) - X, rear = sim.couple.c - HALF, high = sim.player.translation().y - FEET - Y
    return { dir: 1, jump: sim.grounded && ((x > rear - 0.6 && x < rear) || (x > COUPLE.plank - 0.6 && x < COUPLE.plank && high < 0.1)) }
  },
}
export const toSiding = (sim) => hopTo(sim, SIDING.x + SIDING.post)
