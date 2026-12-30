import { TAU } from './units.js'

// A body that is thrown off a wheel goes on turning as the wheel did. Curled up it turns faster: the spin stays the same while
// the mass comes closer to the middle. It stretches out in time to come down on its feet. Whoever is let go `low` over the ground
// has no time for that and only straightens up.
const CURL = 2.6, OPEN = 1.1

export const createTumble = (angle, speed, low) => ({ angle: ((angle % TAU) + TAU) % TAU, speed, low, curl: 0, done: false })
// `v` is the speed of the body, `landed` tells that the feet are on the ground: then it straightens itself the short way.
// Returns the frame of the body: its turn, no weight in a free fall, and the air that it flies through.
export function stepTumble(tumble, v, landed, dt) {
  const rights = landed || tumble.low, short = rights && tumble.angle < Math.PI, left = (short ? 0 : TAU) - tumble.angle
  const goal = rights || left < OPEN ? 0 : 1
  tumble.curl += (goal - tumble.curl) * (1 - Math.exp(-14 * dt))
  const turn = Math.max(1.6, tumble.speed) * (1 + (CURL - 1) * tumble.curl) * dt
  tumble.angle += rights ? left * 16 * dt : Math.min(left, turn)
  tumble.done = Math.abs((short ? 0 : TAU) - tumble.angle) < 0.02
  const c = Math.cos(tumble.angle), s = Math.sin(tumble.angle)
  return {
    angle: tumble.angle, felt: { x: 0, y: 0 }, air: { x: -(v.x * c + v.y * s) * 0.7, y: (v.x * s - v.y * c) * 0.7 },
    grounded: landed, hold: { curl: tumble.curl },
  }
}
