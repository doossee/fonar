import { TASKS } from './tasks/index.js'
import { BUFFER } from './tasks/cart.js'
import { AT } from './way.js'

// A gondola on an overhead rail: from the post on it speeds up evenly until it passes the brake shoe, then it slows down evenly.
// The hook hangs at a fixed place of the rail, and the post moves with the night: `s` counts the metres from the post.
export const CART = {
  x: AT.cart + 4.9, half: 0.9, top: 0.9, h: 0.12, railY: 4.3,
  hook: 18, wall: 18 + BUFFER, back: 2.5,
  // Where the cord hangs on the gondola, and the rope of the experiment from the post.
  cord: 0.42, rope: -2.2,
  // How high the letters on the shoe are, in metres.
  paint: 0.19,
  // How far from its middle the rider goes while the experiment runs.
  room: 0.25,
  // The experiment lasts so many seconds, then a tether slows the gondola down by so many m/s².
  trial: 2, tether: 12,
  // The spring of the buffer gives way by so many metres.
  soft: 0.3,
  // The board that falls from the ledge onto the hooked gondola: its length and its thickness.
  gangway: { long: 1.02, h: 0.045 },
  // Where the rails are joined: the wheels knock there.
  joints: [2.5, 8.5, 14.5],
}
const postOf = ({ D }) => CART.hook - D

// `marks` are the places after every `every` seconds of the last ride, `hit` is the speed at the buffer.
export function createCart({ q, set, outcome }) {
  const cart = { q, post: postOf(q), s: 0, v: 0, state: 'ready', shoe: set, set: null, time: 0, braked: false, hit: 0, hooked: false, marks: [], every: 1 }
  return outcome ? Object.assign(cart, { s: outcome.at, state: 'stopped', set, braked: true, hooked: true }) : cart
}
// A place of the rail, counted from the post, in the world.
export const railAt = (cart, s) => CART.x + cart.post + s
export const cartSeat = (cart) => ({ x: railAt(cart, cart.s), y: CART.top - CART.h / 2 })

const begin = (cart, state, every) => Object.assign(cart, { state, every, time: 0, marks: [0], braked: false, hit: 0 })
export function tryCart(cart) {
  if (cart.state !== 'ready') return false
  begin(cart, 'trial', 0.5)
  return true
}
export function pullCart(cart, set) {
  if (cart.state !== 'ready') return false
  begin(cart, 'run', 1)
  cart.set = set
  return true
}

// The ride with the shoe at `set`, `t` seconds after the cord: exact at every moment, whatever the steps of the world.
function rideAt(q, set, t) {
  const { D, a, b } = q, { at, law, buffer } = TASKS.cart.outcome(q, set), up = Math.sqrt((2 * set) / a), end = up + (a * up) / b
  if (t < up) return { s: (a * t * t) / 2, v: a * t, braked: false, hit: 0, ended: false }
  const spring = D + BUFFER - CART.soft, left = Math.sqrt((2 * Math.max(0, law - spring)) / b), after = t - (end - left)
  if (buffer && after > 0) {
    const hit = b * left, k = Math.max(0, 1 - (after * hit) / (2 * CART.soft))
    return { s: at - CART.soft * k * k, v: hit * k, braked: true, hit, ended: k === 0 }
  }
  const rest = Math.max(0, end - t)
  return { s: law - (b * rest * rest) / 2, v: b * rest, braked: true, hit: 0, ended: rest === 0 }
}
function tryAt({ a }, t) {
  if (t < CART.trial) return { s: (a * t * t) / 2, v: a * t, ended: false }
  const fast = a * CART.trial, rest = Math.max(0, fast / CART.tether - (t - CART.trial))
  return { s: (fast * CART.trial) / 2 + (fast ** 2 / CART.tether - CART.tether * rest * rest) / 2, v: CART.tether * rest, ended: rest === 0 }
}
// Returns 'stop' at the moment the ride is over.
export function stepCart(cart, dt) {
  if (cart.state === 'home') {
    Object.assign(cart, { v: -CART.back, s: Math.max(0, cart.s - CART.back * dt) })
    if (cart.s === 0) Object.assign(cart, { v: 0, state: 'ready' })
    return null
  }
  if (cart.state !== 'run' && cart.state !== 'trial') return null
  const trial = cart.state === 'trial', place = (t) => (trial ? tryAt(cart.q, t) : rideAt(cart.q, cart.set, t))
  cart.time += dt
  for (let t = cart.marks.length * cart.every; t <= cart.time + 1e-9 && !(trial && t > CART.trial); t = cart.marks.length * cart.every) {
    if (place(t).ended) break
    cart.marks.push(place(t).s)
  }
  const { ended, ...now } = place(cart.time)
  Object.assign(cart, now)
  if (!ended) return null
  cart.state = trial ? 'home' : 'stopped'
  return trial ? null : 'stop'
}
