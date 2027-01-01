import { MARK, ROOM, crawls } from './tasks/couple.js'
import { TASKS } from './tasks/index.js'
import { G } from './units.js'
import { AT, UPPER } from './way.js'

// The child's wagon rolls down a hill, is braked, runs into an empty one and is coupled to it. From the blow on a clock turns a bridge,
// which lies level with the rails for one moment only. All places are metres from the blow: from the front of the empty wagon.
export const COUPLE = {
  x: AT.couple + 27.2, y: UPPER, half: 0.85, axle: 0.52, rail: 0.12, wheel: 0.13, top: 0.52, h: 0.12,
  // Where the front of the child's wagon passes the white post, and where the brake takes hold of it.
  zero: -12.2, grip: -1.7 - ROOM,
  // The hill: how long the way down is, where the planks on its top begin, and where the cord hangs.
  slope: 3.6, plank: -18.75, cord: -17,
  // How far the rails lie behind the middle of the wagon that rolls on them, so that it stands nearly level at the start.
  behind: 0.25,
  // The test ride: the tether stops the wagon with so many m/s² and draws it home so fast.
  tether: 11, back: 4.5,
  // The ravine without the timber, and the bridge: its length, how steep it stands before the clock runs, and how much lower its
  // far bearing lies. Once latched it lets the pair roll down there by itself.
  ravine: [7.3, 16.7], bridge: 4, steep: 1.36, dip: 0.1,
  // The buffer stands so far before the edge and the pair may be there no more when the bridge comes; behind the bridge the pair comes to rest.
  stop: 0.6, chock: -0.1, rest: 1.05,
  soft: 4,
  // Where the rails are joined: the wheels knock there.
  joints: [-9.4, -6.4, -3.4, -0.4, 2.6, 5.6],
  // So many seconds after a stop the night ends, and after the brake when the wagon only crawls on.
  still: 0.7, crawl: 5,
}
export const LONG = 2 * COUPLE.half
// Where the middle of the child's wagon stands before the ride, and where the hill has brought it to its speed.
const FOOT = COUPLE.zero - COUPLE.half - 0.05
export const TOP = FOOT - COUPLE.slope

// The way down the hill is run in this rhythm: the speed goes up softly from 0 to 1 while `u` goes from 0 to 1.
const pace = (u) => u * u * (3 - 2 * u), gone = (u) => 2 * u ** 3 - u ** 4
// The hill is just as high at every place as that speed needs, so an empty wagon and a loaded one come down alike.
const PROFILE = (() => {
  const points = Array.from({ length: 201 }, (_, i) => [gone(i / 200), 1 - pace(i / 200) ** 2])
  return Array.from({ length: 121 }, (_, i) => {
    const k = i / 120, n = Math.max(1, points.findIndex(([way]) => way >= k - 1e-12)), [a, b] = [points[n - 1], points[n]]
    return b[1] + ((a[1] - b[1]) * (b[0] - k)) / (b[0] - a[0])
  })
})()
export const hillOf = ({ v }) => (v * v) / (2 * G)
// How high the planks between the rails lie over the ground.
export function riseAt(q, x) {
  const k = Math.max(0, Math.min(1, (x - TOP - COUPLE.behind) / COUPLE.slope)) * 120, i = Math.min(119, Math.floor(k))
  return hillOf(q) * (PROFILE[i] + (PROFILE[i + 1] - PROFILE[i]) * (k - i))
}
// How a wagon with its middle at `x` stands on the rails.
export function stand(q, x) {
  const [a, b] = [-1, 1].map((side) => riseAt(q, x + side * COUPLE.axle))
  return { y: (a + b) / 2, angle: Math.atan2(b - a, 2 * COUPLE.axle) }
}

const downhill = ({ v }) => (2 * COUPLE.slope) / v
// The middle of the wagon `t` seconds after it has been let go, as long as nothing brakes it.
function freeAt(q, t) {
  const all = downhill(q)
  return t < all ? { c: TOP + q.v * all * (gone(t / all) / 2), v: q.v * pace(t / all) } : { c: FOOT + q.v * (t - all), v: q.v }
}
// When the front of the wagon passes the white post.
const passes = (q) => downhill(q) + 0.05 / q.v
// A wagon that comes to the spring at the speed `v`, `t` seconds later.
const soften = (v, t) => ({ s: v * t * Math.exp(-COUPLE.soft * t), v: v * (1 - COUPLE.soft * t) * Math.exp(-COUPLE.soft * t) })

// The moments of a ride with the brake at `set`, in seconds from the cord. Without a blow `blow` and `level` are Infinity.
export function planOf(q, set) {
  const outcome = TASKS.couple.outcome(q, set), { held, slowed, pair, at } = outcome, crawl = crawls(q, outcome), b = q.F / q.m1, grip = passes(q) + (COUPLE.grip - COUPLE.zero) / q.v
  const braked = q.v * held - (b * held * held) / 2, blow = slowed && !crawl ? grip + held + Math.max(0, ROOM - braked) / slowed : Infinity
  return { crawl, grip, loose: grip + held, braked, b, held, slowed, pair, at, blow, level: blow + q.T, won: TASKS.couple.wins(q, { at }) }
}
// How far the front of the pair has come `t` seconds after the blow.
function pairAt({ d, T }, { pair, at, won }, t) {
  const free = { f: pair * t, v: pair, ended: false }
  if (won) {
    if (t <= T) return free
    // The latched bridge leans to the far bank, there a spring brings the pair to rest.
    const { bridge, dip, rest } = COUPLE, a = (G * dip) / bridge, fast = Math.sqrt(pair * pair + 2 * a * bridge), time = (fast - pair) / a, since = t - T
    if (since < time) return { f: at + pair * since + (a * since * since) / 2, v: pair + a * since, ended: false }
    const left = d + bridge + rest - at - bridge, stops = (2 * left) / fast, k = Math.max(0, 1 - (since - time) / stops)
    return { f: at + bridge + left * (1 - k * k), v: fast * k, ended: k === 0 }
  }
  const wall = d - COUPLE.stop, meets = wall / pair
  if (at >= wall && at < d) {
    // The buffer is still down when the late pair goes over it, but the wheels come against the flap at the edge.
    if (t <= T) return free
    const way = d + COUPLE.chock - at, stops = (2 * way) / pair, k = Math.max(0, 1 - (t - T) / stops)
    return { f: at + way * (1 - k * k), v: pair * k, ended: k === 0 }
  }
  if (t <= meets) return free
  const { s, v } = soften(pair, t - meets), ended = t - meets > 2.5
  return { f: wall + (ended ? 0 : s), v: ended ? 0 : v, hit: pair, ended }
}
// The buffer before the edge is let down just early enough for a pair that will be there in time.
export const lowered = ({ d, T }) => (T * (d - COUPLE.stop)) / (d + 0.25)

// `t` seconds after the cord, exact at every moment whatever the steps of the world: `c` the middle of the child's wagon, `f` the front
// of the empty one, `clock` the seconds since the blow.
export function rideAt(q, set, t, plan = planOf(q, set)) {
  const { grip, loose, blow, b, held, slowed, braked } = plan, rest = { f: 0, hit: 0, clock: null, ended: false }
  if (t < grip) return { ...freeAt(q, t), ...rest }
  const from = COUPLE.grip - COUPLE.half
  if (t < loose) return { ...rest, c: from + q.v * (t - grip) - (b * (t - grip) ** 2) / 2, v: q.v - b * (t - grip) }
  if (!slowed) return { ...rest, c: from + braked, v: 0, ended: t >= grip + held + COUPLE.still }
  if (t < blow) return { ...rest, ended: plan.crawl && t >= loose + COUPLE.crawl, c: from + braked + slowed * (t - loose), v: slowed }
  const { f, v, hit = 0, ended } = pairAt(q, plan, t - blow)
  return { c: f - LONG - COUPLE.half, v, f, hit, clock: t - blow, ended }
}

// `state`: ready, trial, home, runs, stopped. `known` tells that the test ride has left its mark, `bridge` is how far the bridge
// leans, `buffer` how far the buffer before the edge stands up, `latch` how far the hook of the bridge has fallen in.
export function createCouple({ q, set, outcome }) {
  const couple = {
    q, set: null, plan: null, state: 'ready', time: 0, c: TOP, v: 0, f: 0, hit: 0, clock: null, known: false, marked: 0,
    bridge: COUPLE.steep, buffer: 1, latched: false, latch: 0, side: createSiding(),
  }
  if (!outcome) return couple
  const f = q.d + COUPLE.bridge + COUPLE.rest
  return Object.assign(couple, { set, plan: planOf(q, set), state: 'stopped', known: true, marked: 1, c: f - LONG - COUPLE.half, f, clock: q.T, bridge: LEAN, buffer: 0, latched: true, latch: 1 })
}
export const LEAN = -Math.atan(COUPLE.dip / COUPLE.bridge)
export function tryCouple(couple) {
  if (couple.state !== 'ready') return false
  Object.assign(couple, { state: 'trial', time: 0 })
  return true
}
export function pullCouple(couple, set) {
  if (couple.state !== 'ready') return false
  Object.assign(couple, { state: 'runs', set, plan: planOf(couple.q, set), time: 0 })
  return true
}
const fades = (now, goal, by) => now + Math.max(-by, Math.min(by, goal - now))

function stepTrial(couple, dt) {
  const { q } = couple
  if (couple.state === 'home') {
    const c = Math.max(TOP, couple.c - COUPLE.back * dt)
    Object.assign(couple, { c, v: c > TOP ? -COUPLE.back : 0, state: c > TOP ? 'home' : 'ready' })
    return []
  }
  couple.time += dt
  const mark = passes(q) + MARK, events = []
  if (couple.time >= mark && couple.marked !== 1) {
    Object.assign(couple, { known: true, marked: 1 })
    events.push('marked')
  }
  if (couple.time < mark) Object.assign(couple, freeAt(q, couple.time))
  else {
    const v = Math.max(0, q.v - COUPLE.tether * (couple.time - mark))
    Object.assign(couple, { c: freeAt(q, mark).c + (q.v ** 2 - v ** 2) / (2 * COUPLE.tether), v })
    if (!v && couple.time > mark + q.v / COUPLE.tether + 0.5) couple.state = 'home'
  }
  return events
}
// Returns what has happened: 'marked' when the chalk has touched the rail, 'grips' and 'loosens' of the brake, 'couples' at the blow,
// 'level' at the moment that decides, 'bumps' at the buffer, 'halts' when a caught pair stands, 'stands' when no blow will come.
export function stepCouple(couple, dt) {
  const events = stepSiding(couple.side, dt)
  if (couple.state === 'trial' || couple.state === 'home') return [...events, ...stepTrial(couple, dt)]
  if (couple.state !== 'runs') return events
  const { q, set, plan, hit } = couple, was = couple.time, now = couple.time += dt, crosses = (t) => was < t && now >= t
  Object.assign(couple, rideAt(q, set, now, plan))
  if (crosses(plan.grip) && plan.held) events.push('grips')
  if (crosses(plan.loose) && plan.held) events.push('loosens')
  if (crosses(plan.blow)) events.push('couples')
  if (crosses(plan.level)) {
    couple.latched = plan.won
    events.push('level')
  }
  if (couple.hit && !hit) events.push('bumps')
  const { clock } = couple
  if (clock !== null) {
    const down = clock >= lowered(q) && (clock < q.T || plan.won) || (plan.at >= q.d - COUPLE.stop && plan.at < q.d && clock >= q.T)
    couple.buffer = fades(couple.buffer, down ? 0 : 1, dt / 0.09)
    couple.latch = fades(couple.latch, couple.latched ? 1 : 0, dt / 0.12)
    couple.bridge = couple.latched ? Math.max(LEAN, LEAN * (clock - q.T) / 0.5) : Math.max(-COUPLE.steep, COUPLE.steep * (1 - clock / q.T))
  }
  // The night of a pair that has come to rest too early ends with the clock all the same.
  if (couple.ended && (clock === null || now >= plan.level)) {
    Object.assign(couple, { state: 'stopped', v: 0 })
    events.push(clock === null ? 'stands' : plan.won ? 'halts' : 'rests')
  }
  return events
}
export const markOf = (q) => COUPLE.zero + MARK * q.v

// The siding with the experiment: places are metres from where the middle of the left wagon stands, pressed against a spring.
export const SIDING = {
  x: COUPLE.x - 24.05, half: 0.42, gap: 1.6, v: 3, m: 50, other: [50, 100], push: 0.3, room: 1.5, back: 1.1, post: 0.55, still: 0.9,
}
const RATE = SIDING.v / SIDING.push, LEAVES = Math.PI / 2 / RATE, MEETS = LEAVES + (SIDING.gap - SIDING.push) / SIDING.v
export const siblingX = 2 * SIDING.half + SIDING.gap
// `heavy` is which of the two masses stands there, `load` how far the second iron has come down on it, `seen` what has been watched.
function createSiding() {
  return { state: 'ready', time: 0, a: 0, b: 0, v: 0, u: 0, together: false, heavy: 0, load: 0, seen: [] }
}
export const pairSpeed = (heavy) => (SIDING.m * SIDING.v) / (SIDING.m + SIDING.other[heavy])
export function trySiding(side) {
  if (side.state !== 'ready') return false
  Object.assign(side, { state: 'rolls', time: 0 })
  return true
}
function stepSiding(side, dt) {
  const { gap, v, push, room, back, still } = SIDING
  if (side.state === 'rolls') {
    const was = side.time, t = side.time += dt, both = pairSpeed(side.heavy)
    if (t < LEAVES) Object.assign(side, { a: push * (1 - Math.cos(RATE * t)), v: v * Math.sin(RATE * t) })
    else if (t < MEETS) Object.assign(side, { a: push + v * (t - LEAVES), v })
    else {
      const free = room / both, since = t - MEETS, end = soften(both, since - free)
      const way = since < free ? both * since : room + (since - free > 2 ? 0 : end.s), now = since < free ? both : since - free > 2 ? 0 : end.v
      Object.assign(side, { a: gap + way, b: way, v: now, u: now, together: true })
      if (was < MEETS) {
        side.seen = [...side.seen.filter((heavy) => heavy !== side.heavy), side.heavy]
        return ['clacks']
      }
      if (since > free + still) Object.assign(side, { state: 'home', together: false })
    }
  } else if (side.state === 'home') {
    // First the right one is drawn back, then the left one, against its spring.
    const b = Math.max(0, side.b - back * dt), a = Math.max(0, Math.min(b ? side.a : side.a - back * dt, gap + b))
    Object.assign(side, { v: (a - side.a) / dt, u: (b - side.b) / dt, a, b })
    if (!a && !b) Object.assign(side, { state: 'loads', v: 0, u: 0, heavy: 1 - side.heavy })
  } else if (side.state === 'loads') {
    side.load = fades(side.load, side.heavy, dt / 0.9)
    if (side.load === side.heavy) {
      side.state = 'ready'
      return side.heavy ? ['loads'] : []
    }
  }
  return []
}
