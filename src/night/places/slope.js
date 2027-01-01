import { judge, pullCord } from '../attempt.js'
import { FEET, letDown, rides } from '../carry.js'
import { takeHold } from '../dial.js'
import { wayDown } from '../gates.js'
import { PLANK, SLOPE, createLift, liftSeat, releaseLift, stepLift, stepPlank, tipPlank } from '../slope.js'
import { DT, towards } from '../units.js'
import { AT } from '../way.js'

const ridesLift = (sim) => rides(sim, sim.liftBody)
// So fast, in m/s, the shoe follows the notches.
const FOOT_SPEED = 2.4
export const handleAt = ({ foot }) => SLOPE.topX - foot + SLOPE.grip
// Whoever is in the cabin holds on until it stands again.
function set(sim) {
  sim.lift.rider = sim.player.translation().x - SLOPE.liftX
  releaseLift(sim.lift, sim.tasks.slope.set)
}
function carry(sim) {
  const { lift } = sim, { x, y } = liftSeat(lift)
  sim.carried = { p: { x: x + lift.rider, y: y + SLOPE.h / 2 + FEET }, v: { x: 0, y: lift.v }, frame: null }
}
function run(sim) {
  const { lift, tasks: { slope: task } } = sim
  lift.foot = towards(lift.foot, task.set, FOOT_SPEED * DT)
  const cabin = { x: SLOPE.liftX, y: SLOPE.floor + lift.s - SLOPE.h, w: SLOPE.half * 2 }, pegged = stepPlank(lift, DT)
  const event = stepLift(lift, {
    // Only the cabin of a solved night comes down, and only for someone who is below.
    needed: task.state !== 'won' || lift.rider !== null || ridesLift(sim) || sim.player.translation().y > SLOPE.floor + 2,
    free: lift.state === 'back' ? wayDown(sim, cabin, SLOPE.room + SLOPE.back * DT) - SLOPE.room : 1,
  }, DT)
  sim.liftBody.setNextKinematicTranslation(liftSeat(lift))
  if (pegged) sim.events.push(pegged)
  if (lift.rider !== null) carry(sim)
  if (!event) return
  sim.events.push(event)
  // After a miss the hero holds on until it is dark.
  if (task.state === 'runs' && judge(sim, 'slope') === 'missed') return
  lift.rider = null
  letDown(sim)
}

export const place = {
  bodies: ['liftBody'],
  camera: {
    // From the plank of the experiment to the upper bank. The post is high and the way of the cabin goes up beside it.
    whole: { x: AT.slope + 11.5, from: AT.slope + 1, to: SLOPE.liftX + 1.2, fits: 15 },
    far: [-Infinity, SLOPE.liftX + 3], level: [AT.slope, SLOPE.liftX + 0.9, (y) => SLOPE.floor + (y - SLOPE.floor) * 0.45 + 0.4], across: [17.6, 0.6, 0.72],
  },
  create({ moving, tasks }) {
    const lift = createLift(tasks.slope), { x, y } = liftSeat(lift)
    return { lift, liftBody: moving(x, y, SLOPE.half * 2, SLOPE.h) }
  },
  risers: ({ liftBody, lift }) => [[liftBody, lift]],
  handles(sim, reaches, x) {
    const { lift, tasks: { slope: { state } } } = sim
    if (reaches(PLANK.winch) && lift.plank.h === lift.plank.goal) return 'plank'
    if (ridesLift(sim) && lift.state === 'ready' && reaches(SLOPE.liftX + SLOPE.cord)) return state === 'set' ? 'cord' : 'lift'
    // The shoe is held from the outer side: on the other one the slope is in the way.
    return state === 'set' && x < handleAt(lift) + 0.1 && reaches(handleAt(lift)) ? 'foot' : null
  },
  work: {
    plank: ({ lift }) => { tipPlank(lift) },
    // The number grows to the left, away from the post.
    foot: (sim) => takeHold(sim, 'slope', {
      way: -1, stands: ({ lift }) => handleAt(lift), runs: ({ lift, tasks }) => Math.sign(lift.foot - tasks.slope.set) * FOOT_SPEED,
    }),
    cord(sim) {
      set(sim)
      pullCord(sim, 'slope')
    },
    lift: (sim) => set(sim),
  },
  run,
}
