import { CHILD, EMPTY, TRACK, push as TASK, REACH } from './tasks/push.js'
import { AT } from './way.js'

// Two wagons on one track. The hero stands on the right one and pushes the left one away: the force on both is the same, and it lasts as long.
// All places are metres from the bumper of the bell stop, `top` is the height of the floors over the ground.
const HALF = 0.9, GAP = 0.12
export const WAGONS = {
  x: AT.push + 10.3, half: HALF, top: 0.5, gap: GAP, force: 300, arms: 0.5,
  // Where the bumper of the hero's wagon meets that of the gate, and where the gate stands.
  end: TRACK + 4 * HALF + GAP, gate: TRACK + 4 * HALF + GAP + 0.48,
  // The handle of the left wagon, from its middle; the hero begins this far from it and leans after it.
  bar: 1.15, near: 0.16, lean: 0.2,
}
// Where the rails are joined: the wheels knock there.
export const JOINTS = [1.2, 4.2, 7.2, 10.2, 13.2, 16.2].map((x) => WAGONS.x + x)
// The hero goes to the handle with this speed, and has it for a moment before the push.
const STEP = 1.5, GRIP = 0.3
// The bumpers stop a wagon within a few centimetres; from the stroke of the bell until the gate lets the hero go, seconds.
const SOFT = { own: 3.4, other: 8 }, OPENS = 0.9

// How far two things have come after `t` seconds that a force `force` has pushed apart until there were `arms` metres more between them.
export function pushedApart(masses, { force, arms }, t) {
  const [a, b] = masses.map((mass) => force / mass), until = Math.sqrt((2 * arms) / (a + b))
  return [a, b].map((gain) => (t < until ? { s: (gain * t * t) / 2, v: gain * t } : { s: (gain * until * until) / 2 + gain * until * (t - until), v: gain * until }))
}
// When the first of the two has come `way` metres.
export function timeFor(masses, { force, arms }, way) {
  const [a, b] = masses.map((mass) => force / mass), until = Math.sqrt((2 * arms) / (a + b)), pushed = (a * until * until) / 2
  return way < pushed ? Math.sqrt((2 * way) / a) : until + (way - pushed) / (a * until)
}
const sidesOf = ({ own }, set) => [own + CHILD, set + EMPTY]
// The moments in which the hero is at the gate and the bell is struck, and how long a hook stays up: both are up together
// exactly when the task says that the night is won.
export function momentsOf(q, set) {
  const sides = sidesOf(q, set), [mine, other] = sides
  const gate = timeFor(sides, WAGONS, q.gate), bell = timeFor([other, mine], WAGONS, q.bell)
  return { gate, bell, hook: REACH / pushedApart(sides, WAGONS, 99)[1].v }
}

const softly = (v, rate, t) => v * t * Math.exp(-rate * t)
// `time` counts from the push and is negative while the hero goes to the handle. `own` and `other` are the ways of the two bumpers.
export function createWagons({ q, set, outcome }) {
  const wagons = { q, set, state: 'waits', time: 0, own: { s: 0, v: 0 }, other: { s: 0, v: 0 }, moments: null, hooks: { gate: false, bell: false } }
  if (!outcome) return wagons
  return Object.assign(wagons, { state: 'open', own: { s: q.gate, v: 0 }, other: { s: q.bell, v: 0 }, hooks: { gate: true, bell: true } })
}
export const ownX = ({ q, own }) => WAGONS.x + q.bell + 3 * HALF + GAP + own.s
export const otherX = ({ q, other }) => WAGONS.x + q.bell + HALF - other.s
export const handleX = (wagons) => otherX(wagons) + WAGONS.bar

// `from` is how far the hero stands from the place at the handle.
export function startWagons(wagons, set, from) {
  if (wagons.state !== 'waits') return false
  Object.assign(wagons, { state: 'grips', set, time: -GRIP - Math.abs(from) / STEP, moments: momentsOf(wagons.q, set) })
  return true
}
export const isPushing = ({ state, own, other }) => state === 'grips' || (state === 'rolls' && own.s + other.s < WAGONS.arms)
// Returns what has happened: 'heave' at the push, 'bumps' at the gate, 'tolls' at the bell, 'judged' when it is known how the night has ended.
export function stepWagons(wagons, dt) {
  const { state, q, set, moments } = wagons, events = []
  if (state === 'waits' || state === 'open') return events
  const was = wagons.time, now = (wagons.time += dt), passes = (moment) => was < moment && now >= moment
  if (now < 0) return events
  if (state === 'grips') {
    wagons.state = 'rolls'
    events.push('heave')
  }
  const { gate, bell, hook } = moments, [own, other] = pushedApart(sidesOf(q, set), WAGONS, now)
  wagons.own = now < gate ? own : { s: q.gate + softly(own.v, SOFT.own, now - gate), v: 0 }
  wagons.other = now < bell ? other : { s: q.bell + softly(other.v, SOFT.other, now - bell), v: 0 }
  if (passes(gate)) events.push('bumps')
  if (passes(bell)) events.push('tolls')
  const won = TASK.wins(q, TASK.outcome(q, set)), decided = won ? Math.max(gate, bell) : gate
  const up = (moment) => now >= moment && (now < moment + hook || (won && now >= decided))
  wagons.hooks = { gate: up(gate), bell: up(bell) }
  if (passes(decided)) {
    wagons.state = won ? 'opens' : 'missed'
    events.push('judged')
  }
  if (wagons.state === 'opens' && now > decided + OPENS && now > bell + 0.6) {
    wagons.state = 'open'
    events.push('docked')
  }
  return events
}
