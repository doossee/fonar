import { judge, pullCord } from '../attempt.js'
import { FEET, letDown, rides } from '../carry.js'
import { moveGate } from '../gates.js'
import { RACK, createIrons, ironHandle, moveIron, stepIrons } from '../irons.js'
import { SPRING, createSpring, releaseSpring, stepSpring } from '../spring.js'
import { DT, towards } from '../units.js'
import { WAGONS, createWagons, handleX, isPushing, otherX, ownX, startWagons, stepWagons } from '../wagons.js'
import { AT, UPPER } from '../way.js'
import { GATE1 } from '../world.js'

const HIGH = WAGONS.top, WALK = 1.5
export const ridesWagon = (sim) => rides(sim, sim.ownBody)
const seat = (x) => ({ x, y: UPPER + HIGH / 2 })
// Where on the wagon the hero stands to push, and to ride after it.
const ATHANDLE = WAGONS.bar + WAGONS.near - 2 * WAGONS.half - WAGONS.gap, RIDING = -0.5

// The hero holds on from the cord to the end of the ride. While the arms stretch the body leans after the handle.
function carry(sim) {
  const { wagons } = sim, { own, other, state } = wagons, pushing = isPushing(wagons)
  const goal = state === 'grips' ? ATHANDLE : pushing ? ATHANDLE - (WAGONS.lean * (own.s + other.s)) / WAGONS.arms : RIDING
  const was = sim.standing
  sim.standing = pushing && state !== 'grips' ? goal : towards(was, goal, (state === 'grips' ? WALK : 0.35) * DT)
  const x = ownX(wagons) + sim.standing
  sim.carried = { p: { x, y: UPPER + HIGH + FEET }, v: { x: own.v + (state === 'grips' ? (sim.standing - was) / DT : 0), y: 0 }, frame: null }
  if (state === 'grips') sim.face = sim.standing === goal ? -1 : Math.sign(goal - was)
  else if (!pushing) sim.face = 1
  const gap = x - handleX(wagons)
  sim.hands = pushing && sim.standing === goal ? { gap, y: 0 } : null
}
function run(sim) {
  const { wagons, spring, irons } = sim, event = stepSpring(spring, DT)
  if (event) sim.events.push(event)
  spring.iron = towards(spring.iron, spring.loaded ? 1 : 0, DT / 0.5)
  stepIrons(sim, irons)
  const events = stepWagons(wagons, DT)
  sim.events.push(...events.filter((name) => name !== 'judged'))
  if (events.includes('judged')) judge(sim, 'push')
  sim.ownBody.setNextKinematicTranslation(seat(ownX(wagons)))
  sim.otherBody.setNextKinematicTranslation(seat(otherX(wagons)))
  moveGate(sim, 'gate1', GATE1, ['opens', 'open'].includes(wagons.state), 1.3)
  if (sim.standing === null) return
  carry(sim)
  if (!events.includes('docked')) return
  sim.standing = sim.hands = null
  letDown(sim)
}

export const place = {
  gates: { gate1: GATE1 },
  bodies: ['ownBody', 'otherBody'],
  camera: {
    whole: [
      { x: SPRING.x, from: SPRING.x - 1.6, to: SPRING.x + 1.2 },
      { x: WAGONS.x + WAGONS.gate / 2 - 0.1, from: WAGONS.x + 1.5, to: WAGONS.x + WAGONS.gate },
    ],
    far: [WAGONS.x - 2.5, Infinity], across: [21.4, 0.4, 0.72], acrossFrom: WAGONS.x - 2.5, level: [AT.push, Infinity, () => UPPER + 1.35],
  },
  create({ moving, tasks }) {
    const wagons = createWagons(tasks.push), body = (x) => moving(x, UPPER + HIGH / 2, WAGONS.half * 2, HIGH)
    return {
      wagons, spring: createSpring(), irons: createIrons('push', WAGONS.x + wagons.q.bell - RACK.half - 0.12, UPPER, tasks.push),
      ownBody: body(ownX(wagons)), otherBody: body(otherX(wagons)), gate1: tasks.push.outcome ? 1 : 0,
      // `standing` is how far from the middle of the wagon the hero holds on, `hands` where the hands meet the handle, seen from the hero.
      standing: null, hands: null,
    }
  },
  handles(sim, reaches) {
    if (sim.tasks.push.state === 'set' && ridesWagon(sim)) return 'cord'
    return ironHandle(sim, sim.irons) ?? (reaches(SPRING.x) && sim.spring.state === 'ready' ? 'spring' : null)
  },
  work: {
    spring: ({ spring }) => { releaseSpring(spring) },
    iron: (sim) => moveIron(sim, sim.irons),
    cord(sim) {
      sim.standing = sim.player.translation().x - ownX(sim.wagons)
      startWagons(sim.wagons, sim.tasks.push.set, sim.standing - ATHANDLE)
      pullCord(sim, 'push')
    },
  },
  run,
}
