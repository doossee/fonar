import { TASKS } from './tasks/index.js'
import { RISE, SOFT, timeFor } from './tasks/slope.js'
import { AT, UPPER } from './way.js'

// A cart on a slope draws a cabin up by a rope. The lower end of the slope is moved along the floor, `foot` metres from the post;
// its upper end hangs `H` metres high on the post. A small plank with a little cart stands before it for trying.
export const SLOPE = {
  topX: AT.slope + 16.4, floor: UPPER, liftX: AT.slope + 17.55, half: 0.88, h: 0.12, rise: RISE,
  // How far down the slope the cart waits, and where the hands hold the shoe, from the end of the slope.
  cartAt: 0.36, grip: -0.63,
  // Where the cord hangs in the cabin.
  cord: -0.5,
  // A rope that cannot lift the cabin is taut for so many seconds before all is still.
  strain: 2.4,
  // The windlass brings the cabin of a solved night down again: it waits so long at the top and winds so fast and so evenly.
  wait: 2.5, back: 1.5, wind: 1.5, room: 0.5,
}
export const PLANK = { x: AT.slope + 5.7, winch: AT.slope + 7.25, long: 2, cart: 4, low: 0.5, high: 1, speed: 0.42 }

// `s` is how high the cabin has gone, `hit` the speed with which it came to the top. `rider` is how far from its middle the hero stands.
export const createLift = ({ q, set }) => ({
  q, foot: set, set: null, state: 'ready', time: 0, s: 0, v: 0, hit: null, rider: null, plank: { h: PLANK.low, goal: PLANK.low },
})
export const slopeLength = ({ q, foot }) => Math.hypot(q.H, foot)
// After a blow the cabin shivers on the catch that holds it.
const shiver = ({ state, hit, time }) => (state === 'stopped' ? Math.min(0.14, hit * 0.035) * Math.exp(-4 * time) * Math.sin(19 * time) : 0)
export const liftSeat = (lift) => ({ x: SLOPE.liftX, y: SLOPE.floor + lift.s + shiver(lift) - SLOPE.h / 2 })

export function releaseLift(lift, set) {
  if (lift.state !== 'ready') return false
  Object.assign(lift, { set, state: TASKS.slope.outcome(lift.q, set).hit === null ? 'strains' : 'run', time: 0 })
  return true
}
// The cabin `t` seconds after the cord: exact at every moment, whatever the steps of the world.
function climb({ q, set }, t) {
  const { acceleration, hit } = TASKS.slope.outcome(q, set), up = t >= timeFor(acceleration)
  return up ? { s: RISE, v: 0, hit, state: 'stopped', time: t - timeFor(acceleration) } : { s: (acceleration * t * t) / 2, v: acceleration * t }
}
// `needed` tells that the cabin has to wait at the top, `free` how far it can come down over the head of somebody who stands under it;
// below zero it is too low. Returns 'stop' when the cabin has come softly to the top, 'crash' when it has struck the stop, 'stuck'
// when it turns out that the cart cannot lift it.
export function stepLift(lift, { needed, free }, dt) {
  lift.time += dt
  if (lift.state === 'run') {
    Object.assign(lift, climb(lift, lift.time))
    return lift.state === 'run' ? null : lift.hit > SOFT ? 'crash' : 'stop'
  }
  if (lift.state === 'strains' && lift.time >= SLOPE.strain) {
    lift.state = 'stuck'
    return 'stuck'
  }
  if (lift.state === 'stopped') {
    if (needed) lift.time = Math.min(lift.time, SLOPE.wait)
    else if (lift.time > SLOPE.wait) lift.state = 'back'
  } else if (lift.state === 'back') {
    // With somebody under the cabin the windlass stops and lets the cart draw it up a little.
    const down = Math.min(SLOPE.back, SLOPE.wind * dt - lift.v, 0.15 + Math.sqrt(2 * SLOPE.wind * lift.s), free / dt)
    lift.v = free < 0 ? Math.min(SLOPE.room, lift.v + 6 * dt) : -down
    lift.s = Math.max(0, Math.min(RISE, lift.s + lift.v * dt))
    if (!lift.s) Object.assign(lift, { v: 0, state: 'ready' })
  }
  return null
}

// The experiment: the end of the plank goes up to the high peg or down to the low one.
export function tipPlank({ plank }) {
  if (plank.h !== plank.goal) return false
  plank.goal = plank.goal === PLANK.low ? PLANK.high : PLANK.low
  return true
}
export function stepPlank({ plank }, dt) {
  const step = PLANK.speed * dt, left = plank.goal - plank.h
  if (!left) return null
  plank.h = Math.abs(left) <= step ? plank.goal : plank.h + Math.sign(left) * step
  return plank.h === plank.goal ? 'pegged' : null
}
