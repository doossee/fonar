import { TAU } from '../units.js'
import { polar, rect } from './shapes.js'
import { part, stamp } from './tackle.js'

// What takes the loads home when the ride is over: a rope on a drum that hangs under a beam, and beside the drum a small motor
// whose roller presses on its rim.
const MOTOR = { r: 0.08, roller: 0.045, foot: 0.112 }
const HOUSING = part(({ shape, line, ring, rivets }) => {
  const { r, foot } = MOTOR
  shape(Array.from({ length: 96 }, (_, i) => polar(r + (i % 4 < 2 ? 0.006 : 0), (i / 96) * TAU)))
  shape(rect(-0.045, 0, 0.045, foot))
  shape(rect(-0.085, foot - 0.018, 0.085, foot))
  shape(rect(-0.026, -r - 0.032, 0.036, 0))
  shape(rect(-0.033, -r - 0.042, 0.043, -r - 0.03))
  ring(0, 0, r * 0.78)
  line([[-0.08, foot - 0.017], [0.08, foot - 0.017]])
  rivets([[-0.065, foot - 0.009], [0.065, foot - 0.009]], 0.006)
})
// `at` is the side of the rim on which the roller presses, `travel` how far the rim has gone past it.
export function drawMotor(pen, { x, y, rim }, at, travel) {
  const [dx, dy] = polar(rim + MOTOR.roller, at)
  pen.frame(x + dx, y + dy, 0, () => stamp(pen, HOUSING))
  pen.wheel(x + dx, y + dy, MOTOR.roller, -travel / MOTOR.roller, { spokes: 3, rim: 0.3, hub: 0.4 })
}
// The strap that carries the axle (x, y) of a wheel under a beam.
export const hanger = (x, y, beam) => part(({ shape, ring }) => {
  shape([[x - 0.022, y - 0.026], [x + 0.022, y - 0.026], [x + 0.028, beam], [x - 0.028, beam]])
  ring(x, y, 0.011)
})
