import { CHILD, TAUGHT_G } from './tasks/winch.js'
import { AT } from './way.js'

// The experiment beside the winch: a little lift with scales in its floor. It goes up by 2 m, rests and comes back, always in the same way:
// one second it speeds up by 1 m/s², one second it goes evenly, one second it brakes.
export const SCALES = { x: AT.winch + 4.7, half: 0.78, h: 0.1, rise: 2, room: 0.5 }
const RIDE = 3, REST = 1
const PARTS = ['speeds', 'even', 'brakes'], PULLS = [1, 0, -1]

export const createScales = () => ({ state: 'ready', time: 0, s: 0, v: 0, a: 0, part: null, reads: 0, seen: { up: [], down: [] } })
export const scalesSeat = ({ s }, floor) => ({ x: SCALES.x, y: floor + s - SCALES.h / 2 })
// With how many newtons the child presses on the scales while the lift gains `a` m/s in every second.
export const pressOf = (a) => Math.round(CHILD * (TAUGHT_G + a))
const READS = { up: PULLS.map(pressOf), down: PULLS.map((a) => pressOf(-a)) }

export function startScales(scales) {
  if (scales.state !== 'ready') return false
  Object.assign(scales, { state: 'up', time: 0, seen: { up: [], down: [] } })
  return true
}
// Where a lift is that has been going up for `t` seconds.
function rideOf(t) {
  if (t >= RIDE) return { s: SCALES.rise, v: 0, a: 0, part: null }
  const i = Math.floor(t), u = t - i, part = PARTS[i]
  return [{ s: (u * u) / 2, v: u }, { s: 0.5 + u, v: 1 }, { s: 1.5 + u - (u * u) / 2, v: 1 - u }].map((at) => ({ ...at, a: PULLS[i], part }))[i]
}
// `loaded` tells that the child stands on the scales. Returns 'top' and 'back' at the ends of the way.
export function stepScales(scales, loaded, dt) {
  const { state } = scales, way = state === 'down' ? -1 : 1
  if (state === 'ready') {
    scales.reads = loaded ? pressOf(0) : 0
    return null
  }
  scales.time += dt
  const { time } = scales, now = rideOf(time)
  if (state === 'rest') {
    if (time >= REST) Object.assign(scales, { state: 'down', time: 0 })
    return null
  }
  Object.assign(scales, { s: way > 0 ? now.s : SCALES.rise - now.s, v: way * now.v, a: way * now.a, part: now.part })
  scales.reads = pressOf(scales.a)
  if (now.part) scales.seen[state] = READS[state].slice(0, PARTS.indexOf(now.part) + 1)
  if (time < RIDE) return null
  Object.assign(scales, { state: way > 0 ? 'rest' : 'ready', time: 0 })
  return way > 0 ? 'top' : 'back'
}
