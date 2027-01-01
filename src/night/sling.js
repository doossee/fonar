import { TASKS } from './tasks/index.js'
import { REACH } from './tasks/sling.js'
import { G, towards } from './units.js'
import { AT, UPPER } from './way.js'

// A spring throws a bundle up a sloping gutter into a net. All places are metres from the upper end of the gutter, to the right and
// upwards; they mean the middle of the bundle, which slides along the axis of the gutter.
export const SLING = {
  x: AT.sling + 12.6, high: 2.4, top: UPPER + 2.4,
  // The bundle and the opening of the net: it takes a bundle whose middle comes down `REACH` from its own.
  r: 0.1, half: REACH + 0.1, deep: 0.5, sinks: 0.55,
  // The footbridge stands upright at its hinge before a gap.
  hinge: 13.1, long: 2.7, gap: 2.5, thick: 0.16,
  tries: -9.5, rope: -11.4, crank: -6.2, cord: -5.1,
}
export const GROUND = -SLING.high
// Two pebbles leave their mouths at one height and at one moment: one goes aside and up, the other straight up.
export const PAIR = { aside: 4, up: 3, each: 0.1, high: 0.63 }
export const AIRBORNE = (2 * PAIR.up) / G
const SHOT = 0.14, LIES = 1.6, HOME = 1.4

// So far the crank has drawn the bundle down behind the lower end of the gutter.
export const drawnBack = (set) => 0.1 + (0.3 * (set - 6)) / 9
// The spring lets go at the lower end, and the slope takes a part of the speed: `set` is what is left at the upper end.
export function slideOf({ l, b }, set) {
  const first = Math.sqrt(set ** 2 + 2 * G * b), back = drawnBack(set), pushed = (2 * back) / first, slows = (G * b) / l
  return { first, back, pushed, slows, time: pushed + (first - set) / slows }
}
// How far the bundle is along the gutter after `t` seconds, from the lower end.
function slidAt(q, set, t) {
  const { first, back, pushed, slows } = slideOf(q, set), on = t - pushed
  return on < 0 ? back * ((t / pushed) ** 2 - 1) : first * on - (slows * on * on) / 2
}
const onGutter = ({ l, a, b }, s) => ({ x: a * (s / l - 1), y: b * (s / l - 1) })

// `along` is the way of the bundle in the gutter, `caught` counts the seconds since it lies in the net, `bridge` goes from 0 to 1.
export function createSling({ q, set, outcome }) {
  const slinger = {
    q, set, state: 'ready', time: 0, along: -drawnBack(set), caught: 0, bridge: 0, turns: 0,
    bundle: { ...onGutter(q, -drawnBack(set)), angle: 0, vx: 0, vy: 0, spin: 0 }, pair: { state: 'ready', time: 0, marks: 0 },
  }
  if (!outcome) return slinger
  Object.assign(slinger.bundle, { x: outcome.at, y: -SLING.deep + SLING.r })
  return Object.assign(slinger, { state: 'done', time: 99, along: q.l, caught: 99, bridge: 1 })
}
export function releaseBundle(slinger, set) {
  if (slinger.state !== 'ready') return false
  Object.assign(slinger, { state: 'slides', set, time: 0 })
  return true
}
export function firePair({ pair }) {
  if (pair.state !== 'ready') return false
  Object.assign(pair, { state: 'shot', time: 0, marks: 0 })
  return true
}
// Where the pebbles are `t` seconds after the mouths: how far the slanting one has gone, and how high over the mouths both are.
export const pairAt = (t) => {
  const on = Math.min(t, AIRBORNE)
  return { x: PAIR.aside * on, y: Math.max(0, PAIR.up * on - (G * on * on) / 2) }
}
// 0 at the bottom of the small gutter and the pipe, 1 at their mouths.
export const shotShare = ({ time }) => Math.min(1, time / SHOT) ** 2
// 0 while the pebbles lie where they have come down, 1 when they are home.
export const broughtHome = ({ state, time }) => (state === 'ready' ? 1 : state === 'back' ? time / HOME : 0)
function stepPair({ pair }, dt) {
  if (pair.state === 'ready') return
  pair.time += dt
  if (pair.state === 'shot' && pair.time >= SHOT) Object.assign(pair, { state: 'flies', time: pair.time - SHOT, marks: 1 })
  if (pair.state === 'flies') {
    pair.marks = 1 + Math.floor(Math.min(pair.time, AIRBORNE) / PAIR.each + 1e-6)
    if (pair.time < AIRBORNE) return
    Object.assign(pair, { state: 'lies', time: 0 })
    return 'knocks'
  }
  if (pair.state === 'lies' && pair.time > LIES) Object.assign(pair, { state: 'back', time: 0 })
  if (pair.state === 'back' && pair.time > HOME) pair.state = 'ready'
}

function stepSlide(slinger) {
  const { q, set, time, bundle } = slinger, ends = slideOf(q, set).time
  slinger.along = Math.min(q.l, slidAt(q, set, time))
  Object.assign(bundle, onGutter(q, slinger.along))
  if (time < ends) return
  Object.assign(slinger, { state: 'flies', time: time - ends })
  return stepFlight(slinger) ?? 'flung'
}
const SPIN = -2.6
function stepFlight(slinger) {
  const { q, set, bundle, time } = slinger, { at, aside, up, time: ends } = TASKS.sling.outcome(q, set), t = Math.min(time, ends)
  Object.assign(bundle, { x: aside * t, y: up * t - (G * t * t) / 2, angle: SPIN * t })
  if (time < ends) return
  const gap = at - q.R
  if (TASKS.sling.wins(q, { at })) {
    Object.assign(slinger, { state: 'caught', time: 0 })
    return 'netted'
  }
  Object.assign(slinger, { state: 'astray', time: 0 })
  Object.assign(bundle, { vx: aside, vy: -up, spin: SPIN })
  if (Math.abs(gap) > SLING.half + SLING.r) return
  Object.assign(bundle, { vx: Math.sign(gap) * 1.2, vy: 1.7, spin: -Math.sign(gap) * 4 })
  return 'hoop'
}
// The bundle sinks into the net as far as its bottom, and the net draws its wire.
const HOLDS = 0.7
function stepCaught(slinger, dt) {
  const { q, set, bundle, caught } = slinger, { at, up } = TASKS.sling.outcome(q, set)
  slinger.caught += dt
  bundle.x = at
  bundle.y = Math.max(-SLING.deep + SLING.r, bundle.y - Math.max(1.6, up * 0.6) * dt)
  if (caught < HOLDS) return
  slinger.state = 'done'
  return 'lowers'
}
// A bundle that has missed falls on: against the net from the side, into the grass, or behind the net into the wood.
function stepAstray(slinger, dt) {
  const { q, bundle } = slinger, side = q.R - SLING.half - SLING.r
  bundle.vy -= G * dt
  bundle.x += bundle.vx * dt
  bundle.y += bundle.vy * dt - (G * dt * dt) / 2
  bundle.angle += bundle.spin * dt
  if (bundle.y > GROUND + SLING.r) {
    // Under the net there is still its pole in the way of a bundle that has come down before it.
    const stop = bundle.y > -SLING.deep ? side : q.R - 0.06 - SLING.r
    if (bundle.vx <= 0 || bundle.x < stop || TASKS.sling.outcome(q, slinger.set).at > q.R) return
    Object.assign(bundle, { x: stop, vx: -0.7, spin: 3 })
    return 'hoop'
  }
  bundle.y = GROUND + SLING.r
  slinger.state = 'gone'
  return isInWood(slinger) ? 'rustles' : 'thumps'
}
// Whether the bundle has fallen where nobody sees it: on the other side of the net the dark wood begins.
export const isInWood = ({ q, bundle }) => bundle.x > q.R + 1.6
const TURNS = 1.15, STARTS = 1.1
function stepBridge(slinger, dt) {
  if (slinger.state !== 'done' || slinger.bridge === 1) return
  slinger.turns = towards(slinger.turns, slinger.bridge > 0.82 ? 0.35 : TURNS, STARTS * dt)
  slinger.bridge = Math.min(1, slinger.bridge + (slinger.turns * dt) / (Math.PI / 2))
  return slinger.bridge === 1 ? 'spans' : undefined
}
const PHASES = { slides: stepSlide, flies: stepFlight, caught: stepCaught, astray: stepAstray }
// One step with the crank at `set`. Returns what has happened: 'knocks' when both pebbles come down; 'flung' at the end of the gutter;
// 'netted', then 'lowers' and 'spans' for the bridge; 'hoop' against the net, 'thumps' in the grass, 'rustles' in the wood.
export function stepSling(slinger, set, dt) {
  const events = [stepPair(slinger, dt), stepBridge(slinger, dt)]
  slinger.time += dt
  if (slinger.state === 'ready') {
    slinger.along = -drawnBack(set)
    Object.assign(slinger.bundle, onGutter(slinger.q, slinger.along))
  }
  events.push(PHASES[slinger.state]?.(slinger, dt))
  return events.filter(Boolean)
}
export const isDecided = ({ state }) => !['ready', 'slides', 'flies'].includes(state)
// The bridge as a plank that turns about its lower end: upright it is a wall, lying it is level with the ground.
export function bridgePose({ bridge }) {
  const angle = (Math.PI / 2) * (1 - bridge), { x, hinge, long, thick } = SLING
  return { x: x + hinge + (Math.cos(angle) * long) / 2, y: UPPER - thick / 2 + (Math.sin(angle) * long) / 2, angle }
}
