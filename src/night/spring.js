import { towards } from './units.js'
import { pushedApart } from './wagons.js'
import { AT } from './way.js'

// The experiment beside the track: a bench on which a pressed spring drives two little wagons apart. Each has 1 kg; every second time
// an iron of 1 kg more lies on the left one. When the right one touches its peg, both stop.
export const SPRING = {
  x: AT.push + 4.9, top: 1.22, half: 0.34, way: 2,
  // The middles of the two wagons while the spring is pressed between them.
  seat: 0.46,
}
const PUSH = { force: 4, arms: 0.25 }, REST = 1.6, HOME = 1.5
export const createSpring = () => ({ state: 'ready', loaded: false, iron: 0, time: 0, left: { s: 0, v: 0 }, right: { s: 0, v: 0 }, seen: [] })
export function releaseSpring(spring) {
  if (spring.state !== 'ready') return false
  Object.assign(spring, { state: 'rolls', time: 0 })
  return true
}
// Returns 'pegs' when both wagons stop and 'cocked' when the spring is pressed again.
export function stepSpring(spring, dt) {
  const { state, loaded } = spring
  if (state === 'ready') return null
  spring.time += dt
  if (state === 'rolls') {
    const [right, left] = pushedApart([1, loaded ? 2 : 1], PUSH, spring.time)
    if (right.s < SPRING.way) {
      Object.assign(spring, { left, right })
      return null
    }
    // Both ways are as the masses at every moment, so this is where the left one is when the peg is touched.
    const way = SPRING.way / (loaded ? 2 : 1), seen = { kg: loaded ? 2 : 1, left: way, right: SPRING.way }
    Object.assign(spring, { state: 'rests', time: 0, left: { s: way, v: 0 }, right: { s: SPRING.way, v: 0 }, seen: [...spring.seen.filter(({ kg }) => kg !== seen.kg), seen] })
    return 'pegs'
  }
  if (state === 'rests') {
    if (spring.time > REST) Object.assign(spring, { state: 'home', time: 0 })
    return null
  }
  for (const side of [spring.left, spring.right]) {
    const s = towards(side.s, 0, (SPRING.way / HOME) * dt)
    Object.assign(side, { v: (s - side.s) / dt, s })
  }
  if (spring.time < HOME + 0.1) return null
  Object.assign(spring, { state: 'ready', loaded: !loaded, left: { s: 0, v: 0 }, right: { s: 0, v: 0 } })
  return 'cocked'
}
