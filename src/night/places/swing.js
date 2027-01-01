import { SWING, createSwing, seat, stepSwing, turnCrank } from '../swing.js'
import { DT } from '../units.js'
import { AT } from '../way.js'

const from = SWING.x - 6.7
export const place = {
  bodies: ['seatBody'],
  camera: {
    whole: { x: SWING.x - 0.6, from, to: SWING.x + 2.6 }, far: [from, AT.clock + 0.8], level: [from, AT.clock + 0.8, (y) => Math.min(y, 2.1)],
    across: [12.5, 0.5, 1],
  },
  create({ moving }) {
    const swing = createSwing(), { x, y } = seat(swing)
    return { swing, seatBody: moving(x, y, SWING.half * 2, SWING.thickness) }
  },
  handles: (sim, reaches) => (reaches(SWING.crankX) ? 'crank' : null),
  work: { crank: ({ swing }) => { turnCrank(swing) } },
  keep(sim, { swing }) {
    Object.assign(sim.swing, swing)
    sim.seatBody.setTranslation(seat(sim.swing), true)
  },
  run(sim) {
    stepSwing(sim.swing, DT)
    sim.seatBody.setNextKinematicTranslation(seat(sim.swing))
  },
}
