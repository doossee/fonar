import { TAU } from './units.js'
import { STAR, pullOf } from './star.js'
import { ROUNDS, strengthOf } from './tasks/star.js'

// The experiment at the star. A sling hangs on the wire right above the star, `q.r` metres from its middle, and a small blue ring on it takes
// the weight of what flies through. It shoots three times to the side: too slowly, too fast and right. The third pebble goes round for ever,
// clockwise, and every time it comes through the ring it pushes a bead of the counting frame on the bank. All places are seen from the star.
const SHOTS = [0.45, 1.5]
// How long the band is drawn, how long the picture stays empty between two shots, and how long a pebble that has gone can be seen fading.
const DRAWS = 0.4, PAUSE = [0.25, 0.9], FLASH = 0.7, STEPS = 8
const LOST = 9, BANK = -0.32

// `shots` are the pebbles that were too slow or too fast: { x, y, vx, vy, way, end }, `end` is burns or gone. `drawn` tells how far the band is
// drawn, 0 to 1. `round` is the time since the third pebble has left the sling, or null. `from` is when the clock was started, `beads` how
// many rounds it has seen, `known` that it has seen all of them once.
export const createPebble = ({ q, outcome }) => ({
  q, state: outcome ? 'round' : 'ready', time: 0, drawn: 0, shots: [], round: outcome ? 0 : null, from: null, beads: 0, known: !!outcome, flash: 0,
})
export const roundTime = ({ t }) => t / ROUNDS
export const pebbleAt = ({ q, round }) => {
  const a = TAU / 4 - (TAU * round) / roundTime(q)
  return { a, x: Math.cos(a) * q.r, y: Math.sin(a) * q.r }
}
// What the clock shows, in seconds, or null before it has been started.
export const clockOf = ({ q, round, from, beads, known }) => (from === null ? (known ? q.t : null) : beads === ROUNDS ? q.t : round - from)
export const counts = ({ from, beads }) => from !== null && beads < ROUNDS

// Whether a press does something here now: the first shoots, a later one starts the clock again as soon as the pebble comes by.
export const isIdle = (pebble) => pebble.state === 'ready' || (pebble.state === 'round' && pebble.known && !counts(pebble))
export function shoot(pebble) {
  if (!isIdle(pebble)) return false
  if (pebble.state === 'ready') Object.assign(pebble, { state: 'draws', time: 0 })
  else Object.assign(pebble, { state: 'waits', from: null, beads: 0 })
  return true
}

function fly(shot, gm, dt) {
  const part = dt / STEPS
  for (let i = 0; i < STEPS; i++) {
    const a = pullOf(shot.x, shot.y, gm)
    shot.vx += (a.x * part) / 2
    shot.vy += (a.y * part) / 2
    shot.x += shot.vx * part
    shot.y += shot.vy * part
    const b = pullOf(shot.x, shot.y, gm)
    shot.vx += (b.x * part) / 2
    shot.vy += (b.y * part) / 2
    if (Math.hypot(shot.x, shot.y) < STAR.size) return 'burns'
    if (Math.hypot(shot.x, shot.y) > LOST || (Math.abs(shot.x) > STAR.wall && shot.y < BANK)) return 'gone'
  }
  shot.age += dt
  if (shot.age >= shot.way.length * 0.04) shot.way.push([shot.x, shot.y])
  return null
}
function release(pebble) {
  const { q, shots } = pebble, share = SHOTS[shots.length]
  pebble.drawn = 0
  if (!share) return Object.assign(pebble, { state: 'round', round: 0, from: 0, beads: 0 })
  shots.push({ x: 0, y: q.r, vx: share * Math.sqrt(strengthOf(q) / q.r), vy: 0, age: 0, way: [[0, q.r]], end: null })
  Object.assign(pebble, { state: 'flies', time: 0 })
}
// Returns what has happened: `shot` when the band snaps, `flash` and `chips` at the end of the first two, `bead`, and `counted` at the last bead.
export function stepPebble(pebble, dt) {
  const { q, state } = pebble, events = []
  pebble.flash = Math.max(0, pebble.flash - dt / FLASH)
  if (state === 'draws') {
    pebble.time += dt
    pebble.drawn = Math.min(1, pebble.time / DRAWS)
    if (pebble.time >= DRAWS) {
      release(pebble)
      events.push('shot')
    }
  } else if (state === 'flies') {
    const shot = pebble.shots.at(-1)
    if (!shot.end) {
      shot.end = fly(shot, strengthOf(q), dt)
      if (shot.end) pebble.time = 0
      if (shot.end === 'burns') pebble.flash = 1
      if (shot.end) events.push(shot.end === 'burns' ? 'flash' : 'chips')
    }
    if (shot.end || pebble.shots.length > 1) {
      pebble.time += dt
      if (pebble.time > PAUSE[pebble.shots.length - 1]) Object.assign(pebble, { state: 'draws', time: 0 })
    }
  }
  if (pebble.round === null || events.includes('shot')) return events
  const before = Math.floor(pebble.round / roundTime(q) + 1e-9)
  pebble.round += dt
  const passes = Math.floor(pebble.round / roundTime(q) + 1e-9)
  if (passes === before) return events
  if (state === 'waits') Object.assign(pebble, { state: 'round', from: passes * roundTime(q) })
  else if (counts(pebble)) {
    pebble.beads++
    events.push(pebble.beads === ROUNDS ? 'counted' : 'bead')
    if (pebble.beads === ROUNDS) pebble.known = true
  }
  return events
}
