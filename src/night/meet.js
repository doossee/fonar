import { MARK, REACH } from './tasks/meet.js'
import { TASKS } from './tasks/index.js'
import { G } from './units.js'
import { AT } from './way.js'

// Two belts on trestles behind the hero, and at their end a hatch that opens for a moment. Along the way everything is counted in
// metres from the middle of the hatch, to the left below zero. The seam of the belts moves with the night, the hatch stays.
export const MEET = {
  x: AT.meet + 21.8,
  // The first belt begins at `from`; beside it is the basket with chips, and a chip is laid down at `chip`.
  from: -18.6, basket: -19.1, chip: -18.2,
  // How high the belts run, half of the box, and half of the hole in which it has to fall.
  top: 0.8, half: 0.21, hole: 0.3,
  // The pan under the hatch: how far the box falls onto it, and how far the pan then gives way.
  deep: 0.42, sinks: 0.2,
  // Where a box that has missed comes to rest in the straw.
  rest: 0.72,
  clock: 1.42, cord: 2.14, gate: 3.7,
}
// A box that is still under way so many seconds after the lid has shut is lost.
const LATE = 2
// So long one chip has the belt for itself, and so long the brush needs to throw it down.
const NEXT = MARK + 0.6, SWEPT = 0.4
const LANDS = Math.sqrt((2 * MEET.deep) / G), SINKING = 0.45

const seamOf = ({ L }) => -L
const heldAt = (q, set) => ({ x: seamOf(q) - set, y: 0, state: 'held' })
// `place` is how far the carriage stands before the seam. `box` is seen from the hatch, `y` above the belts. `known` tells that the
// player has seen how far a chip gets. `lid` is 1 while the hatch is open, `pan` 1 when the box has pressed it down.
export function createMeet({ q, set, outcome }) {
  const meet = {
    q, place: set, set: null, state: 'ready', time: 0, decided: false, known: false, chips: [], marked: false, offsets: [0, 0],
    box: heldAt(q, set), v: 0, lid: 0, pan: 0, pressed: false,
  }
  if (!outcome) return meet
  return Object.assign(meet, { set, state: 'done', time: Infinity, decided: true, known: true, box: { x: sideways(1), y: -MEET.deep - MEET.sinks, state: 'lies' }, pan: 1, pressed: true })
}
export const boxAt = ({ box }) => MEET.x + box.x
export function layChip({ chips }) {
  if (chips.some(({ time }) => time < NEXT)) return false
  chips.push({ time: 0, x: MEET.chip })
  return true
}
export function pullMeet(meet, set) {
  if (meet.state !== 'ready') return false
  Object.assign(meet, { state: 'run', set, place: set, time: 0 })
  return true
}

// How far a box that falls through still goes on, before the wall of the hatch holds it.
const sideways = (way) => Math.min(way, MEET.hole - MEET.half - 0.02)
const reachesAt = ({ first, second }) => first + second
const rollTime = ({ u }) => (2 * MEET.rest) / u
// Where the box is `t` seconds after the cord: exact at every moment, whatever the steps of the world.
function rideAt(q, set, outcome, wins, t) {
  const { v, u } = q, after = t - reachesAt(outcome)
  if (t < outcome.first) return { x: seamOf(q) - set + v * t, y: 0, v, state: 'rides' }
  if (after < 0) return { x: u * after, y: 0, v: u, state: 'rides' }
  if (wins) {
    if (after < LANDS) return { x: sideways(u * after), y: (-G * after * after) / 2, v: 0, state: 'falls' }
    const sunk = Math.min(1, (after - LANDS) / SINKING)
    return { x: sideways(u * after), y: -MEET.deep - MEET.sinks * sunk * (2 - sunk), v: 0, state: 'lies' }
  }
  const left = Math.max(0, 1 - after / rollTime(q))
  return { x: MEET.rest * (1 - left * left), y: 0, v: u * left, state: left ? 'rolls' : 'lies' }
}
// When everybody can see how it has ended.
function decidedAt(q, outcome, wins) {
  const reaches = reachesAt(outcome)
  return wins ? reaches : Math.min(reaches + rollTime(q), q.T + REACH + LATE)
}
// The box that falls holds the lid down until it is through.
const isOpen = ({ T }, outcome, wins, t) => t >= T - REACH && t <= Math.max(T + REACH, wins ? reachesAt(outcome) + LANDS : 0)

function stepChips(meet, dt) {
  const events = [], { chips, q } = meet, seam = seamOf(q)
  for (const chip of chips) {
    const before = chip.time
    chip.time += dt
    if (before < MARK && chip.time >= MARK - 1e-9) {
      Object.assign(meet, { known: true, marked: true })
      events.push('marked')
    }
    const way = MEET.chip + q.v * chip.time, brush = seam - 0.12
    if (chip.x < brush && way >= brush) events.push('swept')
    Object.assign(chip, { x: Math.min(way, brush), swept: Math.max(0, (way - brush) / q.v) })
  }
  meet.chips = chips.filter(({ swept }) => !(swept > SWEPT))
  return events
}
// Returns what has happened: 'marked' and 'swept' for a chip, 'seam', 'lid' and 'lidshut', 'decided' at the moment that is judged,
// 'pan' when the box lands on it, 'straw' when a box that has missed comes to rest.
export function stepMeet(meet, dt) {
  const { q, offsets } = meet, events = stepChips(meet, dt)
  offsets[0] += q.v * dt
  offsets[1] += q.u * dt
  if (meet.state === 'ready') meet.box = heldAt(q, meet.place)
  if (meet.state !== 'run') return events
  const outcome = TASKS.meet.outcome(q, meet.set), wins = TASKS.meet.wins(q, outcome), before = meet.time
  meet.time += dt
  const passed = (t) => before < t && meet.time >= t, was = meet.box.state
  const { v, ...box } = rideAt(q, meet.set, outcome, wins, meet.time), lid = isOpen(q, outcome, wins, meet.time) ? 1 : 0
  if (passed(outcome.first)) events.push('seam')
  if (lid !== meet.lid) events.push(lid ? 'lid' : 'lidshut')
  if (box.state === 'lies' && was !== 'lies') events.push(wins ? 'pan' : 'straw')
  Object.assign(meet, { box, v, lid, pan: wins ? Math.max(0, -box.y - MEET.deep) / MEET.sinks : 0 })
  if (meet.pan === 1) meet.pressed = true
  if (passed(decidedAt(q, outcome, wins))) {
    meet.decided = true
    events.push('decided')
  }
  if (meet.decided && box.state === 'lies' && !lid && meet.time > q.T + REACH && (!wins || meet.pressed)) meet.state = 'done'
  return events
}
