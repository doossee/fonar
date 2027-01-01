import { BOUGH, REACH, drum as TASK } from './tasks/drum.js'
import { G, towards } from './units.js'
import { AT } from './way.js'

// A drum hangs in a shaft and irons can be hooked on under it. When the child on it pulls the cord and stamps, its catches spring
// open and both fall. The drum meets the springs first and comes up again with the speed of the fall, while the child is still
// falling: so the child takes a blow from below. Both blows are elastic, and `outcome` of the task says what comes of them.
// All heights are those of the hide above the place where it is when the drum lies on the springs; `x` is the axis of the drum.
export const DRUM = {
  x: AT.drum + 11.7, low: 0.7,
  // Half the width of the drum and of the shaft, the height of the drum, and how far the floor is below the drum on the springs.
  half: 0.75, shaft: 0.95, tall: 0.62, under: 0.66,
  // From the axis: the middle of the rack with the irons, and the cord. It hangs so high above the hide.
  rack: -3.75, cord: -0.42, grip: 1.13,
  // The bough leads so far over the cliff.
  bough: BOUGH, along: 1.35,
}
// The foot comes down on the hide at the end of the stamp.
export const STAMP = 0.34
// How long the blow lasts, and how fast the catches are let down.
export const BLOW = 0.12, LOWER = 1.8
// The drum is hauled up at RAISE m/s, and gains and loses its speed softly (m/s²), so that what lies on it does not stay behind in the air.
const RAISE = 1, SOFT = 6
const PULL = 0.3, STEP = 0.3, HOP = 0.55, REST = 0.55, WALK = 1.05
// The bough stops whoever knocks against it like a spring (1/s) on a way of at most DEEP metres, and gives way with this share of their speed.
const STIFF = 21, DEEP = 0.24, GIVES = 0.3

// `state`: ready; with the child on it pull, step, stamp, fall, blow, fly, hang, land; then up. `y` is the height of the drum, `feet`
// that of the child; `dent` is how deep the hide is pressed in, `bend` how far the bough is knocked up. `slipped`: the hands have
// touched the bough and do not hold it.
export const createDrum = ({ q, set }) => ({
  q, set, plan: null, state: 'ready', y: q.h, v: 0, feet: q.h, vy: 0, x: 0, vx: 0, time: 0, hop: 0, from: 0, told: false, free: false,
  dent: 0, dentSpeed: 0, bend: 0, bendSpeed: 0, slipped: false,
})
export const fallSpeed = ({ h }) => Math.sqrt(2 * G * h)
// What the blow makes of the fall. `up` and `after` are the speeds of the child and of the drum behind it, upwards. The flight is at
// its top after `tops` seconds; a child who comes too fast is at the bough after `meets` with the speed `past` and turns `deep` in it.
export function planOf(q, set) {
  const { times, left, rise } = TASK.outcome(q, set), v = fallSpeed(q), up = times * v, plan = { v, up, after: left * v, rise, tops: up / G, won: TASK.wins(q, { rise }), meets: null }
  if (rise <= BOUGH + REACH || plan.won) return plan
  const past = Math.sqrt(up * up - 2 * G * BOUGH), rate = Math.max(STIFF, past / DEEP), pull = G / rate ** 2, wide = Math.hypot(pull, past / rate)
  return { ...plan, past, rate, meets: (up - past) / G, stops: Math.atan2(past / rate, pull) / rate, pull, deep: wide - pull }
}
// The child so many seconds after the blow, without the bough's hold: { feet, vy }.
export function flightAt({ up, meets, stops, rate, past, pull, deep }, t) {
  if (meets === null || t < meets) return { feet: up * t - (G * t * t) / 2, vy: up - G * t }
  const s = t - meets
  if (s < stops) {
    const c = Math.cos(rate * s), n = Math.sin(rate * s)
    return { feet: BOUGH - pull + pull * c + (past / rate) * n, vy: past * c - pull * rate * n }
  }
  const u = s - stops
  return { feet: BOUGH + deep - (G * u * u) / 2, vy: -G * u }
}
// The drum alone on its springs, so many seconds after it had the speed `v`: it hops until its speed has gone. `hits` counts the hops.
export function hopAt(v, t) {
  let speed = v < 0 ? -v * HOP : v, hits = 0
  for (; speed > 0.4; speed *= HOP, hits++) {
    const lasts = (2 * speed) / G
    if (t < lasts) return { y: speed * t - (G * t * t) / 2, v: speed - G * t, hits, hard: speed / HOP }
    t -= lasts
  }
  return { y: 0, v: 0, hits, hard: speed / HOP }
}

// The child who stands at `x` from the axis has the cord in the hand.
export function pullDrum(drum, set, x) {
  Object.assign(drum, { state: 'pull', time: 0, set, plan: planOf(drum.q, set), from: x, x, vx: 0, feet: drum.y, vy: 0, slipped: false, free: false })
}
// Whether the hands had the bough and have let go of it.
export function letGoBough(drum) {
  if (drum.state !== 'hang' || drum.x >= DRUM.half) return false
  Object.assign(drum, { state: 'fly', time: 0, vy: 0, vx: 0, free: true, told: true, slipped: true })
  return true
}
// Where the child is on the drum, over it and at the bough. `tall` is how far the middle of the body is above the feet.
export const seatOnDrum = ({ state, x, vx, feet, vy }, tall) =>
  ({ p: { x: DRUM.x + x, y: DRUM.low + feet + tall }, v: { x: vx, y: vy }, face: state === 'hang' ? 1 : 0 })

// The hide is a tight spring that soon comes to rest.
function stepDent(drum, dt) {
  drum.dentSpeed += (-drum.dent * 900 - drum.dentSpeed * 22) * dt
  drum.dent += drum.dentSpeed * dt
}
// The bough swings on for a while.
function stepBend(drum, dt) {
  drum.bendSpeed += (-drum.bend * 270 - drum.bendSpeed * 7) * dt
  drum.bend += drum.bendSpeed * dt
}
// The acts that last a certain time: how long, and what comes then. What is left of a step belongs to the next act.
const ACTS = {
  pull: { lasts: () => PULL, then: 'step' },
  step: { lasts: () => STEP, then: 'stamp' },
  stamp: { lasts: () => STAMP, then: 'fall', event: 'falls', ends: () => ({ dentSpeed: 1.1 }) },
  fall: { lasts: ({ q }) => fallSpeed(q) / G, then: 'blow', event: 'boom' },
  blow: { lasts: () => BLOW, then: 'fly', event: 'thrown', ends: () => ({ dentSpeed: -1.5, hop: 0, told: false }) },
}
function hopOn(drum, dt, events) {
  if (!drum.plan) return
  const before = hopAt(drum.plan.after, drum.hop).hits
  drum.hop += dt
  const { y, v, hits, hard } = hopAt(drum.plan.after, drum.hop)
  if (hits > before && hard > 1.2) events.push('thud')
  Object.assign(drum, { y, v })
}
// Where everything is in an act.
const PLACES = {
  pull: ({ y }) => ({ feet: y }),
  step({ time, from, y }) {
    const t = time / STEP
    return { x: from * (1 - t * t * (3 - 2 * t)), vx: (-from * 6 * t * (1 - t)) / STEP, feet: y }
  },
  stamp: ({ y }) => ({ x: 0, vx: 0, feet: y }),
  fall({ time, q }) {
    const y = q.h - (G * time * time) / 2
    return { y, v: -G * time, feet: y, vy: -G * time }
  },
  // The blow in slow curves for the eye: the springs give way a little, the feet press the hide in much deeper.
  blow({ time, plan: { v, up } }) {
    const s = time / BLOW, feet = BLOW * (-v * s * (1 - s) ** 2 + up * s * s * (s - 1)), y = -0.055 * Math.sin(s * Math.PI)
    return { feet, vy: -v * ((1 - s) ** 2 - 2 * s * (1 - s)) + up * (3 * s * s - 2 * s), y, v: 0, dent: Math.max(0, y - feet) }
  },
}
function land(drum) {
  const hit = -drum.vy
  Object.assign(drum, { state: 'land', time: 0, feet: drum.y, vy: 0, vx: 0, dentSpeed: Math.min(4.5, hit * 0.45) })
}
function fly(drum, events) {
  const { plan, time, free } = drum
  Object.assign(drum, free ? { feet: BOUGH - (G * time * time) / 2, vy: -G * time } : flightAt(plan, time))
  if (!drum.told && time >= (plan.meets ?? plan.tops)) {
    drum.told = true
    if (plan.won) {
      Object.assign(drum, { state: 'hang', time: 0, feet: plan.rise, vy: 0 })
      return events.push('bough')
    }
    if (plan.meets !== null) Object.assign(drum, { slipped: true, bendSpeed: plan.past * GIVES })
    events.push(plan.meets === null ? 'tops' : 'slipped')
  }
  if (drum.vy >= 0 || drum.feet > drum.y) return
  land(drum)
  events.push('landed')
}
// Hand over hand along the bough; at its end the feet stand on the cliff.
function hang(drum, dir, dt, events) {
  const feet = towards(drum.feet, BOUGH, 1.2 * dt), x = Math.max(0, drum.x + dir * WALK * dt)
  Object.assign(drum, { vx: (x - drum.x) / dt, vy: (feet - drum.feet) / dt, x, feet })
  if (x < DRUM.along || feet < BOUGH) return
  Object.assign(drum, { state: 'land', time: 0, vx: 0, vy: 0 })
  events.push('over')
}
function haulUp(drum, dt) {
  const { y, q } = drum, near = Math.max(0, Math.min(y, q.h - y))
  drum.y = towards(y, q.h, Math.min(RAISE, 0.1 + Math.sqrt(2 * SOFT * near)) * dt)
  if (drum.y === q.h) drum.state = 'ready'
}
// `dir` is the arrow that is held. Returns what happens: `falls` when the catches open, `boom` when the drum meets the springs, `thrown`
// when the child leaves it, `tops` at the top of a flight that is too low, `slipped` when the hands knock against the bough too fast,
// `bough` when they hold it, `over` on the cliff, `landed` back on the drum, `thud` when the drum hops alone.
export function stepDrum(drum, dir, dt) {
  const events = []
  if (drum.state !== 'blow') stepDent(drum, dt)
  stepBend(drum, dt)
  drum.time += dt
  if (['fly', 'hang', 'land'].includes(drum.state)) hopOn(drum, dt, events)
  for (let act = ACTS[drum.state]; act && drum.time >= act.lasts(drum); act = ACTS[drum.state]) {
    const rest = drum.time - act.lasts(drum)
    Object.assign(drum, { state: act.then, time: rest, ...act.ends?.(drum) })
    if (act.event) events.push(act.event)
    if (drum.state === 'fly') hopOn(drum, rest, events)
  }
  if (PLACES[drum.state]) Object.assign(drum, PLACES[drum.state](drum))
  else if (drum.state === 'fly') fly(drum, events)
  else if (drum.state === 'hang') hang(drum, dir, dt, events)
  else if (drum.state === 'up') haulUp(drum, dt)
  else if (drum.state === 'land' && drum.time > REST && drum.y === 0) Object.assign(drum, { state: 'up', plan: null })
  return events
}
