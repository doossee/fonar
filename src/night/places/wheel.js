import { judge, pullCord } from '../attempt.js'
import { FEET, carryBy, letDown, stepUpTo } from '../carry.js'
import { frameInFlight, frameAtBar } from '../wheelframes.js'
import { takeHold } from '../dial.js'
import { moveGate } from '../gates.js'
import { GATE_WHEEL } from '../lands/wheel.js'
import { createTumble } from '../tumble.js'
import { DT } from '../units.js'
import { WHEEL, boarderOf, createWheel, riderOf, sinkOf, startWheel, stepWheel } from '../wheel.js'
import { TRIAL, createTrial, stepTrial, turnTrial } from '../wheeltrial.js'
import { UPPER } from '../way.js'

const ABOARD = { pulls: ({ from }) => ({ p: from, v: { x: 0, y: 0 } }), boards: boarderOf, runs: riderOf }
// The leaves take most of the speed of a fall.
const SLIDES = 0.35
function land(sim, { p, v }) {
  carryBy(sim, { p: { x: p.x, y: UPPER + FEET + 0.01 }, v })
  letDown(sim)
  sim.player.setLinvel({ x: v.x * SLIDES, y: 0 }, true)
}
function run(sim) {
  const { wheel, tasks } = sim, { state } = wheel, events = stepWheel(wheel, tasks.wheel, DT)
  sim.events.push(...events.filter((event) => event !== 'ends' && event !== 'stands'))
  if (events.includes('ends')) judge(sim, 'wheel')
  if (events.includes('hook')) sim.tumble = wheel.flight.up ? null : createTumble(wheel.flight.w ? wheel.angle : 0, wheel.speed, Math.cos(wheel.angle) > 0.28)
  if (ABOARD[wheel.state]) carryBy(sim, ABOARD[wheel.state](wheel), wheel.state === 'runs' ? riderOf(wheel).frame : null)
  else if (wheel.state === 'flies') carryBy(sim, wheel.flight, frameInFlight(sim))
  else if (wheel.state === 'hangs') carryBy(sim, ...frameAtBar(wheel))
  else if (events.includes('flop')) land(sim, wheel.flight)
  else if (events.includes('stands')) land(sim, { p: state === 'hangs' ? wheel.flight.p : riderOf({ angle: 0, speed: 0, gain: 0 }).p, v: { x: 0, y: 0 } })
  if (sim.carried && wheel.state !== 'hangs') sim.face = 1
  sim.events.push(...stepTrial(sim.trial, DT))
  // The gate hangs on the same chain as the bar.
  moveGate(sim, 'gateWheel', GATE_WHEEL, wheel.won || (wheel.state === 'hangs' && wheel.sink > 0.05), 1.9 / sinkOf(wheel.q))
}

// The hero turns the handle from beside the wheel, or they would stand before it.
function startTrial(sim) {
  stepUpTo(sim, TRIAL.x - 1.05, (sim) => {
    sim.face = 1
    if (turnTrial(sim.trial)) sim.events.push('trial')
  })
  return 'later'
}

const LEVEL = 3.4
export const place = {
  gates: { gateWheel: GATE_WHEEL },
  camera: {
    whole: [
      { x: TRIAL.x + 0.5, from: TRIAL.x - 1.2, to: TRIAL.x + 1 },
      // On a phone the buttons would cover whoever lands on the left.
      { x: WHEEL.x - 0.95, small: WHEEL.x - 1.8, from: WHEEL.x - 6.8, to: WHEEL.x + 4.6 },
    ],
    far: [WHEEL.x - 7.6, Infinity], across: [14.6, 0.5, 0.86], level: [WHEEL.x - 7.6, WHEEL.x + 5.2, () => LEVEL],
  },
  create: ({ tasks }) => ({ wheel: createWheel(tasks.wheel), trial: createTrial(), gateWheel: tasks.wheel.state === 'won' ? 1 : 0 }),
  handles({ trial, tasks }, reaches, x) {
    if (reaches(TRIAL.x - 0.5)) return trial.state === 'ready' ? 'trial' : null
    if (tasks.wheel.state !== 'set') return null
    // Both cranks can be within reach: the nearer one counts.
    const [near] = [[WHEEL.force, 'force'], [WHEEL.hour, 'hour'], [WHEEL.cord, 'cord']].sort(([a], [b]) => Math.abs(WHEEL.x + a - x) - Math.abs(WHEEL.x + b - x))
    return reaches(WHEEL.x + near[0]) ? near[1] : null
  },
  work: {
    trial: startTrial,
    force: (sim) => takeHold(sim, 'wheel'),
    hour: (sim) => takeHold(sim, 'wheel', { part: 'second' }),
    cord(sim) {
      startWheel(sim.wheel, sim.tasks.wheel, sim.player.translation())
      pullCord(sim, 'wheel')
    },
  },
  run,
}
