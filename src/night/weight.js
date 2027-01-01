import { TASKS } from './tasks/index.js'
import { SCALES } from './tasks/weight.js'
import { G } from './units.js'
import { AT } from './way.js'

// A plate on a spring in a shaft. A boulder presses it down, irons hang on a bar under it, which a catch holds until the cord is
// pulled. The plate moves the pointer of a dial, and the pin at the tip of the pointer opens the lock if it stands before the hole.
// All places are metres from the middle of the plate; `sink` and `fall` are metres downwards.
export const WEIGHT = {
  x: AT.weight + 19.6, half: 0.7,
  // The shaft: half its width and its depth. The bar hangs so far under the plate.
  shaft: 1.2, deep: 2.95, bar: 0.95,
  dial: 1.95, lock: 2.98, rack: 5.15, cord: 8.05, gate: 9.25,
  // The small scales of the experiment, in the world.
  scales: AT.weight + 4.6,
}
// So many newtons take the pointer round once.
export const ROUND = 1000
const TAUGHT_G = 9.8
export const boulderMass = ({ k, x }) => (k * x) / TAUGHT_G

// A load on a spring in a shaft that brakes it: exact at any time, `rate` is in 1/s.
const swing = (from, to) => ({ from, to, rate: 1, time: 0, at: from, rests: from === to })
function send(load, to, rate) {
  Object.assign(load, { from: load.at, to, rate, time: 0, rests: false })
}
function move(load, near, dt) {
  if (load.rests) return
  load.time += dt
  const damp = 0.6 * load.rate, turn = 0.8 * load.rate, t = load.time, fade = Math.exp(-damp * t)
  load.at = load.to + (load.from - load.to) * fade * (Math.cos(turn * t) + (damp / turn) * Math.sin(turn * t))
  // What is left of the swing is at most so much, wherever in it the load is just now.
  if (Math.abs(load.from - load.to) * fade * 1.25 < near) Object.assign(load, { at: load.to, rests: true })
}

// `state`: 'waits' until the cord, then 'drops' while the bar comes down on its chains, 'sinks' and 'tries', when the pin is pushed
// out, then 'done'. `known` tells that the boulder has been weighed, `since` counts the seconds from the cord on.
export function createWeight({ q, set, outcome }) {
  const machine = {
    q, set: null, state: 'waits', loaded: false, known: false, opened: false, plate: swing(0, 0), fall: 0, time: 0, since: 0,
    scales: { count: 0, spring: swing(0, 0) },
  }
  if (!outcome) return machine
  const sink = TASKS.weight.outcome(q, set).force / q.k
  return Object.assign(machine, { set, state: 'done', loaded: true, known: true, opened: true, plate: swing(sink, sink), fall: q.x, since: 60 })
}
// Hangs one more iron on the small scales, and after the last one takes all off.
export function hangMore({ scales }) {
  scales.count = (scales.count + 1) % (SCALES.irons.length + 1)
  const { mass, way } = SCALES.irons[scales.count - 1] ?? { mass: 4, way: 0 }
  send(scales.spring, way, Math.sqrt(SCALES.k / mass))
}
export const isPressed = ({ loaded, plate }) => loaded && plate.rests
export function dropBar(machine, set) {
  if (machine.state !== 'waits' || !isPressed(machine)) return false
  Object.assign(machine, { state: 'drops', set, time: 0, since: 0 })
  return true
}
// The force that the pointer shows.
export const forceOn = ({ q, plate }) => q.k * plate.at
// The bar and the pin are led by brakes, so that everything can be followed with the eye.
const SLOW = 0.35, TRY = 0.5
const UNLOADED = 7
// `loaded` tells that the boulder presses on the plate. Returns what has happened: 'taut' when the bar hangs on the plate, 'tries' at
// the moment that decides.
export function stepWeight(machine, loaded, dt) {
  const { q, plate, scales } = machine
  move(scales.spring, 0.0005, dt)
  if (machine.state === 'done') {
    machine.since += dt
    return []
  }
  if (machine.state === 'waits') {
    if (loaded !== machine.loaded) send(plate, loaded ? q.x : 0, loaded ? Math.sqrt(q.k / boulderMass(q)) : UNLOADED)
    machine.loaded = loaded
    move(plate, 0.001, dt)
    machine.known ||= isPressed(machine)
    return []
  }
  machine.time += dt
  machine.since += dt
  if (machine.state === 'drops') {
    machine.fall = Math.min(q.x, (SLOW * G * machine.time ** 2) / 2)
    if (machine.fall < q.x) return []
    machine.state = 'sinks'
    send(plate, TASKS.weight.outcome(q, machine.set).force / q.k, Math.sqrt(q.k / (boulderMass(q) + machine.set)))
    return ['taut']
  }
  move(plate, 1.5 / q.k, dt)
  if (machine.state === 'sinks') {
    if (plate.rests) Object.assign(machine, { state: 'tries', time: 0 })
    return []
  }
  if (machine.time < TRY) return []
  Object.assign(machine, { state: 'done', opened: TASKS.weight.wins(q, TASKS.weight.outcome(q, machine.set)) })
  return ['tries']
}
