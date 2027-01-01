import { judge, pullCord } from '../attempt.js'
import { stepUpTo } from '../carry.js'
import { takeHold } from '../dial.js'
import { THROW, bridgePose, createThrow, isDecided, releaseBox, stepThrow, tossPebbles } from '../throw.js'
import { DT } from '../units.js'

const { edge, crank, cord, tries, bank } = THROW
function run(sim) {
  const { thrower } = sim, open = !isDecided(thrower)
  sim.events.push(...stepThrow(thrower, sim.tasks.throw.set, DT))
  if (open && isDecided(thrower)) judge(sim, 'throw')
  sim.bridgeBody.setNextKinematicTranslation(bridgePose(thrower))
}

export const place = {
  camera: {
    whole: [
      { x: edge + tries + 1.2, from: edge + tries - 1, to: edge + tries + 1.5, fits: 14 },
      // On a phone the button of the lantern stands in the lower right corner, so the bucket moves to the left.
      { x: edge + 1.25, small: edge + 1.85, from: edge + crank - 0.8, to: edge + 5.6 },
    ],
    far: [-Infinity, Infinity], across: [18.4, 0.5, 0.85], level: [edge + tries + 2.5, edge + bank + 1, () => 0.75],
    lift: (sim, small) => (small && sim.player.translation().x > edge + tries + 2.5 ? -0.45 : 0),
    // The flight, and for a moment what has come of it.
    chase: ({ thrower: { state, time, box, q }, tasks }) =>
      (state === 'flies' || tasks.throw.state === 'missed' ? edge + Math.min(box.x, q.x + 1) : state === 'caught' || (state === 'done' && time < 1.6) ? edge + q.x : null),
  },
  create({ moving, tasks }) {
    const thrower = createThrow(tasks.throw), { x, y } = bridgePose(thrower)
    return { thrower, bridgeBody: moving(x, y, bank, THROW.thick) }
  },
  handles({ thrower, tasks }, reaches) {
    if (reaches(edge + tries) && thrower.pebbles.state === 'ready') return 'toss'
    if (tasks.throw.state !== 'set') return null
    return reaches(edge + crank) ? 'speed' : reaches(edge + cord) ? 'cord' : null
  },
  work: {
    // The pebbles fall beside the post, so the hero steps back from them first.
    toss(sim) {
      stepUpTo(sim, edge + tries - 0.8, (sim) => {
        sim.face = 1
        if (tossPebbles(sim.thrower)) sim.events.push('toss')
      })
      return 'later'
    },
    speed: (sim) => takeHold(sim, 'throw'),
    cord(sim) {
      releaseBox(sim.thrower, sim.tasks.throw.set)
      pullCord(sim, 'throw')
    },
  },
  run,
}
