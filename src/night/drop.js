import { MARK, STONE } from './tasks/drop.js'
import { TASKS } from './tasks/index.js'
import { G } from './units.js'
import { AT } from './way.js'

// A weight hangs on a mast. A little wagon rolls to and fro behind the hero; when the cord has armed the peg, the wagon's next
// pass from the left touches it, and the weight falls. All places are metres from the mast, `ledge` is one of the world.
export const DROP = {
  x: AT.drop + 16, ledge: AT.drop,
  // The track: the wagon turns at `from` and `turn`; once it has touched the peg it rolls on to `end`.
  from: -9, turn: 1, end: 4.8,
  stone: -10.8, crank: -1.6, cord: 1.2, gate: 6,
  // The wagon: half of its length, and how high its hopper stands above the ground.
  half: 0.45, hopper: 0.6,
}
const WAY = DROP.turn - DROP.from
const GLANCE = 1.2
export const STONE_FALL = STONE.at(-1).way

// `peg` is where the peg is, so many metres before the mast. `known` tells that the player has seen how far the wagon rolls.
// The weight: `x` from the mast, `y` above the hopper. The stone: `way` is how far it has fallen.
export function createDrop({ q, set, outcome }) {
  const drop = {
    q, time: 0, peg: set, set: null, state: 'rolls', freed: null, pressed: false, known: false, wagon: { x: DROP.from, v: q.v },
    weight: { x: 0, y: q.h, state: 'hangs' }, stone: { state: 'ready', time: 0, way: 0, marks: 0 },
  }
  if (!outcome) return drop
  const wagon = { x: DROP.end, v: 0 }
  return Object.assign(drop, { set, state: 'done', known: true, pressed: true, wagon, weight: { x: wagon.x - outcome.at, y: 0, state: 'caught' } })
}
const phaseOf = ({ q, time }) => time % ((2 * WAY) / q.v)
function shuttle({ q, time }) {
  const way = q.v * phaseOf({ q, time })
  return way < WAY ? { x: DROP.from + way, v: q.v } : { x: DROP.turn - (way - WAY), v: -q.v }
}
export function armPeg(drop, set) {
  if (drop.state !== 'rolls') return false
  const cycle = (2 * WAY) / drop.q.v, first = (-set - DROP.from) / drop.q.v
  drop.freed = first + cycle * Math.max(0, Math.ceil((drop.time - first) / cycle))
  Object.assign(drop, { state: 'armed', set })
  return true
}
export function dropStone({ stone }) {
  if (stone.state !== 'ready') return false
  Object.assign(stone, { state: 'falls', time: 0, way: 0, marks: 0 })
  return true
}
const REST = 1.5
function stepStone({ stone }, dt) {
  if (stone.state === 'ready') return
  stone.time += dt
  if (stone.state === 'falls') {
    stone.way = Math.min(STONE_FALL, (G * stone.time ** 2) / 2)
    stone.marks = STONE.filter(({ way }) => stone.way >= way - 0.01).length
    if (stone.way < STONE_FALL) return
    Object.assign(stone, { state: 'lies', time: 0 })
    return 'thud'
  }
  if (stone.state === 'lies' && stone.time > REST) stone.state = 'rises'
  if (stone.state !== 'rises') return
  stone.way = Math.max(0, stone.way - 2 * dt)
  if (!stone.way) stone.state = 'ready'
}
// Where the weight is `t` seconds after it has come down to the level of the hopper beside its middle: past the wagon it falls
// on, from the rim it springs off to the side on which it has struck.
function astray({ q, set }, t) {
  const { at, time } = TASKS.drop.outcome(q, set), touches = Math.abs(at) < DROP.half
  const vx = !touches ? 0 : at > 0 ? -GLANCE : q.v + GLANCE, vy = touches ? GLANCE : -G * time
  const y = vy * t - (G * t * t) / 2, down = (vy + Math.sqrt(vy * vy + 2 * G * DROP.hopper)) / G
  return y > -DROP.hopper ? { x: vx * t, y, state: 'astray' } : { x: vx * down, y: -DROP.hopper, state: 'lies' }
}
// `watched` tells that somebody is there to see the wagon. Returns what has happened: 'freed', then 'down' at the moment that
// decides, 'strikes' when a missed weight reaches the ground, 'pressed' when the loaded wagon has reached the end, 'thud'.
export function stepDrop(drop, watched, dt) {
  const { q } = drop, events = [], stone = stepStone(drop, dt), before = phaseOf(drop)
  if (stone) events.push(stone)
  if (drop.state === 'done') return events
  drop.time += dt
  if (watched && before < MARK && phaseOf(drop) >= MARK) drop.known = true
  if (drop.state === 'armed' && drop.time >= drop.freed) {
    drop.state = 'falls'
    events.push('freed')
  }
  if (drop.state === 'rolls' || drop.state === 'armed') {
    drop.wagon = shuttle(drop)
    return events
  }
  const t = drop.time - drop.freed, { at, time } = TASKS.drop.outcome(q, drop.set), x = Math.min(DROP.end, q.v * t - drop.set)
  drop.wagon = { x, v: x < DROP.end ? q.v : 0 }
  if (drop.state === 'falls') {
    drop.weight = { x: 0, y: Math.max(0, q.h - (G * t * t) / 2), state: 'falls' }
    if (t < time) return events
    drop.state = TASKS.drop.wins(q, { at }) ? 'caught' : 'missed'
    events.push('down')
  }
  if (drop.state === 'caught') {
    drop.weight = { x: x - at, y: 0, state: 'caught' }
    if (drop.wagon.v) return events
    Object.assign(drop, { state: 'done', pressed: true })
    events.push('pressed')
  } else {
    const was = drop.weight.state
    drop.weight = astray(drop, t - time)
    if (drop.weight.state === 'lies' && was !== 'lies') events.push('strikes')
  }
  return events
}
