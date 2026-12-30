import { clamp, mix, smooth } from './ease.js'
import { blend, place } from './outline.js'

// The boot from the middle of the ankle: the front from the sole up, the back from the ankle down. The third number tells on
// which side of a boot that hangs in the air a point of the front is.
const TOE = [
  [0.04, 0, -1], [0.11, 0, -1], [0.142, 0.002, -0.3], [0.147, 0.014, 0.6], [0.14, 0.024, 1], [0.143, 0.046, 1], [0.126, 0.067, 1], [0.098, 0.073, 1],
]
const HEEL = [
  [-0.054, 0.086], [-0.066, 0.056], [-0.068, 0.028], [-0.078, 0.02], [-0.079, 0], [-0.079, 0], [-0.02, 0], [-0.016, 0.014], [0.026, 0.014],
]
// Either side of the same boot when it shows the viewer its toes, from the sole up: forward, up, the share of the width.
const TIP = [
  [0.142, 0, 0.1], [0.142, 0, 0.45], [0.142, 0.002, 0.8], [0.147, 0.014, 1.05], [0.14, 0.024, 1.16], [0.143, 0.046, 1.18], [0.126, 0.067, 1.16], [0.098, 0.073, 1.12],
]
const SOLE = [[-0.068, 0.023], [0.02, 0.021], [0.14, 0.025]], SEAM = [[0.074, 0.03], [0.076, 0.055], [0.094, 0.073]]
const ROUND_SOLE = [[0.138, 0.036, -1.08], [0.147, 0.018, 0], [0.138, 0.036, 1.08]]
const ROUND_SEAM = [[0.11, 0.066, -1.05], [0.12, 0.076, 0], [0.11, 0.066, 1.05]]
const LACE = [[0.012, -0.004], [0.034, 0.003], [0.05, -0.002]], ANKLE = 0.06, BALL = 0.07, HALF = 0.042

export function drawBoot(brush, f, side) {
  const [, knee, ankle] = f.legs[side], { at, angle, bend, pitch } = f.boots[side], { c, s } = f.step, turn = c < 0 ? -1 : 1
  const half = HALF * s * turn, front = f.carried ? smooth((s - 0.7) / 0.28) * clamp(-4 * pitch) : 0
  // The toes stay on the ground while the heel comes up.
  const flex = ([x, y]) => (x <= BALL ? [x, y] : [
    BALL + (x - BALL) * Math.cos(bend) - y * Math.sin(bend), (x - BALL) * Math.sin(bend) + y * Math.cos(bend)])
  // On the ground a boot turns flat. One that hangs in the air points its toes down also while it turns to the viewer.
  const put = (point, tip, edge = 0) => {
    if (!f.carried) {
      const [x, y] = flex(point)
      return place([x * c + edge * half, y], at, angle)
    }
    const [x, y] = blend(flex(point), tip, front), aside = mix(point[2] ?? edge, edge ? edge * tip[2] : tip[2], front)
    const [ahead, up] = place([x, y - ANKLE], [0, 0], -pitch)
    return [ankle[0] + ahead * c + aside * half, ankle[1] + up]
  }
  const shin = Math.atan2(knee[0] - ankle[0], knee[1] - ankle[1])
  const shaft = (x, y) => place([x * turn, y], ankle, shin)
  // The instep folds between the foot and the shaft.
  const instep = blend(put([0.068, 0.082], [0.068, 0.082, 1.12], 1), shaft(0.056, 0.06), 0.5)
  brush.part([
    ...TOE.map((p, i) => put(p, TIP[i], 1)), instep, shaft(0.052, 0.076), shaft(0.062, 0.084), shaft(0.063, 0.102), shaft(0.054, 0.108),
    shaft(-0.053, 0.108), shaft(-0.061, 0.102), shaft(-0.06, 0.084), shaft(-0.051, 0.076), shaft(-0.05, 0.044),
    ...HEEL.map((p, i) => put(p, TIP[Math.max(0, 7 - i)], -1)),
  ], 0.011)
  brush.lines([
    SOLE.map((p, i) => put(p, ROUND_SOLE[i])), SEAM.map((p, i) => put(p, ROUND_SEAM[i])),
    [shaft(-0.054, 0.08), shaft(0, 0.076), shaft(0.055, 0.08)],
    ...[0.02, 0.038, 0.056].map((y) => LACE.map(([x, up]) => shaft(x - 0.031 * front, y + up))),
  ], 0.005)
}
