import { G, towards } from './units.js'

// A stone that has fallen from the sky hangs in a deep pit. Its weight was taken long ago, its mass was not, so it pulls
// everything: at a distance r with `gm` : r² m/s². On both sides of it an icy iron pole hangs over the pit, with a blue ring at
// its lower end, level with the star. The ring takes the weight of whoever slides out of it and gives it back to whoever
// comes to the pole again. All places are those of the middle of the hero seen from the middle of the star.
export const STAR = {
  x: 148.3, y: 2.22, gm: 80, size: 0.45,
  // A pebble goes round the star so far from it.
  pebble: 2,
  // How far from the star somebody on a pole is, the way between two marks on the pole and the number of the marks.
  far: 4, step: 0.25, marks: 8,
  // So far to the side the hands still catch a pole.
  reach: 0.6,
  // How far the sides of the pit are, how far down nobody comes back, and where one stands on the bank.
  wall: 4.9, deep: 10, bank: 5.25,
}
const BODY = { half: 0.35, radius: 0.22 }
const CLIMB = 1.05, GRAB = 0.34, HOP = 0.42, STEPS = 8, SPREAD = 0.55, FADE = 0.45

// `state`: free, grab, hold, slide, flight, catch, hop, and gone when there is no way back. `side` is the pole, -1 or 1.
// `glow` is the part of the wire between the rings along which the weight shines, from -1 to 1 like the sides.
// `opens` tells that the hands are about to let go. `way` marks the place in the flight every tenth of a second, `known` tells that a
// flight has shown how strong the star pulls at the poles.
export const createStar = () => ({
  state: 'free', side: -1, x: 0, y: 0, vx: 0, vy: 0, mark: 1, time: 0, from: null, glow: null, flight: null, last: null, way: [], flare: 0,
  opens: false, known: false,
})
export function pullOf(x, y) {
  const r = Math.hypot(x, y), k = -STAR.gm / r ** 3
  return { x: x * k, y: y * k }
}
// The speed that leads round the star in a circle.
export const roundSpeed = (r) => Math.sqrt(STAR.gm / r)
// Whether a body that stands upright touches the star.
export const meetsStar = (x, y) => Math.hypot(x, Math.max(0, Math.abs(y) - BODY.half)) < STAR.size + BODY.radius

// The hero takes hold of the pole on the given side, from a place on the bank or in a jump.
export function takePole(star, side, x, y) {
  const mark = Math.max(1, Math.min(STAR.marks, Math.round(y / STAR.step)))
  Object.assign(star, { state: 'grab', side, x, y, vx: 0, vy: 0, mark, time: 0, from: { x, y } })
}
// Whoever comes too near falls into the light.
export function burn(star, x, y) {
  Object.assign(star, { state: 'gone', x, y, vx: 0, vy: 0, last: { why: 'burns' } })
}
export function climb(star) {
  if (star.state !== 'hold' || star.opens || star.mark === STAR.marks) return false
  star.mark++
  return true
}
// The hands open at the mark to which the hero climbs, so that every slide begins at a height that can be read.
export function letGo(star) {
  star.opens = true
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
  const { side, opens } = star, down = dir === side && !opens
  if (down && star.y < STAR.step + 1e-3) {
    Object.assign(star, { state: 'hop', time: 0, from: { x: star.x, y: star.y } })
    return null
  }
  // Towards the bank one climbs down, from mark to mark.
  if (down) star.mark = Math.max(1, Math.ceil((star.y - 1e-3) / STAR.step) - 1)
  const goal = star.mark * STAR.step, y = towards(star.y, goal, CLIMB * dt)
  Object.assign(star, { x: side * STAR.far, vx: 0, vy: (y - star.y) / dt, y })
  if (!opens || y !== goal) return null
  Object.assign(star, { state: 'slide', opens: false, vy: 0 })
  return 'slide'
}
// The little that the star adds to the slide is counted as lost on the ice: so it is as fast as a free fall.
function slide(star, dt) {
  if (star.vy === 0) star.from = { x: star.x, y: star.y }
  star.y += star.vy * dt - (G * dt * dt) / 2
  star.vy -= G * dt
  if (star.y > 0) return null
  const h = star.from.y, v = Math.sqrt(2 * G * h)
  Object.assign(star, { state: 'flight', known: true, y: 0, vy: -v, time: 0, way: [[star.x, 0]], glow: { a: star.side, b: star.side } })
  star.flight = { h, v, side: star.side, across: null }
  return 'taken'
}
// How the flight ends, if it does here: the star, the wall of the pit, the deep, or one of the poles.
function endOf(star) {
  const { x, y, vy, flight } = star, out = Math.abs(x), side = Math.sign(x)
  if (meetsStar(x, y)) return 'burns'
  if (out > STAR.wall - BODY.radius && y < STAR.step) return 'hits'
  if (y < -STAR.deep) return 'deep'
  const other = side !== flight.side
  if (other && flight.across === null && y >= 0 && vy > 0) {
    flight.across = out
    if (Math.abs(out - STAR.far) < STAR.reach) return 'caught'
  }
  return !other && flight.across !== null && vy < 0 && y > 0.3 && y < 1.1 && Math.abs(out - STAR.far) < STAR.reach / 2 ? 'back' : null
}
function fly(star, dt) {
  const part = dt / STEPS
  for (let i = 0; i < STEPS; i++) {
    const a = pullOf(star.x, star.y)
    star.x += star.vx * part + (a.x * part * part) / 2
    star.y += star.vy * part + (a.y * part * part) / 2
    const b = pullOf(star.x, star.y)
    star.vx += ((a.x + b.x) * part) / 2
    star.vy += ((a.y + b.y) * part) / 2
    const why = endOf(star)
    if (why) return finish(star, why)
  }
  star.time += dt
  if (star.time >= star.way.length * 0.1 - 1e-6) star.way.push([star.x, star.y])
  return null
}
function finish(star, why) {
  star.last = { ...star.flight, why, time: star.time }
  if (why === 'caught' || why === 'back')
    Object.assign(star, { state: 'catch', side: Math.sign(star.x), slows: star.vy < 0 ? star.vy ** 2 / (2 * (star.y - STAR.step)) : -G })
  else star.state = 'gone'
  return why === 'back' ? 'caught' : why
}
// The hands have the pole again and the weight is back: it stops the rise; whoever comes from above brakes.
function hang(star, dt) {
  star.vx = (star.side * STAR.far - star.x) * 11
  star.x += star.vx * dt
  star.y += star.vy * dt + (star.slows * dt * dt) / 2
  const rises = star.slows < 0, before = star.vy
  star.vy += star.slows * dt
  if (before * star.vy > 0 && (rises || star.y > STAR.step)) return null
  Object.assign(star, { state: 'hold', vy: 0, y: Math.max(STAR.step, star.y) })
  star.mark = Math.max(1, Math.min(STAR.marks, Math.round(star.y / STAR.step)))
  return null
}
// Nobody comes back from here: into the light, or down along the wall of the pit.
function vanish(star, dt) {
  if (star.last.why === 'burns') {
    star.flare = Math.min(1, star.flare + dt / FADE)
    const k = Math.exp(-7 * dt)
    Object.assign(star, { x: star.x * k, y: star.y * k, vx: 0, vy: 0 })
    return null
  }
  const a = pullOf(star.x, star.y), edge = STAR.wall - BODY.radius
  star.vx += a.x * dt
  star.vy += a.y * dt
  if (star.last.why === 'hits' && Math.abs(star.x) > edge - 1e-3 && star.vx * star.x > 0) Object.assign(star, { vx: star.vx * -0.25, vy: star.vy * 0.45 })
  star.x = Math.max(-edge, Math.min(edge, star.x + star.vx * dt))
  star.y += star.vy * dt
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
// `dir` is the arrow that is held. Returns `slide` when the hands open, `taken` when the ring takes the weight, `caught` when the
// hands are on a pole again, `burns`, `hits` or `deep` when the flight has failed, `held` when the pole is taken, `off` on the bank.
export function stepStar(star, dir, dt) {
  runGlow(star, dt)
  const { side } = star
  if (star.state === 'grab') {
    if (!alongCurve(star, { x: side * STAR.far, y: star.mark * STAR.step }, GRAB, 0.05, dt)) return null
    star.state = 'hold'
    return 'held'
  }
  if (star.state === 'hold') return hold(star, dir, dt)
  if (star.state === 'slide') return slide(star, dt)
  if (star.state === 'flight') return fly(star, dt)
  if (star.state === 'catch') return hang(star, dt)
  if (star.state === 'gone') return vanish(star, dt)
  if (star.state === 'hop' && alongCurve(star, { x: side * STAR.bank, y: STAR.step }, HOP, 0.14, dt)) {
    star.state = 'free'
    return 'off'
  }
  return null
}
