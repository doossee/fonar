import { G } from './units.js'

// A cart on a slope pulls a lift up by a rope. The slope slides out: its foot is pushed along the floor by hand.
export const SLOPE = {
  topX: 97.8, floor: 1.9, height: 3, near: 2.2, far: 6.3, start: 2.4,
  cart: 80, cabin: 5, liftX: 98.95, half: 0.88, h: 0.12, rise: 3, softHit: 2.4, wait: 2.5, back: 1.5, wind: 1.5, room: 0.5, cartAt: 0.5,
  // Where the cord of the bolt hangs in the cabin.
  cord: -0.5,
}
export const createLift = () => ({ s: 0, v: 0, state: 'ready', foot: SLOPE.start, load: 0, idle: 0, weak: 0, hit: null })
export const slopeLength = ({ foot }) => Math.hypot(SLOPE.height, foot)
// The part of the cart's weight that pulls along the slope, in newtons.
export const pullAlong = (lift) => (SLOPE.cart * G * SLOPE.height) / slopeLength(lift)
export const liftSeat = ({ s }) => ({ x: SLOPE.liftX, y: SLOPE.floor + s - SLOPE.h / 2 })

export function releaseLift(lift, rider) {
  if (lift.state !== 'ready') return false
  if (pullAlong(lift) <= (SLOPE.cabin + rider) * G) lift.weak = 2.5
  else lift.state = 'run'
  return true
}
// `rider` is the mass of who is in the cabin, `needed` tells that the lift has to wait at the top, `free` how far the cabin
// can come down over the head of somebody who stands under it; below zero it is too low. Returns 'stop' when the lift
// meets the beam at the top, 'crash' when it breaks the beam.
export function stepLift(lift, { rider, needed, free }, dt) {
  lift.weak = Math.max(0, lift.weak - dt)
  if (lift.state === 'run') {
    lift.load = SLOPE.cabin + rider
    lift.v += ((pullAlong(lift) - lift.load * G) / (SLOPE.cart + lift.load)) * dt
    lift.s += lift.v * dt
    // The slope can be drawn out while the lift is on its way: then the load wins and comes down again.
    if (lift.s < 0) Object.assign(lift, { s: 0, v: 0, state: 'ready' })
    if (lift.s < SLOPE.rise) return null
    Object.assign(lift, { s: SLOPE.rise, hit: lift.v, v: 0, state: 'stopped', idle: 0 })
    return lift.hit > SLOPE.softHit ? 'crash' : 'stop'
  }
  if (lift.state === 'stopped') {
    lift.idle = needed ? 0 : lift.idle + dt
    if (lift.idle > SLOPE.wait) lift.state = 'back'
  } else if (lift.state === 'back') {
    // The cabin alone is too light: a windlass winds the cart up the slope again. With somebody under the cabin it stops
    // and lets the cart draw the cabin up a little.
    const down = Math.min(SLOPE.back, SLOPE.wind * dt - lift.v, 0.15 + Math.sqrt(2 * SLOPE.wind * lift.s), free / dt)
    lift.v = free < 0 ? Math.min(SLOPE.room, lift.v + 6 * dt) : -down
    lift.s = Math.max(0, Math.min(SLOPE.rise, lift.s + lift.v * dt))
    if (!lift.s) Object.assign(lift, { v: 0, state: 'ready' })
  }
  return null
}
