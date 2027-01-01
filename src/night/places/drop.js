import { judge, pullCord } from '../attempt.js'
import { takeHold } from '../dial.js'
import { DROP, armPeg, createDrop, dropStone, stepDrop } from '../drop.js'
import { moveGate } from '../gates.js'
import { DT, towards } from '../units.js'
import { GATE_DROP } from '../world.js'

// So fast, in m/s, the peg follows the notches.
const PEG_SPEED = 3
function run(sim) {
  const { drop, tasks } = sim, { x } = sim.player.translation()
  drop.peg = towards(drop.peg, tasks.drop.set, PEG_SPEED * DT)
  const events = stepDrop(drop, x > DROP.ledge && x < DROP.x + DROP.gate, DT)
  sim.events.push(...events)
  if (events.includes('down')) judge(sim, 'drop')
  moveGate(sim, 'gateDrop', GATE_DROP, drop.pressed, 0.7)
}

export const place = {
  gates: { gateDrop: GATE_DROP },
  camera: {
    whole: [
      // The mast of the experiment stands clear of the title.
      { x: DROP.x + DROP.stone - 0.2, from: DROP.x + DROP.stone - 1, to: DROP.x + DROP.stone + 0.8, fits: 14 },
      { x: DROP.x - 2.1, from: DROP.x - 7.4, to: DROP.x + 4 },
    ],
    far: [-Infinity, Infinity], across: [14.8, 0.56, 0.72],
  },
  create({ tasks }) {
    const drop = createDrop(tasks.drop)
    return { drop, gateDrop: drop.pressed ? 1 : 0 }
  },
  handles({ drop, tasks }, reaches) {
    if (reaches(DROP.x + DROP.stone) && drop.stone.state === 'ready') return 'stone'
    if (tasks.drop.state !== 'set') return null
    return reaches(DROP.x + DROP.crank) ? 'peg' : reaches(DROP.x + DROP.cord) ? 'cord' : null
  },
  work: {
    stone: ({ drop }) => { dropStone(drop) },
    // The peg goes to the left when its distance from the mast grows.
    peg: (sim) => takeHold(sim, 'drop', { way: -1 }),
    cord(sim) {
      armPeg(sim.drop, sim.tasks.drop.set)
      pullCord(sim, 'drop')
    },
  },
  run,
}
