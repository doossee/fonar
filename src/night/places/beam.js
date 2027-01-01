import { judge, pullCord } from '../attempt.js'
import { BEAM, createBeam, knockOut, moveOn, rests, stepBeam, stepTrial } from '../beam.js'
import { takeHold } from '../dial.js'
import { moveGate } from '../gates.js'
import { GATE_BEAM } from '../lands/beam.js'
import { DT, towards } from '../units.js'
import { UPPER } from '../way.js'

// So fast, in m/s, the runner follows the notches.
const RUNNER_SPEED = 2.4
function run(sim) {
  const { beam, tasks } = sim
  if (beam.state === 'wedged') beam.shoe = towards(beam.shoe, tasks.beam.set, RUNNER_SPEED * DT)
  const perched = stepTrial(beam.trial, DT), event = stepBeam(beam, DT)
  if (perched) sim.events.push(perched)
  if (event) {
    sim.events.push(event)
    judge(sim, 'beam')
  }
  moveGate(sim, 'gateBeam', GATE_BEAM, beam.state === 'latched', 0.7)
}

export const place = {
  gates: { gateBeam: GATE_BEAM },
  camera: {
    whole: [{ x: BEAM.x + 0.2, from: BEAM.x - 3.4, to: BEAM.x + 4.6 }],
    far: [-Infinity, Infinity], level: [-Infinity, Infinity, () => UPPER + 0.75], across: [11.5, 0.5, 1.15],
  },
  create({ tasks }) {
    const beam = createBeam(tasks.beam)
    return { beam, gateBeam: beam.state === 'latched' ? 1 : 0 }
  },
  handles({ beam, tasks }, reaches, x) {
    if (reaches(BEAM.x + BEAM.trial) && rests(beam.trial)) return 'weigh'
    if (tasks.beam.state !== 'set') return null
    const cord = BEAM.x + BEAM.cord, runner = BEAM.x + beam.shoe
    // Both can be within reach: E takes what is nearer.
    if (reaches(cord) && !(reaches(runner) && Math.abs(x - runner) < Math.abs(x - cord))) return 'cord'
    return reaches(runner) ? 'lead' : null
  },
  work: {
    weigh: ({ beam }) => { moveOn(beam.trial) },
    lead: (sim) => takeHold(sim, 'beam', {
      stands: ({ beam }) => BEAM.x + beam.shoe, runs: ({ beam, tasks }) => Math.sign(tasks.beam.set - beam.shoe) * RUNNER_SPEED,
    }),
    cord(sim) {
      knockOut(sim.beam, sim.tasks.beam.set)
      pullCord(sim, 'beam')
    },
  },
  // Whoever has pulled the cord holds on to it until the beam has come to rest, and does not walk under a load that sinks.
  steer: ({ tasks }, input) => (['runs', 'missed'].includes(tasks.beam.state) ? { dir: 0 } : input),
  // The irons of the experiment stay where they were hung.
  keep(sim, { beam }) {
    if (rests(beam.trial)) sim.beam.trial = beam.trial
  },
  run,
}
