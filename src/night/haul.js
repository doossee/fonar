import { TASKS } from './tasks/index.js'
import { BUFFER, WAGON } from './tasks/haul.js'
import { G, towards } from './units.js'
import { AT, UPPER } from './way.js'

// A winch pulls a wagon with the child along rails, and at the stroke of a clock a hook snaps down. Places are metres from the eye
// of the wagon at its start, heights are metres over the ground.
export const HAUL = {
  x: AT.haul + 10.2, y: UPPER, half: 1.15, top: 0.55, h: 0.12, wheel: 0.15, axle: 0.72,
  // Where the cord hangs on the wagon.
  cord: 0.5,
  rack: -3.35, beam: [7.9, 15.4], winch: 19.35, gate: 20.75,
  // The hook takes the wagon and draws the chain out until it stands so far behind it, just before the buffer.
  drawn: BUFFER - 0.12,
  // The buffer gives way: so fast, in 1/s, it brings a wagon to rest.
  soft: 3.5,
  // Where the rails are joined: the wheels knock there.
  joints: [2.6, 5.6, 8.6, 11.6, 14.6],
  // The siding: the empty wagon, how far and how fast it is drawn, how it rolls home, and the post with the small winch.
  siding: { x: -9.15, half: 0.8, way: 1.5, v: 0.4, back: 0.7, post: -5.95, tight: 0.35 },
}
export const seatOf = (haul) => ({ x: HAUL.x + haul.s, y: UPPER + HAUL.top - HAUL.h / 2 })

// `side` is the wagon of the experiment: `s` its way, `pull` the newtons on the scale, `seen` what the chalk has kept. Every second time
// an iron as heavy as the wagon lies on it, `iron` goes from 0 to 1 while it comes over.
export function createHaul({ q, set, outcome }) {
  const haul = {
    q, set: null, state: 'ready', s: 0, v: 0, time: 0, struck: false, atStroke: null, hit: 0, hooked: false,
    side: { state: 'ready', s: 0, v: 0, pull: 0, time: 0, loaded: false, iron: 0, seen: [] },
  }
  return outcome ? Object.assign(haul, { set, state: 'stopped', s: q.d + HAUL.drawn, time: q.T + 60, struck: true, atStroke: outcome.at, hooked: true }) : haul
}
export function pullHaul(haul, set) {
  if (haul.state !== 'ready') return false
  Object.assign(haul, { state: 'runs', set, time: 0 })
  return true
}

// A wagon that comes to the buffer at the speed `v`, `t` seconds later: it presses it in and is let back to where they have met.
const soften = (v, t) => ({ s: v * t * Math.exp(-HAUL.soft * t), v: v * (1 - HAUL.soft * t) * Math.exp(-HAUL.soft * t) })
// `t` seconds after the cord, exact at every moment whatever the steps of the world. `hit` is the speed at the buffer, if it has come to it.
export function rideAt(q, set, t) {
  const { a, at, law } = TASKS.haul.outcome(q, set), wall = q.d + BUFFER
  if (!a) return { s: 0, v: 0, hit: 0, ended: t >= q.T }
  const meets = Math.sqrt((2 * wall) / a)
  const against = (v, since) => {
    const { s, v: now } = soften(v, since), ended = since > 3
    return { s: wall + (ended ? 0 : s), v: ended ? 0 : now, hit: v, ended }
  }
  if (meets < q.T) return t < meets ? { s: (a * t * t) / 2, v: a * t, hit: 0, ended: false } : against(a * meets, t - meets)
  if (t < q.T) return { s: (a * t * t) / 2, v: a * t, hit: 0, ended: false }
  const fast = a * q.T, after = t - q.T, won = TASKS.haul.wins(q, { law })
  // The chain of the hook slows it down evenly, without the hook only the friction does.
  const slows = won ? fast ** 2 / (2 * (q.d + HAUL.drawn - at)) : q.mu * G, left = Math.max(0, fast - slows * after)
  const s = at + (fast ** 2 - left ** 2) / (2 * slows)
  if (s <= wall) return { s, v: left, hit: 0, ended: left === 0 }
  const speed = Math.sqrt(fast ** 2 - 2 * slows * (wall - at))
  return against(speed, after - (fast - speed) / slows)
}

export const sideMass = ({ loaded }) => (loaded ? 2 : 1) * WAGON
export const showsPull = (q, side) => q.mu * sideMass(side) * 9.8
export function trySiding({ side }) {
  if (side.state !== 'ready') return false
  Object.assign(side, { state: 'draws', time: 0 })
  return true
}
// The rope gets tight, and from the moment at which it pulls as hard as the friction the wagon goes evenly.
function stepSiding({ side, q }, dt) {
  const { way, v, back, tight } = HAUL.siding, most = showsPull(q, side)
  side.iron = towards(side.iron, side.loaded ? 1 : 0, dt / 0.5)
  if (side.state === 'draws') {
    side.time += dt
    const s = Math.max(0, side.time - tight) * v
    Object.assign(side, { pull: most * Math.min(1, side.time / tight), s: Math.min(way, s), v: s > 0 && s < way ? v : 0 })
    if (s >= way) Object.assign(side, { state: 'home', v: 0, seen: [...side.seen.filter(({ kg }) => kg !== sideMass(side)), { kg: sideMass(side), pull: most }] })
  } else if (side.state === 'home') {
    const s = Math.max(0, side.s - back * dt)
    Object.assign(side, { pull: Math.max(0, side.pull - (most / 0.25) * dt), s, v: s ? -back : 0 })
    if (!s && !side.pull) Object.assign(side, { state: 'ready', loaded: !side.loaded })
  }
}
// Returns what has happened: 'strokes' when the clock strikes, 'bumps' at the buffer, 'halts' when a caught wagon stands.
export function stepHaul(haul, dt) {
  stepSiding(haul, dt)
  if (haul.state !== 'runs') return []
  const { q, set } = haul, events = [], was = haul.hit
  haul.time += dt
  if (!haul.struck && haul.time >= q.T - 1e-9) {
    Object.assign(haul, { struck: true, atStroke: TASKS.haul.outcome(q, set).at, hooked: TASKS.haul.wins(q, TASKS.haul.outcome(q, set)) })
    events.push('strokes')
  }
  const { ended, ...now } = rideAt(q, set, haul.time)
  Object.assign(haul, now)
  if (haul.hit && !was) events.push('bumps')
  if (ended && haul.struck) {
    Object.assign(haul, { state: 'stopped', v: 0 })
    if (haul.hooked) events.push('halts')
  }
  return events
}
