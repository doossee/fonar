import { REACH, clock as TASK, periodOf } from './tasks/clock.js'
import { AT, UPPER } from './way.js'

// A pendulum counts its swings and lets a hook down, and a ferry has to be under it. All that is set or measured is in tasks/clock.js.
// The ferry comes along behind a jetty to the gap at its end; the hooked one carries a gangway and is the way on.
export const CLOCK = {
  x: AT.clock, deck: UPPER,
  // The water, the end of the jetty, and the piece of jetty on the other side.
  water: AT.clock + 6.6, end: AT.clock + 18.8, over: AT.clock + 22, bank: AT.clock + 25.4, below: 0.62,
  bell: AT.clock + 11.3, crank: AT.clock + 13.3, cord: AT.clock + 17.75,
  // The nail, so high above the deck, and how far the pendulum leans when it is let go: so little that the law of small swings holds.
  nail: { x: AT.clock + 15.9, y: 5.85 }, lean: (8 * Math.PI) / 180,
  // Where the ferry has come to the landing, how long its way there is, and how it is built.
  landing: AT.clock + 20.4, way: 12, half: 1.45, freeboard: 0.04, hull: 0.4,
  // The gangway stands upright on the end of the jetty until the hook holds the ferry.
  gangway: { long: 1.7, thick: 0.07, wait: 0.45, falls: 0.85 },
  // The empty ferry comes back at this speed; one that has struck the hook drifts so far back; one that has missed it glides on so far.
  back: 2.6, stay: 0.7, drift: 0.9, glide: 3.3, hook: 0.05,
}
export const PEBBLE = { x: AT.clock + 3.7, hand: AT.clock + 3.25, nail: 1.82, takes: 0.55, leans: 0.4 }
// The experiment in the order of E: [length in metres, what hangs there, how far it is drawn aside in degrees].
export const TRIALS = [[1, 'pebble', 8], [1, 'stone', 8], [1, 'pebble', 14], [0.25, 'pebble', 8]].map(([l, load, angle]) => ({ l, load, lean: (angle * Math.PI) / 180 }))

const speedOf = ({ q }) => CLOCK.way / q.t
// Half of the loop on the ferry's post: the hook gets into it whenever it falls at most REACH too early or too late.
export const loopOf = (clock) => speedOf(clock) * REACH

// `s` is the way of the ferry, at the landing it is 12 m. `state`: home, measures, stays, back; after the cord runs, and hooked, struck or
// passed. `time` counts from the start of the ferry, `hook` is when the hook fell, `swings` how many of them have been counted.
export function createClock({ q, set, outcome }) {
  const clock = {
    q, length: set, set: null, state: 'home', time: 0, s: 0, v: 0, hook: null, at: null, swings: 0, stopped: null, known: false, watch: null, gangway: Math.PI / 2,
    pebble: { trial: -1, time: 0, state: 'rests', shown: null },
  }
  if (!outcome) return clock
  return Object.assign(clock, { set, state: 'hooked', time: outcome.time + 60, s: CLOCK.way, hook: outcome.time, at: CLOCK.way, swings: q.n, known: true, gangway: 0 })
}
export const ferryX = ({ s }) => CLOCK.landing - CLOCK.way + s

export function ringBell(clock) {
  if (clock.state !== 'home') return false
  Object.assign(clock, { state: 'measures', time: 0, watch: 0 })
  return true
}
export function startClock(clock, set) {
  if (clock.state !== 'home') return false
  Object.assign(clock, { state: 'runs', time: 0, set, swings: 0, watch: null })
  return true
}

// The ferry after the cord, exact at every moment.
function sail(clock) {
  const { q, time, hook, at, stopped } = clock, v = speedOf(clock), loop = loopOf(clock) + CLOCK.hook, free = v * time
  if (clock.state === 'hooked') {
    // The hook draws the loop to its middle.
    const off = (at - CLOCK.way) * Math.exp(-6 * (time - hook))
    return { s: CLOCK.way + off, v: 0 }
  }
  if (clock.state === 'struck') {
    const since = time - stopped, fade = Math.exp(-0.9 * since)
    return { s: clock.at - CLOCK.drift * (1 - fade) ** 2, v: -2 * CLOCK.drift * 0.9 * (1 - fade) * fade }
  }
  if (hook !== null && at < CLOCK.way && free >= Math.max(at, CLOCK.way - loop)) return { s: Math.max(at, CLOCK.way - loop), v: 0, strikes: true }
  if (time <= q.t) return { s: free, v }
  const fade = Math.exp((-v * (time - q.t)) / CLOCK.glide)
  return { s: CLOCK.way + CLOCK.glide * (1 - fade), v: v * fade }
}
function stepRun(clock, events) {
  const { q, set } = clock, { time: falls, late } = TASK.outcome(q, set), swings = Math.min(q.n, Math.floor(clock.time / periodOf(set) + 1e-9))
  if (clock.swings < swings) {
    clock.swings = swings
    if (swings < q.n) events.push('swing')
  }
  if (clock.hook === null && clock.time >= falls) {
    Object.assign(clock, { hook: falls, swings: q.n })
    // Where the ferry was when the hook fell.
    const won = TASK.wins(q, { late }), glided = CLOCK.glide * (1 - Math.exp((-speedOf(clock) * Math.max(0, late)) / CLOCK.glide))
    clock.at = CLOCK.way + (late < 0 || won ? late * speedOf(clock) : glided)
    if (won) clock.state = 'hooked'
    else if (late > 0) clock.state = 'passed'
    events.push(won ? 'hooks' : 'claps')
  }
  const { s, v, strikes } = sail(clock)
  Object.assign(clock, { s, v })
  if (strikes) {
    Object.assign(clock, { state: 'struck', stopped: clock.time, at: s })
    events.push('nudges')
  }
}
function stepTrip(clock, watched, dt, events) {
  const { state, q, time } = clock
  if (state === 'measures') {
    if (time < q.t) Object.assign(clock, { s: speedOf(clock) * time, v: speedOf(clock), watch: time })
    else {
      Object.assign(clock, { state: 'stays', time: 0, s: CLOCK.way, v: 0, watch: q.t, known: clock.known || watched })
      events.push('arrives')
    }
  } else if (state === 'stays' && time >= CLOCK.stay) Object.assign(clock, { state: 'back' })
  else if (state === 'back') {
    clock.v = -Math.min(CLOCK.back, -clock.v + 3 * dt, 0.12 + Math.sqrt(2 * 2 * clock.s))
    clock.s = Math.max(0, clock.s + clock.v * dt)
    if (!clock.s) Object.assign(clock, { state: 'home', v: 0, time: 0 })
  }
}
// `watched` tells that the hero sees the ferry come. Returns what has happened: 'swing' after each counted one, 'hooks' or 'claps' when the
// hook falls, 'nudges' when the ferry strikes it, 'arrives' at the landing in the measuring, 'lands' when the gangway lies on the ferry.
export function stepClock(clock, watched, dt) {
  const events = []
  clock.time += dt
  if (clock.set !== null) stepRun(clock, events)
  else stepTrip(clock, watched, dt, events)
  if (clock.state === 'hooked' && clock.gangway > 0) {
    const { wait, falls } = CLOCK.gangway, u = Math.max(0, (clock.time - clock.hook - wait) / falls)
    clock.gangway = Math.max(0, (Math.PI / 2) * (1 - u * u))
    if (!clock.gangway) events.push('lands')
  }
  stepPebble(clock.pebble, dt, events)
  return events
}
// The lean of the pendulum: it starts at rest from the left side. When all is counted it swings on and slowly dies away.
export function leanOf(clock) {
  const { set, time, hook } = clock
  if (set === null) return -CLOCK.lean
  return -CLOCK.lean * Math.cos((2 * Math.PI * time) / periodOf(set)) * (hook === null ? 1 : Math.exp(-0.16 * (time - hook)))
}

export function pushPebble({ pebble }) {
  if (pebble.state === 'takes' || (pebble.state === 'swings' && pebble.shown === null)) return false
  Object.assign(pebble, { trial: (pebble.trial + 1) % TRIALS.length, state: 'takes', time: 0, shown: null })
  return true
}
function stepPebble(pebble, dt, events) {
  if (pebble.state === 'rests') return
  pebble.time += dt
  const takes = PEBBLE.takes + PEBBLE.leans
  if (pebble.state === 'takes' && pebble.time >= takes) Object.assign(pebble, { state: 'swings', time: pebble.time - takes })
  if (pebble.state !== 'swings') return
  const period = periodOf(TRIALS[pebble.trial].l)
  if (pebble.shown === null && pebble.time >= period) {
    pebble.shown = period
    events.push('tick')
  }
}
export function pebbleLean({ trial, state, time }) {
  if (state === 'rests') return 0
  const { l, lean } = TRIALS[trial]
  if (state === 'takes') {
    const u = Math.max(0, Math.min(1, (time - PEBBLE.takes) / PEBBLE.leans))
    return -lean * u * u * (3 - 2 * u)
  }
  return -lean * Math.cos((2 * Math.PI * time) / periodOf(l)) * Math.exp(-0.05 * Math.max(0, time - periodOf(l)))
}
