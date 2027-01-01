import { CIRCLE, RIDER, endOf, turnsOf, wheel as TASK } from './tasks/wheel.js'
import { G, TAU, towards } from './units.js'
import { AT, UPPER } from './way.js'

// A big wheel with one bucket, driven by a belt. What it does follows from the outcome of the task: the wheel comes to its lowest point
// with just the speed at which the catch throws the belt off, goes on with it, and opens the bucket at the hour of the hook.
// Angles go against the clock from the lowest point, and a wheel that turns with the clock has a negative speed. Places are metres from the axle, those with `x` at the front count along the way.
export const WHEEL = {
  x: AT.wheel + 12.6, y: 5.1, r: CIRCLE,
  // The two cranks and the place in the bucket from which the cord can be reached, from the axle.
  force: -5.15, hour: -3.85, cord: 0,
  // Raised hands are so high above the middle of the body. The zero of the staff is where they are at the height of the axle.
  grip: 0.56,
  // Where the nets hang and how far down, and the sacks on the gate; the gate itself.
  left: -6.5, right: 3.22, hem: -1.7, sacks: 3.98, gate: 4.45,
}
const FEET_UP = 0.57
const GROUND = UPPER + FEET_UP - WHEEL.y
// Where the middle of a rider is whose feet are on the ground, and how far the bar has to come down for that.
export const sinkOf = ({ H }) => H - GROUND
// The bar goes up again so far when it is free.
const FREE = 1.15
export const hookAngle = (hour) => (((Math.PI - ((hour % 12) * TAU) / 12) % TAU) + TAU) % TAU || TAU

const PULL = 0.42, BOARD = 0.55, SITS = 0.3, STAYS = 1.1
// How far the belt turns the wheel: whole rounds, for the catch is pressed hardest at the lowest point. A weak catch gives way already in the
// first push, when the bucket has hardly begun to climb. Nobody has to sit through more than a few seconds of it.
const HARD = 1.6
const wayFor = (v, w) => (v >= 8.5 ? 2 * TAU : v >= 3.6 ? TAU : w ** 2 / 2 / HARD)
// Above this speed whoever is let go turns over once in the air, as the wheel has turned them.
const TURNS_OVER = 4

export const createWheel = ({ q, outcome }) => ({
  // `state`: ready, pulls, boards, runs, flies, hangs, away. `sink` tells how far the bar has come down, `slack` how far the belt is off.
  q, state: 'ready', time: 0, angle: 0, speed: 0, gain: 0, run: 0, hand: hookAngle(1), spring: TASK.dial.from, open: 0,
  slack: outcome ? 1 : 0, sink: outcome ? sinkOf(q) - FREE : 0, won: !!outcome, plan: null, flight: null, bend: 0, bendSpeed: 0, net: { y: 0, out: 0, speed: 0, side: -1 },
})
// The force on the catch, in newtons.
export const pressOf = ({ q, angle, speed }) => (q.bucket + RIDER) * (speed ** 2 * CIRCLE + G * Math.cos(angle))

export function startWheel(wheel, { q, set, second }, from) {
  const outcome = TASK.outcome(q, set, second), { v } = outcome, w = v / CIRCLE, way = wayFor(v, w), turns = turnsOf(q), hook = hookAngle(second)
  Object.assign(wheel, {
    state: 'pulls', time: 0, from: { ...from },
    // `rest` is the way from the place where the belt goes off to the hook.
    plan: { outcome, end: endOf(q, outcome), w, way, turns, gain: way && w ** 2 / 2 / way, spin: v ? (2 * way) / w : 0, hook, rest: ((((hook * turns - way) % TAU) + TAU) % TAU) || TAU },
  })
}
// Where the middle of the rider is, how fast it goes, and the frame of the bucket: its turn, the pull that is felt in it and the air.
export function riderOf({ angle, speed, gain }) {
  const c = Math.cos(angle), s = Math.sin(angle), r = CIRCLE
  return {
    p: { x: WHEEL.x + r * s, y: WHEEL.y - r * c }, v: { x: speed * r * c, y: speed * r * s },
    frame: { angle, felt: { x: -G * s - gain * r, y: -G * c - speed ** 2 * r }, air: { x: -0.5 * speed * r, y: 0 }, grounded: true, hold: { brace: 1 } },
  }
}
// The way of somebody who gets into the bucket.
export function boarderOf({ from, time }) {
  const to = riderOf({ angle: 0, speed: 0, gain: 0 }).p, t = Math.min(1, time / BOARD), k = t * t * (3 - 2 * t)
  const rate = (6 * t * (1 - t)) / BOARD, dx = to.x - from.x, dy = to.y - from.y, hop = 0.12
  return { p: { x: from.x + dx * k, y: from.y + dy * k + hop * 4 * t * (1 - t) }, v: { x: dx * rate, y: dy * rate } }
}

// The flight. `up` is the one on which everything depends; all others end in a net, at the gate or on the ground.
function letGo(wheel, late) {
  const { plan } = wheel, { p, v } = riderOf({ angle: plan.hook, speed: plan.turns * plan.w, gain: 0 }), { H, up: right } = wheel.q, up = plan.outcome.hour === right
  const rise = v.y / G, square = v.y ** 2 - 2 * G * H
  Object.assign(wheel, {
    state: 'flies', time: 0, angle: plan.hook % TAU,
    flight: {
      up, from: p, v0: v, ...placeAt({ from: p, v0: v }, late), time: late, w: plan.w, turns: plan.turns, over: plan.outcome.v > TURNS_OVER, rise,
      // When the hands are at the bar: on the way up, or at the top if that is a little too low.
      meets: !up || (square < 0 && plan.end !== 'bar') ? Infinity : square < 0 ? rise : (v.y - Math.sqrt(square)) / G,
      end: up ? plan.end : 'aside', knocked: false, told: false, landed: false,
    },
  })
}
const placeAt = ({ from, v0 }, t) => ({ p: { x: from.x + v0.x * t, y: from.y + v0.y * t - (G * t * t) / 2 }, v: { x: v0.x, y: v0.y - G * t } })
// So long, in seconds, somebody at this height still falls.
export const fallsFor = ({ p, v }) => (v.y + Math.sqrt(Math.max(0, v.y ** 2 + 2 * G * (p.y - WHEEL.y - GROUND)))) / G
function strike(wheel, side, x) {
  const { flight, net } = wheel
  Object.assign(net, { side, y: flight.p.y, speed: Math.abs(flight.v.x) * 0.9, out: 0 })
  Object.assign(flight, { caught: { side, x } })
}
function fly(wheel, dt) {
  const { flight } = wheel, events = [], tell = () => { if (!flight.told) events.push('ends'); flight.told = true }
  flight.time += dt
  if (flight.caught) {
    // The net gives way and then lets whoever it has caught down.
    const { side, x } = flight.caught, before = flight.p, vy = Math.max(-2.6, flight.v.y - G * dt)
    flight.p = { x: x + side * wheel.net.out, y: before.y + vy * dt }
    flight.v = { x: (flight.p.x - before.x) / dt, y: vy }
  } else Object.assign(flight, placeAt(flight, flight.time))
  const { p, v } = flight, x = p.x - WHEEL.x, y = p.y - WHEEL.y
  if (flight.up) {
    if (flight.end === 'bar' && flight.time >= flight.meets) {
      Object.assign(wheel, { state: 'hangs', time: 0, bendSpeed: -1.2 })
      return ['bar', 'ends']
    }
    if (!flight.knocked && flight.time >= flight.meets) {
      Object.assign(flight, { knocked: true })
      wheel.bendSpeed = v.y * 0.5
      events.push('clank')
    }
    if (flight.time >= flight.rise) tell()
  } else if (!flight.caught) {
    const low = y < WHEEL.hem
    if (x < WHEEL.left) strike(wheel, -1, WHEEL.x + WHEEL.left)
    else if (v.x > 0 && x > (low ? WHEEL.sacks : WHEEL.right)) strike(wheel, 1, WHEEL.x + (low ? WHEEL.sacks : WHEEL.right))
    if (flight.caught) {
      if (flight.caught.side > 0 && low) Object.assign(wheel.net, { speed: 0.5 })
      events.push('net')
      tell()
    }
  }
  if (y <= GROUND) {
    flight.p = { x: p.x, y: WHEEL.y + GROUND }
    Object.assign(flight, { landed: true })
    wheel.state = 'away'
    events.push('flop')
    tell()
  }
  return events
}

const SINKS = 1.75
function hang(wheel, dt) {
  const all = sinkOf(wheel.q), { sink } = wheel
  if (wheel.time < 0.55) return []
  const soft = Math.min(SINKS, 0.15 + 2.4 * (wheel.time - 0.55), 0.12 + 2.2 * (all - sink))
  wheel.sink = Math.min(all, sink + soft * dt)
  if (wheel.sink < all) return []
  Object.assign(wheel, { state: 'away', won: true })
  return ['stands']
}
// Without the rider the bucket swings down by its own weight, and the bearings stop it.
function swingBack(wheel, dt) {
  wheel.speed += (-6 * Math.sin(wheel.angle) - 2.2 * wheel.speed) * dt
  wheel.angle += wheel.speed * dt
}
function turn(wheel, dt) {
  const { plan, time } = wheel, t = time - SITS, events = []
  if (t < 0) return events
  if (t < plan.spin) {
    Object.assign(wheel, { gain: plan.turns * plan.gain, speed: plan.turns * plan.gain * t, angle: (plan.turns * plan.gain * t * t) / 2 })
    return events
  }
  Object.assign(wheel, { speed: plan.turns * plan.w, gain: 0, angle: plan.turns * (plan.way + plan.w * (t - plan.spin)) })
  if (!plan.clacked) {
    plan.clacked = true
    events.push('clack')
  }
  if (!plan.w) {
    if (t < STAYS) return events
    wheel.state = 'away'
    return [...events, 'ends', 'stands']
  }
  const late = t - plan.spin - plan.rest / plan.w
  if (late >= 0) {
    events.push('hook')
    letGo(wheel, late)
  }
  return events
}

// One step. `set` and `second` are what the cranks say now. Returns `clack` when the belt is thrown off, `hook` when the bucket opens,
// `bar` when the hands have the bar and `clank` when they knock against it, `net`, `flop` on the ground, `stands` when somebody can
// be put on their feet, and `ends` when it can be told how the ride has ended.
export function stepWheel(wheel, { set, second }, dt) {
  const thrown = wheel.plan?.clacked || wheel.won
  wheel.hand = Math.abs(hookAngle(second) - wheel.hand) < Math.PI ? towards(wheel.hand, hookAngle(second), 5 * dt) : (wheel.hand + Math.sign(wheel.hand - hookAngle(second)) * 5 * dt + TAU) % TAU
  wheel.spring = towards(wheel.spring, set, 1600 * dt)
  wheel.slack = towards(wheel.slack, thrown ? 1 : 0, 1.5 * dt)
  wheel.run += (thrown || wheel.state !== 'runs' ? 0 : wheel.speed) * dt
  wheel.bendSpeed += (-wheel.bend * 420 - wheel.bendSpeed * 6) * dt
  wheel.bend += wheel.bendSpeed * dt
  const { net } = wheel
  net.speed += (-net.out * 60 - net.speed * 9) * dt
  net.out += net.speed * dt
  wheel.time += dt
  wheel.gain = 0
  const free = wheel.state === 'flies' || wheel.state === 'hangs' || wheel.state === 'away'
  wheel.open = towards(wheel.open, free && wheel.flight && Math.abs(wheel.speed) + Math.abs(Math.sin(wheel.angle)) > 0.05 ? 1 : 0, 7 * dt)
  if (free) swingBack(wheel, dt)
  if (wheel.state === 'away' && wheel.won) wheel.sink = towards(wheel.sink, sinkOf(wheel.q) - FREE, 1.1 * dt)
  if (wheel.state === 'pulls' && wheel.time >= PULL) Object.assign(wheel, { state: 'boards', time: 0 })
  if (wheel.state === 'boards' && wheel.time >= BOARD) Object.assign(wheel, { state: 'runs', time: 0 })
  if (wheel.state === 'runs') return turn(wheel, dt)
  if (wheel.state === 'flies') return fly(wheel, dt)
  return wheel.state === 'hangs' ? hang(wheel, dt) : []
}
// How high the bar hangs, above the ground of the world.
export const barOf = ({ q, sink, bend }) => WHEEL.y + WHEEL.grip + q.H - sink + bend
