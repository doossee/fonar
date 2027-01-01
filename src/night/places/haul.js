import { judge, pullCord } from '../attempt.js'
import { FEET, letDown, rides } from '../carry.js'
import { moveGate } from '../gates.js'
import { HAUL, createHaul, pullHaul, seatOf, stepHaul, trySiding } from '../haul.js'
import { createIrons, ironHandle, moveIron, stepIrons } from '../irons.js'
import { DT } from '../units.js'
import { GATE_HAUL, UPPER } from '../world.js'

const TOP = UPPER + HAUL.top
function run(sim) {
  const { haul } = sim, events = stepHaul(haul, DT), seat = seatOf(haul)
  sim.haulBody.setNextKinematicTranslation(seat)
  if (sim.hauled !== null) sim.carried = { p: { x: seat.x + sim.hauled, y: TOP + FEET }, v: { x: haul.v, y: 0 }, frame: null }
  sim.events.push(...events)
  if (events.includes('strokes')) judge(sim, 'haul')
  // Whoever has missed holds on until it is dark.
  if (events.includes('halts')) {
    sim.hauled = null
    letDown(sim)
  }
  stepIrons(sim, sim.haulIrons)
  moveGate(sim, 'gateHaul', GATE_HAUL, haul.hooked, 0.6)
}

export const place = {
  gates: { gateHaul: GATE_HAUL },
  bodies: ['haulBody'],
  camera: {
    // From the irons to the clock. A view that is too narrow for that goes along with the hero.
    whole: { x: HAUL.x + 8, from: HAUL.x + HAUL.rack - 1.4, to: HAUL.x + HAUL.winch, fits: 18 },
    far: [HAUL.x - 5, GATE_HAUL.x + 1], across: [25.5, 0.5, 0.72],
    level: [HAUL.x - 5, GATE_HAUL.x + 0.6, () => UPPER + 1.1],
  },
  create({ moving, tasks }) {
    const haul = createHaul(tasks.haul), { x, y } = seatOf(haul)
    // `hauled` is how far from the eye of the wagon the hero holds on in it.
    return { haul, haulBody: moving(x, y, HAUL.half * 2, HAUL.h), hauled: null, gateHaul: haul.hooked ? 1 : 0, haulIrons: createIrons('haul', HAUL.x + HAUL.rack, UPPER, tasks.haul) }
  },
  // The irons and the cord are locked once it has been pulled.
  handles(sim, reaches) {
    const { haul, tasks } = sim
    if (rides(sim, sim.haulBody)) return haul.state === 'ready' && tasks.haul.state === 'set' && reaches(seatOf(haul).x + HAUL.cord) ? 'cord' : null
    return ironHandle(sim, sim.haulIrons) ?? (haul.side.state === 'ready' && reaches(HAUL.x + HAUL.siding.post) ? 'siding' : null)
  },
  work: {
    siding: ({ haul }) => { trySiding(haul) },
    iron: (sim) => moveIron(sim, sim.haulIrons),
    cord(sim) {
      sim.hauled = sim.player.translation().x - seatOf(sim.haul).x
      pullHaul(sim.haul, sim.tasks.haul.set)
      pullCord(sim, 'haul')
    },
  },
  run,
}
