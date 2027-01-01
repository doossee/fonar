import { G } from '../units.js'
import { pullOf } from '../star.js'
import { INK } from './parts.js'
import { HOOP, PIN, POLE } from './rig.js'
import { pathOf } from './shapes.js'

// A slack wire takes the form in which its tension balances its weight and the pull of the star. Beginning at the lowest
// point, the tension there is tried until the wire comes out at the pins.
export const LOW = PIN.y - 0.95
function halfWire(tension) {
  const step = 0.05, points = [[0, LOW]]
  let x = 0, y = LOW, tx = tension, ty = 0
  while (x < PIN.x && points.length < 200) {
    const d = Math.hypot(tx, ty), pull = pullOf(x, y)
    x += (tx / d) * step
    y += (ty / d) * step
    tx -= pull.x * step
    ty -= (pull.y - G) * step
    points.push([x, y])
  }
  return points
}
function wire() {
  let low = 1, high = 400
  for (let i = 0; i < 30; i++) {
    const middle = (low + high) / 2
    if (halfWire(middle).at(-1)[1] > PIN.y) low = middle
    else high = middle
  }
  return halfWire(high)
}
const HALF = wire()
// A loose piece leads from the pole under the end of its arm to the wire. It touches the wire at `JOINT` and is clamped there.
const JOINT = HALF.findIndex(([x]) => x > 3.08), JOINED = HALF[JOINT]
const slope = [JOINED[0] - HALF[JOINT - 1][0], JOINED[1] - HALF[JOINT - 1][1]].map((v) => v / 0.05)
const LOOSE = Array.from({ length: 29 }, (_, i) => {
  const t = i / 28, u = 1 - t, along = (a, b, c, d) => u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d
  return [along(POLE.x - 0.02, 3.56, JOINED[0] + slope[0] * 0.4, JOINED[0]), along(POLE.top - 0.02, POLE.top - 0.11, JOINED[1] + slope[1] * 0.4, JOINED[1])]
})
const mirrored = (points) => points.map(([x, y]) => [-x, y])

// The way of the weight: from the left ring over its rod into the pole and up, along the wire, and the same way down.
const UP = [[HOOP.x - HOOP.a, HOOP.tube], [POLE.x, HOOP.holder], [POLE.x, POLE.top - 0.03], ...LOOSE], OVER = HALF.slice(0, JOINT)
export const WAY = [...mirrored(UP), ...mirrored(OVER.slice(1)).reverse(), ...OVER, ...UP.toReversed()]

// The left half of the wire, from its middle to the pin.
export const LEFT = mirrored(HALF)
const WIRES = pathOf([HALF, mirrored(HALF), LOOSE, mirrored(LOOSE)])
const CLAMP = [-0.035, 0.035].map((d) => [JOINED[0] + slope[0] * d, JOINED[1] + slope[1] * d - 0.006]), CLAMPS = pathOf([CLAMP, mirrored(CLAMP)])
export function drawWire({ g }) {
  g.strokeStyle = INK
  g.lineWidth = 0.017
  g.stroke(WIRES)
  g.lineWidth = 0.036
  g.stroke(CLAMPS)
}
