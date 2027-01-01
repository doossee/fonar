import { judge, pullCord } from '../attempt.js'
import { takeHold } from '../dial.js'
import { SLING, bridgePose, createSling, firePair, isDecided, releaseBundle, stepSling } from '../sling.js'
import { DT } from '../units.js'

const { x: end, hinge, long, thick, tries, rope, crank, cord } = SLING
function run(sim) {
  const { slinger, footbridge } = sim, open = !isDecided(slinger)
  sim.events.push(...stepSling(slinger, sim.tasks.sling.set, DT))
  if (open && isDecided(slinger)) judge(sim, 'sling')
  const { angle, ...place } = bridgePose(slinger)
  footbridge.setNextKinematicTranslation(place)
  footbridge.setNextKinematicRotation(angle)
}

export const place = {
  camera: {
    whole: [
      { x: end + tries + 0.9, from: end + rope - 1.5, to: end + tries + 1.6, fits: 14 },
      { x: end + 3.3, from: end + crank - 0.7, to: end + hinge - 1.5 },
    ],
    far: [-Infinity, Infinity], across: [21, 0.5, 0.85], level: [end + tries + 2.4, end + hinge + long, () => 3.1],
    // The flight, and what has come of it: as far as the net, or a little farther when the bundle flies over it.
    chase({ slinger: { state, bundle, q, caught }, tasks }) {
      const on = tasks.sling.state
      if (state === 'flies' || on === 'missed') return end + Math.max(0, Math.min(bundle.x, q.R + 1))
      return state === 'caught' || (on === 'won' && caught < 1.6) ? end + q.R : null
    },
  },
  create({ moving, tasks }) {
    const slinger = createSling(tasks.sling), { x, y, angle } = bridgePose(slinger), footbridge = moving(x, y, long, thick)
    footbridge.setRotation(angle, true)
    return { slinger, footbridge }
  },
  handles({ slinger, tasks }, reaches) {
    if (reaches(end + rope) && slinger.pair.state === 'ready') return 'fire'
    if (tasks.sling.state !== 'set') return null
    return reaches(end + crank) ? 'speed' : reaches(end + cord) ? 'cord' : null
  },
  work: {
    fire: ({ slinger }) => { firePair(slinger) },
    speed: (sim) => takeHold(sim, 'sling'),
    cord(sim) {
      releaseBundle(sim.slinger, sim.tasks.sling.set)
      pullCord(sim, 'sling')
    },
  },
  run,
}
