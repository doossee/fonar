import { G, towards } from './units.js'

// A drum hangs in a shaft, level with the banks, and iron weights can be hooked on under it. When the child on it stamps, its
// catches spring open and both fall. The drum meets the springs first and comes up again with the speed of the fall, while the
// child is still falling: so the child takes a blow from below. Both blows are elastic.
// All heights are those of the hide above the place where it is when the drum lies on the springs.
export const DRUM = {
  x: 159.95, low: 0.9, drop: 1, child: 35, mass: 35, weight: 35,
  // Where the weights hang under the drum, from its axis, in the order in which they are hooked on.
  hooks: [-0.19, 0.19, -0.52, 0.52],
  // Half the width of the drum and of the shaft, the height of the drum, and how far the floor is below the drum on the springs.
  half: 0.75, shaft: 0.95, tall: 0.62, under: 0.66,
  // The lever turns on a pin; with every weight its handle goes so far to the right.
  lever: 157.5, notch: 0.24,
  // How high the feet have to come for the hands to be at the bough, how far the hands reach, and the speed they still hold.
  bough: 4, reach: 0.25, grasp: 1.5,
  // The bough leads so far over the cliff.
  along: 1.35,
}
// The foot comes down on the hide at the end of the stamp.
export const STAMP = 0.34
// How long the blow lasts, and how fast the drum and its catches are let down.
export const BLOW = 0.12, LOWER = 1.8
// The drum waits so long for the lever. It is hauled up at RAISE m/s, and gains and loses its speed softly (m/s²), so that
// what lies on it does not stay behind in the air.
const PULL = 0.3, RAISE = 1, SOFT = 6
const STEP = 0.3, HOP = 0.55, CLICK = 0.6, REST = 0.55, WALK = 1.05
// How hard the bough stops whoever knocks against it (1/s²), and the share of their speed that it gives way with.
const STIFF = 450, GIVES = 0.4

// `state`: ready, down and wait while the weights are changed, up; with the child on it step, stamp, fall, blow, fly, hang, land.
// `y` is the height of the drum, `feet` that of the child; `dent` is how deep the hide is pressed in, `bend` how far the bough is
// knocked up. `past` is the speed at which the hands could not hold the bough, `marks` keeps the last flight with each number of weights.
export const createDrum = () => ({
  state: 'ready', y: DRUM.drop, v: 0, feet: DRUM.drop, vy: 0, x: 0, vx: 0, time: 0, from: 0, set: 0, count: 0, dent: 0, dentSpeed: 0,
  bend: 0, bendSpeed: 0, last: null, marks: [], slipped: false, past: 0,
})
export const massOf = (count) => DRUM.mass + DRUM.weight * count
export const fallSpeed = () => Math.sqrt(2 * G * DRUM.drop)
// The speeds after the blow, upwards: a drum of the mass M comes up with v, and the child m comes down with v.
export function blowOf(count) {
  const M = massOf(count), m = DRUM.child, v = fallSpeed()
  return { v, child: ((3 * M - m) / (M + m)) * v, drum: ((M - 3 * m) / (M + m)) * v }
}
export const riseOf = (count) => blowOf(count).child ** 2 / 2 / G

const nextSet = ({ set }) => (set + 1) % (DRUM.hooks.length + 1)
// How far from the pin the middle of the way is that the handle goes next.
export const handleOf = (drum) => ((drum.set + nextSet(drum) - DRUM.hooks.length) / 2) * DRUM.notch
// The next weight goes under the drum; after the last one they are all left below.
export function hookWeight(drum) {
  drum.set = nextSet(drum)
  if (drum.state !== 'wait') drum.state = 'down'
  drum.time = 0
}
// The child who stands at `x` from the axis steps to the middle and stamps.
export function stamp(drum, x) {
  Object.assign(drum, { state: 'step', time: 0, from: x, x, feet: drum.y, vy: 0, slipped: false, past: 0 })
}
// Whether the hands had the bough and have let go of it.
export function letGoBough(drum) {
  if (drum.state !== 'hang' || drum.x >= DRUM.half) return false
  Object.assign(drum, { state: 'fly', vy: 0, top: DRUM.bough, slipped: true })
  return true
}

// Where the child is on the drum, over it and at the bough. `tall` is how far the middle of the body is above the feet.
export const seatOnDrum = ({ state, x, vx, feet, vy }, tall) =>
  ({ p: { x: DRUM.x + x, y: DRUM.low + feet + tall }, v: { x: vx, y: vy }, face: state === 'hang' ? 1 : 0 })

// The hide is a tight spring that soon comes to rest.
function stepDent(drum, dt) {
  drum.dentSpeed += (-drum.dent * 900 - drum.dentSpeed * 22) * dt
  drum.dent += drum.dentSpeed * dt
}
// The bough swings on for a while.
function stepBend(drum, dt) {
  drum.bendSpeed += (-drum.bend * 270 - drum.bendSpeed * 7) * dt
  drum.bend += drum.bendSpeed * dt
}
// Moves the drum on its chains towards a height.
function winch(drum, to, fast, dt) {
  const near = Math.max(0, Math.min(drum.y, DRUM.drop - drum.y))
  drum.y = towards(drum.y, to, Math.min(fast, 0.1 + Math.sqrt(2 * SOFT * near)) * dt)
}
// The drum alone on its springs: it hops until its speed has gone.
function hopAlone(drum, dt) {
  if (drum.y === 0 && drum.v === 0) return null
  drum.v -= G * dt
  drum.y += drum.v * dt
  if (drum.y > 0) return null
  const hard = -drum.v
  drum.y = 0
  drum.v = hard > 0.8 ? hard * HOP : 0
  return hard > 1.2 ? 'thud' : null
}
function fall(drum, dt) {
  drum.v -= G * dt
  drum.y += drum.v * dt + (G * dt * dt) / 2
  Object.assign(drum, { feet: Math.max(0, drum.y), vy: drum.v })
  if (drum.y > 0) return null
  Object.assign(drum, { state: 'blow', y: 0, v: 0, feet: 0, time: 0 })
  return 'boom'
}
// The blow in slow curves for the eye: the springs give way a little, the feet press the hide in much deeper.
function blow(drum, dt) {
  const { v, child, drum: after } = blowOf(drum.count)
  drum.time += dt
  const s = Math.min(1, drum.time / BLOW), feet = BLOW * (-v * s * (1 - s) ** 2 + child * s * s * (s - 1))
  drum.vy = (feet - drum.feet) / dt
  Object.assign(drum, { feet, y: -0.055 * Math.sin(s * Math.PI) })
  drum.dent = Math.max(0, drum.y - feet)
  if (s < 1) return null
  Object.assign(drum, { state: 'fly', y: 0, v: after, feet: 0, vy: child, dentSpeed: -1.5, time: 0, top: 0 })
  return 'thrown'
}
function fly(drum, dt) {
  const thud = hopAlone(drum, dt), before = drum.feet
  drum.time += dt
  drum.feet += drum.vy * dt - (G * dt * dt) / 2
  drum.vy -= (G + (drum.past && drum.vy > 0 ? STIFF * (drum.feet - DRUM.bough) : 0)) * dt
  if (drum.vy > 0 || !drum.top) drum.top = Math.max(drum.top, drum.feet)
  if (!drum.slipped) {
    const near = Math.abs(drum.feet - DRUM.bough) < DRUM.reach
    if (near && Math.abs(drum.vy) < DRUM.grasp) return end(drum, 'hang')
    if (before < DRUM.bough && drum.feet >= DRUM.bough) {
      Object.assign(drum, { slipped: true, past: drum.vy, bendSpeed: drum.vy * GIVES })
      return 'slipped'
    }
  }
  if (drum.vy < 0 && drum.feet <= drum.y) return end(drum, 'land')
  return thud
}
function end(drum, state) {
  const height = state === 'hang' || drum.past ? DRUM.bough : Math.max(drum.top, 0), hit = -drum.vy
  drum.last = { count: drum.count, height, past: drum.past }
  if (drum.top) drum.marks[drum.count] = drum.last
  Object.assign(drum, { state, time: 0, vy: 0, past: 0 })
  if (state === 'hang') return 'bough'
  Object.assign(drum, { feet: drum.y, dentSpeed: Math.min(4.5, hit * 0.45) })
  return 'landed'
}
// Hand over hand along the bough; at its end the feet stand on the cliff.
function hang(drum, dir, dt) {
  hopAlone(drum, dt)
  const feet = towards(drum.feet, DRUM.bough, 1.2 * dt), x = Math.max(0, drum.x + dir * WALK * dt)
  Object.assign(drum, { vx: (x - drum.x) / dt, vy: (feet - drum.feet) / dt, x, feet })
  if (x < DRUM.along || feet < DRUM.bough) return null
  Object.assign(drum, { state: 'land', time: 0, vx: 0, vy: 0 })
  return 'over'
}
// `dir` is the arrow that is held. Returns `hooked` when the weights have been changed, `falls` when the catches open, `boom`
// when the drum meets the springs, `thrown` when the child leaves it, `slipped` when they knock against the bough too fast, `bough`
// when they hold it, `over` on the cliff, `landed` back on the drum, `thud` when the drum hops alone.
export function stepDrum(drum, dir, dt) {
  if (drum.state !== 'blow') stepDent(drum, dt)
  stepBend(drum, dt)
  drum.time += drum.state === 'fly' || drum.state === 'blow' ? 0 : dt
  if (drum.state === 'down') {
    if (drum.y === DRUM.drop && drum.time < PULL) return null
    winch(drum, 0, LOWER, dt)
    if (drum.y > 0) return null
    Object.assign(drum, { state: 'wait', time: 0, count: drum.set })
    return 'hooked'
  }
  if (drum.state === 'wait') {
    if (drum.count !== drum.set) {
      Object.assign(drum, { count: drum.set, time: 0 })
      return 'hooked'
    }
    if (drum.time > CLICK) drum.state = 'up'
    return null
  }
  if (drum.state === 'land') {
    const thud = hopAlone(drum, dt)
    if (drum.time > REST && drum.y === 0) drum.state = 'up'
    return thud
  }
  if (drum.state === 'up') {
    winch(drum, DRUM.drop, RAISE, dt)
    if (drum.y === DRUM.drop) drum.state = 'ready'
    return null
  }
  if (drum.state === 'step') {
    const t = Math.min(1, drum.time / STEP), x = drum.from * (1 - t * t * (3 - 2 * t))
    Object.assign(drum, { vx: (x - drum.x) / dt, x, feet: drum.y })
    if (t === 1) Object.assign(drum, { state: 'stamp', time: 0, vx: 0 })
    return null
  }
  if (drum.state === 'stamp') {
    if (drum.time < STAMP) return null
    Object.assign(drum, { state: 'fall', v: 0, dentSpeed: 1.1 })
    return 'falls'
  }
  if (drum.state === 'fall') return fall(drum, dt)
  if (drum.state === 'blow') return blow(drum, dt)
  if (drum.state === 'fly') return fly(drum, dt)
  return drum.state === 'hang' ? hang(drum, dir, dt) : null
}
