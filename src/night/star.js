import { G, towards } from './units.js'
import { AT } from './way.js'
import { star as TASK, strengthOf } from './tasks/star.js'

// A stone that has fallen from the sky hangs in a deep pit. Its weight was taken long ago, its mass was not, so it pulls
// everything: at a distance r with `gm` : r² m/s². On both sides of it an icy iron pole hangs over the pit, with a blue ring at
// its lower end, level with the star. The ring takes the weight of whoever slides out of it and gives it back to whoever
// comes to the pole again. All places are those of the middle of the hero seen from the middle of the star.
export const STAR = {
  // `gm` is that of a usual night: roots, ice and stones have grown with it. What moves has the strength of its own night.
  x: AT.star + 10, y: 2.22, gm: 80, size: 0.45,
  // How far from the star somebody on a pole is, and the way between two hands on the pole.
  far: 4, step: 0.25,
  // How far the sides of the pit are, how far down nobody comes back and from where on it is too dark to be seen, and where one
  // stands on the bank.
  wall: 4.9, deep: 10, dark: 7, bank: 5.25,
  // On the left bank stand the counting frame of the sling and the mast with the crank.
  beads: -8.5, crank: -5.75,
  // Where the cord of the step hangs, from the pole towards the star and up from the step.
  cord: { x: 0.17, y: 0.31 },
}
const BODY = { half: 0.35, radius: 0.22 }
const CLIMB = 1.05, TUGS = 0.3, GRAB = 0.34, HOP = 0.42, STEPS = 8, SPREAD = 0.55, FADE = 0.45, LOWEST = 0.25, SHUTS = 0.5

// `state`: free, grab, hold, tug, slide, flight, catch, hop, and gone when there is no way back. `side` is the pole, -1 or 1.
// The hands hold the pole at places that lie `STAR.step` apart: `base` is the lowest one, `mark` counts them, `rest` is the one at which
// the hero stays, or null on a pole without a step. `seat` is the height of the step, `fold` how far it has folded down, 0 to 1.
// `glow` is the part of the wire between the rings along which the weight shines, from -1 to 1 like the sides.
// `way` marks the place in the flight every tenth of a second. `known` tells that the rounds of the pebble have been timed.
export const createStar = ({ q, set } = { q: TASK.first[0], set: TASK.dial.from }) => ({
  q, gm: strengthOf(q), seat: set, fold: 0,
  state: 'free', side: -1, x: 0, y: 0, vx: 0, vy: 0, base: LOWEST, mark: 0, rest: null, time: 0, from: null, glow: null, flight: null, last: null,
  way: [], flare: 0, known: false,
})
export function pullOf(x, y, gm = STAR.gm) {
  const r = Math.hypot(x, y), k = -gm / r ** 3
  return { x: x * k, y: y * k }
}
// Whether a body that stands upright touches the star.
export const meetsStar = (x, y) => Math.hypot(x, Math.max(0, Math.abs(y) - BODY.half)) < STAR.size + BODY.radius

const heightOf = ({ base, mark }) => base + mark * STAR.step
// Lays the places of the hands on the pole so that one of them is at the height `y`.
function handsTo(star, y) {
  const mark = Math.max(0, Math.floor((y - LOWEST) / STAR.step + 1e-6))
  Object.assign(star, { mark, base: y - mark * STAR.step })
}
// The hero takes hold of the pole on the given side, from a place on the bank or in a jump, and climbs onto the step.
export function takePole(star, side, x, y) {
  handsTo(star, star.seat)
  const rest = star.mark, mark = Math.max(0, Math.min(rest, Math.round((y - star.base) / STAR.step)))
  Object.assign(star, { state: 'grab', side, x, y, vx: 0, vy: 0, mark, rest, time: 0, from: { x, y } })
}
// Whoever comes too near falls into the light.
export function burn(star, x, y) {
  Object.assign(star, { state: 'gone', x, y, vx: 0, vy: 0, time: 0, last: { why: 'burns' } })
}
export const sits = (star) => star.state === 'hold' && star.mark === star.rest && star.y === heightOf(star)
// A hand draws the cord, and then the step folds down under whoever sits on it.
export function drawCord(star) {
  if (!sits(star)) return false
  Object.assign(star, { state: 'tug', time: 0, vx: 0, vy: 0, last: null })
  return true
}

// Where the hero is in the world, how fast they go and to which side they look.
export function seatByStar({ state, side, x, y, vx, vy }) {
  const flies = state === 'flight' || state === 'gone', face = flies ? (x < 0 ? 1 : -1) : state === 'hop' || state === 'free' ? side : -side
  return { p: { x: STAR.x + x, y: STAR.y + y }, v: { x: vx, y: vy }, face }
}

// Goes on a smooth curve from one place to another; `rise` is the height of its arc.
function alongCurve(star, to, whole, rise, dt) {
  star.time += dt
  const t = Math.min(1, star.time / whole), k = t * t * (3 - 2 * t), { from } = star
  const x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k + Math.sin(t * Math.PI) * rise
  Object.assign(star, { vx: (x - star.x) / dt, vy: (y - star.y) / dt, x, y })
  return t === 1
}
function hold(star, dir, dt) {
  const { side, rest } = star, down = dir === side
  if (down && star.y < star.base + 1e-3) {
    Object.assign(star, { state: 'hop', time: 0, from: { x: star.x, y: star.y } })
    return null
  }
  // Towards the bank one climbs down, hand under hand, and without an arrow up again to the step.
  if (down) star.mark = Math.max(0, Math.ceil((star.y - star.base - 1e-3) / STAR.step) - 1)
  else if (rest !== null) star.mark = rest
  const goal = heightOf(star), y = towards(star.y, goal, CLIMB * dt)
  Object.assign(star, { x: side * STAR.far, vx: 0, vy: (y - star.y) / dt, y })
  return null
}
// The little that the star adds to the slide is counted as lost on the ice: so it is as fast as a free fall.
function slide(star, dt) {
  if (star.vy === 0) star.from = { x: star.x, y: star.y }
  star.y += star.vy * dt - (G * dt * dt) / 2
  star.vy -= G * dt
  if (star.y > 0) return null
  const h = star.seat, v = Math.sqrt(2 * G * h)
  Object.assign(star, { state: 'flight', y: 0, vy: -v, time: 0, way: [[star.x, 0]], glow: { a: star.side, b: star.side } })
  star.flight = { h, v, side: star.side, across: null, ends: TASK.outcome(star.q, h).why }
  return 'taken'
}
// How the flight ends, if it does here: in the star, at the wall of the pit, in the deep, or at the other pole. What the law says of the
// height decides. Whoever has flown by the pole flies on round the star until the night is over, and no hand reaches a pole any more.
function endOf(star) {
  const { x, y, vy, flight } = star, out = Math.abs(x), { ends } = flight
  if (flight.across !== null) return null
  if (ends === 'burns') return meetsStar(x, y) || (y >= 0 && vy > 0) ? 'burns' : null
  if (ends === 'wall') return out > STAR.wall - BODY.radius ? 'hits' : y < -STAR.dark ? 'deep' : null
  if (Math.sign(x) === flight.side || y < 0 || vy <= 0) return null
  flight.across = out
  return ends === 'caught' ? 'caught' : 'flewby'
}
function fly(star, dt) {
  const part = dt / STEPS
  for (let i = 0; i < STEPS; i++) {
    const a = pullOf(star.x, star.y, star.gm)
    star.x += star.vx * part + (a.x * part * part) / 2
    star.y += star.vy * part + (a.y * part * part) / 2
    const b = pullOf(star.x, star.y, star.gm)
    star.vx += ((a.x + b.x) * part) / 2
    star.vy += ((a.y + b.y) * part) / 2
    const why = endOf(star)
    if (why) return finish(star, why)
  }
  star.time += dt
  if (!star.last && star.time >= star.way.length * 0.1 - 1e-6) star.way.push([star.x, star.y])
  return null
}
function finish(star, why) {
  star.last = { ...star.flight, why, time: star.time }
  if (why === 'caught') Object.assign(star, { state: 'catch', side: Math.sign(star.x) })
  else if (why !== 'flewby') Object.assign(star, { state: 'gone', time: 0 })
  return why
}
// The hands have the pole again and the weight is back: it stops the rise.
function hang(star, dt) {
  star.vx = (star.side * STAR.far - star.x) * 11
  star.x += star.vx * dt
  star.y += star.vy * dt - (G * dt * dt) / 2
  star.vy -= G * dt
  if (star.vy > 0) return null
  Object.assign(star, { state: 'hold', vy: 0, y: Math.max(LOWEST, star.y), rest: null })
  handsTo(star, star.y)
  return null
}
// Nobody comes back from here: into the light, or down along the wall of the pit. At the wall the weight is back and the star is out of the
// reckoning: a limp body that fell past it once more would be thrown about.
function vanish(star, dt) {
  star.time += dt
  if (star.last.why === 'burns') {
    star.flare = Math.min(1, star.flare + dt / FADE)
    const k = Math.exp(-7 * dt)
    Object.assign(star, { x: star.x * k, y: star.y * k, vx: 0, vy: 0 })
    return null
  }
  const edge = STAR.wall - BODY.radius
  star.vy -= G * dt
  if (Math.abs(star.x) > edge - 1e-3 && star.vx * star.x > 0) Object.assign(star, { vx: star.vx * -0.25, vy: star.vy * 0.45 })
  star.x = Math.max(-edge, Math.min(edge, star.x + star.vx * dt))
  // The fall ends in the dark, for the night has to be over before the bottom comes.
  star.y = Math.max(0.3 - STAR.deep, star.y + star.vy * dt)
  return null
}
// The weight runs along the wire: first it fills it, then it drains to the pole at which the hero is.
function runGlow(star, dt) {
  const { glow } = star, step = (2 * dt) / SPREAD
  if (!glow) return
  if (star.state === 'flight') glow.b = towards(glow.b, -glow.a, step)
  else if (star.state !== 'gone') {
    glow.a = towards(glow.a, star.side, step)
    glow.b = towards(glow.b, star.side, step)
    if (glow.a === glow.b) star.glow = null
  }
}
// `dir` is the arrow that is held. Returns `slide` when the step folds, `taken` when the ring takes the weight, `caught` when the hands are on a pole again, `burns`,
// `hits`, `deep` or `flewby` when the flight has failed, `held` when the pole is taken, `off` on the bank.
export function stepStar(star, dir, dt) {
  runGlow(star, dt)
  const { side } = star
  if (star.fold) star.fold = Math.min(1, star.fold + dt / SHUTS)
  if (star.state === 'grab') {
    if (!alongCurve(star, { x: side * STAR.far, y: heightOf(star) }, GRAB, 0.05, dt)) return null
    star.state = 'hold'
    return 'held'
  }
  if (star.state === 'hold') return hold(star, dir, dt)
  if (star.state === 'tug') {
    star.time += dt
    if (star.time < TUGS) return null
    Object.assign(star, { state: 'slide', fold: 1e-3 })
    return 'slide'
  }
  if (star.state === 'slide') return slide(star, dt)
  if (star.state === 'flight') return fly(star, dt)
  if (star.state === 'catch') return hang(star, dt)
  if (star.state === 'gone') return vanish(star, dt)
  if (star.state === 'hop' && alongCurve(star, { x: side * STAR.bank, y: LOWEST }, HOP, 0.14, dt)) {
    star.state = 'free'
    return 'off'
  }
  return null
}
