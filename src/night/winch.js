import { BUFFER, winch as TASK } from './tasks/winch.js'
import { G, towards } from './units.js'
import { AT } from './way.js'

// A winch pulls a cabin up a shaft with an even force until a clock strikes. In that moment two catches shoot out of the posts.
// All places are metres from the middle of the shaft, all heights are counted from the floor of the cabin at rest.
export const WINCH = {
  x: AT.winch + 10.8, half: 0.88, h: 0.12, roof: 1.55, bank: 3.2,
  crank: -4, drum: -2.55, cord: 0.3,
  // How far from the middle of the cabin the hero may stand to be taken up by it once the way is open.
  room: 0.5,
  // Nearer to a wall than this nobody rides.
  stand: 0.6,
  // The board from the shaft to the bank.
  sill: { x0: 0.93, x1: 1.2, h: 0.07 },
  // The catches show themselves for so many seconds when there is nothing to hold.
  snap: 0.45,
}
// The brake lets a cabin down that no catch has got, a counterweight takes a caught one to the bank, m/s.
const DOWN = 0.9, UP = 0.85, SPEEDING = 1.2
// The sack takes the speed of the cabin away with so many m/s².
const SOFT = 35
// The springs under the catches: a blow of 2.3 m/s moves them by about 0.3 m.
const SPRING = 2.9
// Seconds from the catch until the counterweight begins to draw.
const REST = 1.5

// `s` is how high the floor is, `mark` how high it was at the stroke, `held` the way that the springs of the catches have given.
export function createWinch({ q, set, outcome }) {
  const winch = { q, set, state: 'waits', time: 0, s: 0, v: 0, mark: null, held: 0, buffered: false, since: 0, tired: false }
  return outcome ? Object.assign(winch, { state: 'open', mark: outcome.at, time: q.T }) : winch
}
export const cabinSeat = ({ s }, floor) => ({ x: WINCH.x, y: floor + s - WINCH.h / 2 })

export function startWinch(winch, set) {
  if (winch.state !== 'waits') return false
  Object.assign(winch, { state: 'runs', set, time: 0 })
  return true
}
// Up with the last speed until gravity and the sack have taken it away; then the brake lets the cabin down.
function coast(winch, least, dt) {
  const over = winch.s > winch.q.h + BUFFER && winch.v > 0
  winch.v = winch.v > 0 ? Math.max(0, winch.v - (G + (over ? SOFT : 0)) * dt) : Math.max(-DOWN, winch.v - 2 * dt)
  winch.s = Math.max(least, winch.s + winch.v * dt)
  if (winch.s === least && winch.v < 0) winch.v = 0
}
// The ride under the pull of the winch: exact at every moment, whatever the steps of the world.
function pullUp(winch, dt) {
  const { q, set, time } = winch, { a, law, buffer } = TASK.outcome(q, set), top = q.h + BUFFER
  if (!buffer || (a * time ** 2) / 2 < top) return Object.assign(winch, { s: Math.min(law, (a * time ** 2) / 2), v: a * time })
  if (winch.buffered) return coast(winch, top, dt)
  Object.assign(winch, { buffered: true, s: top, v: Math.sqrt(2 * a * top) })
  return 'sack'
}
// Once the way is open the cabin goes between the ground and the bank. `wanted` is where it has to be: 0 or the height of the bank, null
// where it must not move.
function ferry(winch, { wanted }, dt) {
  const goal = wanted ?? winch.s, way = goal - winch.s
  const fast = Math.min(UP, Math.abs(winch.v) + SPEEDING * dt, 0.12 + Math.sqrt(2 * SPEEDING * Math.abs(way)))
  winch.v = way ? Math.sign(way) * fast : 0
  winch.s = towards(winch.s, goal, fast * dt)
  return way && winch.s === goal ? ['docks'] : []
}
// Returns what has happened: 'sack' when the cabin meets it, 'stroke' when the clock strikes, 'counter' when the counterweight
// begins to draw and 'docks' when the cabin has come to the end of its way.
export function stepWinch(winch, call, dt) {
  const { q } = winch, events = []
  if (winch.state === 'waits') return events
  if (winch.state === 'open') return ferry(winch, call, dt)
  winch.time += dt
  if (winch.state === 'runs') {
    if (winch.time < q.T) return pullUp(winch, dt) === 'sack' ? ['sack'] : events
    const { at, a } = TASK.outcome(q, winch.set)
    if (!winch.buffered) Object.assign(winch, { s: at, v: a * q.T })
    Object.assign(winch, { mark: at, state: TASK.wins(q, { at }) ? 'caught' : 'missed' })
    return ['stroke']
  }
  const t = (winch.since = winch.time - q.T)
  if (winch.state === 'missed') {
    if (winch.mark || winch.v) coast(winch, 0, dt)
    return events
  }
  if (winch.state === 'caught') {
    const { a } = TASK.outcome(q, winch.set), fade = Math.exp(-SPRING * t)
    winch.held = a * q.T * t * fade
    Object.assign(winch, { s: winch.mark + winch.held, v: a * q.T * fade * (1 - SPRING * t) })
    if (t > REST) Object.assign(winch, { state: 'rises', v: 0 })
    return t > REST ? ['counter'] : events
  }
  const docked = ferry(winch, { wanted: WINCH.bank }, dt)
  if (docked.length || winch.s === WINCH.bank) Object.assign(winch, { state: 'open', v: 0, tired: true })
  return docked
}
