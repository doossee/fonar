import { TAU } from './units.js'
import { AT } from './way.js'

// The experiment: a small wheel with a wet rag on its rim and a scoop on spring scales. It runs up, goes round at 2 m/s and stops with
// the scoop at the lowest point. Angles go against the clock from there.
export const TRIAL = { x: AT.wheel + 2.9, y: 1.2, r: 0.4, v: 2, mass: 1 }
const TAUGHT_G = 9.8, W = TRIAL.v / TRIAL.r, RISE = 0.6, ROUNDS = 5
const SOFT = (W * RISE) / 2, EVEN = (ROUNDS * TAU - 2 * SOFT) / W, ALL = RISE * 2 + EVEN
// A drop flies off every sixth of a round, and those of the last whole round leave a mark.
const EACH = TAU / 6, FIRST = Math.ceil(SOFT / EACH), LAST = FIRST + Math.floor((EVEN * W) / EACH) - 1
const restForce = TRIAL.mass * TAUGHT_G

export const createTrial = () => ({ state: 'ready', time: 0, angle: 0, speed: 0, drops: 0, flying: [], marks: [], force: restForce, most: restForce })
export function turnTrial(trial) {
  if (trial.state !== 'ready') return false
  Object.assign(trial, createTrial(), { state: 'turns' })
  return true
}
function motionAt(t) {
  if (t < RISE) return [(W / RISE) * t, ((W / RISE) * t * t) / 2]
  if (t < RISE + EVEN) return [W, SOFT + W * (t - RISE)]
  const left = Math.max(0, ALL - t)
  return [(W / RISE) * left, ROUNDS * TAU - ((W / RISE) * left * left) / 2]
}
// Where the rag is: on the rim, on the other side of the scoop. `way` is the direction in which it goes there.
export const ragAt = (angle) => {
  const a = angle + Math.PI, r = TRIAL.r + 0.07
  return { x: r * Math.sin(a), y: -r * Math.cos(a), way: [Math.cos(a), Math.sin(a)] }
}
export function stepTrial(trial, dt) {
  const events = []
  for (const drop of trial.flying) {
    drop.vy -= TAUGHT_G * dt
    drop.x += drop.vx * dt
    drop.y += drop.vy * dt
  }
  trial.flying = trial.flying.filter(({ y }) => y > -TRIAL.y)
  if (trial.state === 'ready') return events
  trial.time += dt
  const [speed, angle] = motionAt(trial.time)
  Object.assign(trial, { speed, angle, force: TRIAL.mass * (TAUGHT_G * Math.cos(angle) + speed ** 2 * TRIAL.r) })
  if (speed === W) trial.most = Math.max(trial.most, Math.round(trial.force * 10) / 10)
  while ((FIRST + trial.drops) * EACH <= angle && FIRST + trial.drops <= LAST) {
    const n = FIRST + trial.drops++, { x, y, way } = ragAt(n * EACH), drop = { x, y, vx: way[0] * TRIAL.v, vy: way[1] * TRIAL.v }
    trial.flying.push(drop)
    if (n > LAST - 6) trial.marks.push({ x, y, way })
    events.push('drip')
  }
  if (trial.time < ALL) return events
  Object.assign(trial, { state: 'ready', time: 0, angle: 0, speed: 0, force: restForce })
  return [...events, 'rests']
}
