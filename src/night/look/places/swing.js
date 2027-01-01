import { number } from '../../lessons.js'
import { SWING, beamShift, seat } from '../../swing.js'
import { mix } from '../ease.js'
import { bar } from '../light.js'
import { crankGrip, drawSwing } from '../swing.js'

function lens({ sim, text, strokes }) {
  const { length } = sim.swing, end = seat(sim.swing), y = SWING.pivotY + 0.82
  // Measured beside the rope, so that the line does not go through the child, and written near the seat, where no hint covers it.
  const beside = SWING.half + 0.16, top = [SWING.x + beamShift(sim.swing) + beside, SWING.pivotY], foot = [end.x + beside, end.y]
  strokes([[top, foot], ...[top, foot].map(([x, at]) => [[x - 0.1, at], [x + 0.1, at]])])
  text(mix(top[0], foot[0], 0.8) + 0.18, mix(top[1], foot[1], 0.8), `${number(length)} м`, { align: 'left', size: 0.26 })
  // Whether the swing keeps time with it is for the player to see.
  text(SWING.x, y, `толчок раз в ${number(SWING.period)} с`, { size: 0.24, clear: y })
}

export const look = {
  back: drawSwing,
  casters: ({ sim, poses }) => [bar(poses.get(sim.seatBody), SWING.half, SWING.thickness)],
  lens,
  grips: { crank: crankGrip },
}
