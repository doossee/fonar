import { judge, pullCord } from '../attempt.js'
import { takeHold } from '../dial.js'
import { moveGate } from '../gates.js'
import { MEET, boxAt, createMeet, layChip, pullMeet, stepMeet } from '../meet.js'
import { DT, towards } from '../units.js'
import { AT } from '../way.js'
import { GATE_MEET } from '../world.js'

// So fast, in m/s, the carriage follows the notches.
const CARRIAGE_SPEED = 2.4
function run(sim) {
  const { meet, tasks } = sim
  if (meet.state === 'ready') meet.place = towards(meet.place, tasks.meet.set, CARRIAGE_SPEED * DT)
  const events = stepMeet(meet, DT)
  for (const event of events) if (event !== 'decided') sim.events.push(event)
  if (events.includes('decided')) judge(sim, 'meet')
  moveGate(sim, 'gateMeet', GATE_MEET, meet.pressed, 0.7)
}

export const place = {
  gates: { gateMeet: GATE_MEET },
  camera: {
    // From the basket to the gate, if the view is wide enough; a narrow one goes along with the hero.
    whole: { x: MEET.x - 8.1, from: AT.meet - 0.5, to: MEET.x + MEET.gate - 0.6, fits: 18 },
    far: [-Infinity, Infinity], level: [AT.meet, MEET.x + MEET.gate, (y) => Math.min(y, 0.6)], across: [23.2, 0.5, 0.72],
  },
  create({ tasks }) {
    const meet = createMeet(tasks.meet)
    return { meet, gateMeet: meet.pressed ? 1 : 0 }
  },
  handles({ meet, tasks }, reaches, x) {
    const box = boxAt(meet), basket = MEET.x + MEET.basket, free = tasks.meet.state === 'set'
    // The box can stand near the basket: then the nearer one is meant.
    if (reaches(basket) && meet.state !== 'run' && !(free && Math.abs(x - box) < Math.abs(x - basket))) return 'chip'
    if (!free) return null
    return reaches(box) ? 'box' : reaches(MEET.x + MEET.cord) ? 'cord' : null
  },
  work: {
    chip: ({ meet }) => (layChip(meet) ? undefined : 'later'),
    // The box goes to the left when its distance from the seam grows.
    box: (sim) => takeHold(sim, 'meet', {
      way: -1, high: 0.28, far: 0.38, stands: ({ meet }) => boxAt(meet), runs: ({ meet, tasks }) => Math.sign(meet.place - tasks.meet.set) * CARRIAGE_SPEED,
    }),
    cord(sim) {
      pullMeet(sim.meet, sim.tasks.meet.set)
      pullCord(sim, 'meet')
      // One looks back at the belts then.
      sim.face = -1
    },
  },
  run,
}
