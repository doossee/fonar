import { TASKS } from './tasks/index.js'
import { SHIELD } from './tasks/throw.js'
import { G, towards } from './units.js'
import { AT, UPPER } from './way.js'

// A raised belt throws a box off its end into a bucket that hangs over a pit. All places are metres from the end of the belt: `x` of
// the middle of the box, `y` of its underside above the running surface.
export const THROW = {
  edge: AT.throw + 12.6, top: UPPER + 0.9,
  // The box waits so far before the end of the belt, whose other end lies at `tail`.
  run: 2.6, tail: -3.6, size: 0.42,
  // Pit and bridge. The water stands so far under the running surface.
  bank: 8.2, thick: 0.2, water: -5.3,
  // Half of the opening of the bucket, its walls, and how deep the floor lies under the rim. The shield goes so far below the rim.
  half: 0.31, wall: 0.06, deep: 0.36, tall: 0.5, below: 1, dip: 0.13,
  tries: -9.9, crank: -6.4, cord: -4.9,
}
// The belt gets its speed within a part of the way of the box; a cleat takes the box along.
const START = 24, SLOWS = 7
export const HALF = THROW.size / 2
// Two pebbles leave at one height at one moment, one of them is thrown level.
export const PEBBLES = { high: 1.2, v: 3, each: 0.1 }
const LANDS = Math.sqrt((2 * PEBBLES.high) / G)

// `belt` is how far the belt has run, `v` its speed, `wheel` how far the rim of the driving wheel has run and `drive` its speed.
// `bridge` goes from 0 to 1, `caught` counts the seconds since the box lies in the bucket.
export function createThrow({ q, set, outcome }) {
  const thrower = {
    q, set, state: 'ready', time: 0, belt: 0, v: 0, wheel: 0, drive: 0, caught: 0, bridge: 0, rolls: 0,
    box: { x: -THROW.run, y: 0, angle: 0, vx: 0, vy: 0, spin: 0 }, pebbles: { state: 'ready', time: 0, marks: 0 },
  }
  if (!outcome) return thrower
  Object.assign(thrower.box, { x: restOf(q, outcome, set), y: -q.h - THROW.deep })
  return Object.assign(thrower, { state: 'done', time: 99, belt: 6, caught: 99, bridge: 1 })
}
// So long the box needs from the rim of the bucket to its floor.
const sinking = ({ time }) => (Math.sqrt((G * time) ** 2 + 2 * G * THROW.deep) - G * time) / G
const restOf = (q, outcome, set) => Math.min(q.x + THROW.half - HALF, outcome.at + set * sinking(outcome))

export function releaseBox(thrower, set) {
  if (thrower.state !== 'ready') return false
  Object.assign(thrower, { state: 'runs', set, time: 0 })
  return true
}
export function tossPebbles({ pebbles }) {
  if (pebbles.state !== 'ready') return false
  Object.assign(pebbles, { state: 'falls', time: 0, marks: 1 })
  return true
}
// Where both pebbles are: how far the thrown one has flown, and how high both are.
export const pebblesAt = (t) => ({ x: PEBBLES.v * Math.min(t, LANDS), y: Math.max(0, PEBBLES.high - (G * t * t) / 2) })
const LIES = 1.6, HOME = 1.3
function stepPebbles({ pebbles }, dt) {
  if (pebbles.state === 'ready') return
  pebbles.time += dt
  if (pebbles.state === 'falls') {
    pebbles.marks = 1 + Math.floor(Math.min(pebbles.time, LANDS) / PEBBLES.each + 1e-6)
    if (pebbles.time < LANDS) return
    Object.assign(pebbles, { state: 'lies', time: 0 })
    return 'patter'
  }
  if (pebbles.state === 'lies' && pebbles.time > LIES) Object.assign(pebbles, { state: 'back', time: 0 })
  if (pebbles.state === 'back' && pebbles.time > HOME) pebbles.state = 'ready'
}
// 0 while the pebbles lie, 1 when they are up again.
export const broughtBack = ({ state, time }) => (state === 'ready' ? 1 : state === 'back' ? time / HOME : 0)

// The seconds that the box needs on the belt.
export const runTime = (set) => set / START + (THROW.run - set ** 2 / (2 * START)) / set
const ridden = (set, t) => (t < set / START ? (START * t * t) / 2 : set * t - set ** 2 / (2 * START))

function stepRun(thrower) {
  const { set, time, box } = thrower, t = time - runTime(set)
  thrower.belt = Math.min(THROW.run, ridden(set, time))
  thrower.v = Math.min(set, START * time)
  box.x = thrower.belt - THROW.run
  if (t < 0) return
  Object.assign(thrower, { state: 'flies', time: t })
  return stepFlight(thrower)
}
const GLANCE = 1.1, SPRING = 1.5
// How a box goes on that has come down to the rim `gap` metres from the middle of the bucket.
function goesOn(thrower, { at, shield, time }) {
  const { q, box, set } = thrower, gap = at - q.x, vy = -G * thrower.at
  if (shield) return Object.assign(box, { vx: -0.5, vy: vy * 0.7, spin: 0.8 }) && 'shield'
  Object.assign(box, { vx: set, vy: -G * time })
  if (Math.abs(gap) >= THROW.half + THROW.wall + HALF) return
  return Object.assign(box, { vx: Math.sign(gap) * GLANCE, vy: SPRING, spin: -Math.sign(gap) * 2.4 }) && 'rim'
}
function stepFlight(thrower) {
  const { q, set, box, time } = thrower, outcome = TASKS.throw.outcome(q, set), ends = outcome.shield ? outcome.at / set : outcome.time
  const t = Math.min(time, ends)
  Object.assign(box, { x: set * t, y: (-G * t * t) / 2 })
  if (time < ends) return
  thrower.at = ends
  if (TASKS.throw.wins(q, outcome)) {
    Object.assign(thrower, { state: 'caught', time: time - ends })
    return stepCaught(thrower, 0)
  }
  const event = goesOn(thrower, outcome)
  Object.assign(thrower, { state: 'astray', time: 0 })
  return event
}
const HOLDS = 0.55
function stepCaught(thrower, dt) {
  const { q, set, box, time } = thrower, outcome = TASKS.throw.outcome(q, set), falls = sinking(outcome), t = Math.min(time, falls)
  Object.assign(box, { x: Math.min(q.x + THROW.half - HALF, outcome.at + set * t), y: -q.h - G * outcome.time * t - (G * t * t) / 2 })
  if (time < falls) return
  const first = !thrower.caught
  thrower.caught += dt || 1e-6
  if (first) return 'boxed'
  if (thrower.caught > HOLDS) {
    thrower.state = 'done'
    return 'unlocks'
  }
}
// What a box strikes that has missed: the side of the bucket from without, the shield, the far wall of the pit.
function strike({ q, box }) {
  const { half, wall, tall, below, bank, size } = THROW, side = q.x - half - wall - HALF, back = q.x + SHIELD, far = bank - HALF
  if (box.vx <= 0) return
  const beside = box.y < -q.h && box.y + size > -q.h - tall
  const [at, name] = beside && box.x > side && box.x < q.x ? [side, 'rim'] : box.y + size > -q.h - below && box.x > back && box.x < back + 0.5 ? [back, 'shield'] : box.x > far ? [far, 'rim'] : []
  if (!name) return
  Object.assign(box, { x: at, vx: -0.12 * box.vx - 0.2, spin: 1.4 })
  return name
}
function stepAstray(thrower, dt) {
  const { box } = thrower
  box.vy -= G * dt
  box.x += box.vx * dt
  box.y += box.vy * dt - (G * dt * dt) / 2
  box.angle += box.spin * dt
  if (box.y > THROW.water) return strike(thrower)
  thrower.state = 'gone'
  return 'sinks'
}
// Speed and pull of the bridge that rolls itself out over the pit.
const ROLLS = 7, PULLS = 9
function stepBridge(thrower, dt) {
  if (thrower.state !== 'done' || thrower.bridge === 1) return
  thrower.rolls = Math.min(ROLLS, thrower.rolls + PULLS * dt)
  thrower.bridge = Math.min(1, thrower.bridge + (thrower.rolls * dt) / THROW.bank)
}
const PHASES = { runs: stepRun, flies: stepFlight, caught: stepCaught, astray: stepAstray }
// One step with the crank at `set`. Returns what has happened: 'patter' when both pebbles strike the ground, 'boxed' when the box
// lies in the bucket, then 'unlocks'; 'rim' or 'shield' when it strikes them, 'sinks' in the water.
export function stepThrow(thrower, set, dt) {
  const events = [stepPebbles(thrower, dt)], turns = ['ready', 'runs'].includes(thrower.state)
  thrower.drive = towards(thrower.drive, turns ? set : 0, 9 * dt)
  thrower.wheel += thrower.drive * dt
  thrower.time += dt
  if (!turns) {
    thrower.v = Math.max(0, thrower.v - SLOWS * dt)
    thrower.belt += thrower.v * dt
  }
  stepBridge(thrower, dt)
  events.push(PHASES[thrower.state]?.(thrower, dt))
  return events.filter(Boolean)
}
// The bridge is a roll of logs on the far bank. For the feet it is a plank that comes out of that bank, level with the ground.
export const bridgePose = ({ bridge }) => ({ x: THROW.edge + THROW.bank * (1.5 - bridge), y: UPPER - THROW.thick / 2 })
// Whether the night is decided: the box has come down to the rim, or has struck the shield.
export const isDecided = ({ state }) => !['ready', 'runs', 'flies'].includes(state)
