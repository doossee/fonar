import { G, towards } from './units.js'
import { AT } from './way.js'

// The experiment of the drum: two balls on long strings meet at the lowest point, each with 1 m/s, and part as fast as they have
// met. First both have 1 kg, then the left one 3 kg, and so on by turns. What is drawn aside so far has 1 m/s below.
// Places are metres along the arc from where the balls touch.
export const BALLS = { x: AT.drum + 3.6, long: 2, low: 0.5, speed: 1, left: [1, 3], right: 1, post: 1.4 }
const RATE = Math.sqrt(G / BALLS.long), QUARTER = Math.PI / 2 / RATE
export const ASIDE = BALLS.speed / RATE
// So long the balls are changed and drawn aside, and so long they are held before they can be sent off again.
const SETS = 1.1, HELD = 0.8

// The speeds after an elastic blow, to the right.
export const bounce = (m, u, n, w) => [((m - n) * u + 2 * n * w) / (m + n), ((n - m) * w + 2 * m * u) / (m + n)]
export const partsWith = (heavy) => bounce(BALLS.left[heavy], BALLS.speed, BALLS.right, -BALLS.speed)

// `state`: held, sets, swings, apart. `heavy` tells which of the two left balls hangs there, `changed` how far it has come over, 0 to 1.
// `seen` are the blows that have been watched.
export const createBalls = () => ({ state: 'held', time: HELD, heavy: 0, changed: 1, a: -ASIDE, b: ASIDE, u: 0, v: 0, from: [-ASIDE, ASIDE], seen: [] })
export function trySwing(balls) {
  if (balls.state !== 'held' || balls.time < HELD) return false
  const again = balls.seen.length > 0
  Object.assign(balls, { time: 0, state: again ? 'sets' : 'swings', from: [balls.a, balls.b] })
  if (again) Object.assign(balls, { heavy: 1 - balls.heavy, changed: 0 })
  return true
}
function swing(balls) {
  const { time, heavy } = balls, angle = RATE * time
  if (time < QUARTER) {
    const a = -ASIDE * Math.cos(angle), u = BALLS.speed * Math.sin(angle)
    return Object.assign(balls, { a, b: -a, u, v: -u })
  }
  const [u, v] = partsWith(heavy), s = Math.sin(angle - Math.PI / 2), c = Math.cos(angle - Math.PI / 2)
  Object.assign(balls, { a: u * s / RATE, b: v * s / RATE, u: u * c, v: v * c })
}
// Returns what happens: `clicks` when they meet, `cords` when the cords hold them at the ends of their ways.
export function stepBalls(balls, dt) {
  const events = [], { state, time: before } = balls
  balls.time += dt
  if (state === 'sets') {
    const share = Math.min(1, balls.time / SETS), s = share * share * (3 - 2 * share), [a, b] = balls.from
    Object.assign(balls, { a: a + (-ASIDE - a) * s, b: b + (ASIDE - b) * s, changed: towards(balls.changed, 1, dt / SETS), u: 0, v: 0 })
    if (share < 1) return events
    Object.assign(balls, { state: 'swings', time: balls.time - SETS, changed: 1 })
    events.push('sent')
  }
  if (balls.state !== 'swings') return events
  const met = state === 'swings' && before >= QUARTER
  if (!met && balls.time >= QUARTER) {
    balls.seen = [...new Set([...balls.seen, balls.heavy])]
    events.push('clicks')
  }
  const ends = balls.time >= 2 * QUARTER
  if (ends) balls.time = 2 * QUARTER
  swing(balls)
  if (!ends) return events
  Object.assign(balls, { state: 'held', time: 0, u: 0, v: 0 })
  return [...events, 'cords']
}
export const hasMet = ({ state, time }) => state === 'held' || (state === 'swings' && time >= QUARTER)
