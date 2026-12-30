import { TAU } from '../units.js'
import { clamp, during, mix, mixPose, smooth } from './ease.js'
import { runOf } from './gait.js'

// A pose lies in the plane of the walk, forward is positive. `x, y`: the hips from the middle of the body; `lean`, `bend`:
// the back; `nod`: the head down, `aside`: the head towards the viewer; the hands from the shoulders: `rx, ry` with the
// lantern, `lx, ly` the free one; `twist`: the right shoulder forward.
export const back = ([x, y, lean, bend, nod]) => ({ x, y, lean, bend, nod, aside: 0, twist: 0 })
const STAND = { x: -0.004, y: -0.062, lean: 0.02, bend: 0.07, nod: 0.02, aside: 0, rx: 0.235, ry: -0.155, lx: 0.02, ly: -0.29, twist: 0 }
const RISE = { x: 0.015, y: -0.03, lean: 0.1, bend: -0.12, nod: -0.22, aside: 0, rx: 0.22, ry: 0.07, lx: -0.25, ly: -0.05, twist: 0.02 }
const TUCK = { x: -0.01, y: -0.055, lean: 0.2, bend: 0.28, nod: 0.05, aside: 0, rx: 0.27, ry: 0, lx: -0.27, ly: 0.05, twist: 0 }
const HANG = { x: 0, y: -0.045, lean: 0.05, bend: 0.06, nod: 0.18, aside: 0, rx: 0.25, ry: -0.02, lx: -0.25, ly: -0.04, twist: 0 }
const DROP = { x: -0.01, y: -0.055, lean: 0.05, bend: 0.1, nod: 0.22, aside: 0, rx: 0.25, ry: 0.09, lx: -0.25, ly: 0.14, twist: 0 }
const KNEEL = { x: -0.03, y: -0.35, lean: 0.25, bend: 0.75, nod: 0.62, aside: 0, rx: 0.19, ry: -0.2, lx: 0.1, ly: -0.24, twist: 0 }
const FLOAT = { x: 0, y: -0.06, lean: -0.4, bend: -0.3, nod: -0.35, aside: 0, rx: 0.12, ry: 0.25, lx: -0.13, ly: 0.26, twist: 0 }
// How a child is held whom the wheel carries round and throws, with the places of the feet: forward, height, pitch.
// `brace`: stands with bent knees and holds the rail; `curl`: hugs the knees in a somersault.
export const HELD = {
  brace: { pose: { x: -0.035, y: -0.105, lean: 0.12, bend: 0.16, nod: 0.02, aside: 0, rx: 0.15, ry: -0.1, lx: 0.285, ly: -0.09, twist: -0.04 } },
  curl: {
    pose: { x: -0.05, y: -0.1, lean: 0.62, bend: 1.05, nod: 0.75, aside: 0, rx: 0.25, ry: -0.09, lx: 0.22, ly: -0.15, twist: 0 },
    feet: [[0.1, 0.27, -0.35], [0.04, 0.24, -0.45]],
  },
}

function moving({ phase, speed }, duty) {
  const run = runOf(speed), beat = Math.cos(phase * TAU), step = Math.cos((phase - duty / 2) * 2 * TAU)
  // A walk is highest over the standing leg, a run is lowest there.
  const rise = step * mix(0.013, -0.026, run), arm = 0.05 + 0.5 * beat * clamp(speed / 1.2)
  return {
    x: mix(0, 0.015, run), y: mix(-0.068, -0.086, run) + rise,
    lean: mix(0.05, 0.16, run) + step * 0.015, bend: mix(0.06, 0.12, run), nod: 0, aside: 0,
    rx: 0.24 - beat * mix(0.012, 0.035, run), ry: mix(-0.155, -0.12, run) - rise * 0.6,
    lx: mix(0.28 * Math.sin(arm), 0.01 + 0.18 * beat, run), ly: mix(-0.285 * Math.cos(arm), -0.17 + 0.05 * beat + 0.04 * beat * beat, run),
    twist: -beat * mix(0.012, 0.03, run),
  }
}

// What a child does who has to wait: glances round, lifts the lantern to see further, warms a hand over it, looks up.
function waiting(child) {
  const { rest, ease, time } = child, t = rest % 15.5, shift = Math.sin((rest * TAU) / 5.6) * smooth(rest / 1.5) * ease
  const pose = { ...STAND, x: STAND.x + shift * 0.017, y: STAND.y - Math.abs(shift) * 0.004, lean: STAND.lean - shift * 0.012 }
  const add = (weight, change) => { for (const key in change) pose[key] += change[key] * weight * ease }
  add(during(t, 1.4, 3, 0.35) * (1 - child.notice), { aside: 1.05, nod: -0.04 })
  add(during(t, 3.5, 5.9, 0.5), { rx: 0.015, ry: 0.27, lean: 0.07, bend: 0.06, nod: -0.05, x: -0.015, lx: -0.05, ly: 0.02 })
  // The lantern comes up to the chest and the free mitten rubs along the warm glass.
  const rub = Math.sin(time * 11) * during(t, 7.1, 8.9, 0.3)
  add(during(t, 6.4, 9.6, 0.5), { bend: 0.16, nod: 0.3, rx: 0.025, ry: 0.125, lx: 0.175 + rub * 0.006, ly: 0.075 + rub * 0.022, y: -0.008 })
  add(during(t, 10.6, 12.6, 0.6), { nod: -0.46, bend: -0.16, lean: -0.03 })
  return pose
}

// The heavier the thing, the lower the shoulders and the further behind the feet.
function pushing({ strain, time }, { gap, y }) {
  const shoulder = clamp(gap - mix(0.27, 0.285, strain), -0.09, 0.26), x = shoulder - mix(0.14, 0.23, strain)
  // What does not move is pushed in heaves, with a tremble at their height.
  const heave = Math.sin(time * 5) * strain, shake = Math.sin(time * 47) * 0.002 * Math.max(0, heave)
  const lean = Math.asin(clamp((shoulder - x) / 0.29, 0, 0.95)), height = mix(0.14, 0.035, strain) - heave * 0.012 + shake
  return {
    x: x + heave * 0.014, y: height - 0.29 * Math.cos(lean), lean: lean - 0.12, bend: 0.24 + heave * 0.05,
    nod: mix(0.05, 0.3, strain) + heave * 0.05, aside: 0,
    rx: gap - shoulder, ry: y - height, lx: gap - shoulder, ly: y - height - 0.07, twist: 0,
  }
}

// Going up, coming down and falling for long, 0..1 each, by the speed of the flight.
const flight = (fall) => ({ rise: smooth((fall - 0.8) / 2.8), drop: smooth((-fall - 0.4) / 2.8), long: smooth((-fall - 5.4) / 2.5) })
function flying({ fall, dive, jumped, time }) {
  const { rise, drop, long } = flight(fall)
  const pose = mixPose(jumped ? mixPose(TUCK, RISE, rise) : HANG, DROP, drop)
  pose.lx += Math.sin(time * 13) * 0.07 * long
  pose.ly += Math.cos(time * 13) * 0.05 * long
  return mixPose(pose, FLOAT, dive)
}
// Without grip the body rocks and the arms look for balance.
function slipping({ time }) {
  const a = time * 9.5
  return {
    x: -0.03, y: -0.1 + Math.sin(a * 2) * 0.008, lean: 0.02 + Math.sin(time * 5.1) * 0.27, bend: 0.1, nod: 0.12, aside: 0,
    rx: 0.23 + Math.cos(a) * 0.05, ry: -0.02 + Math.sin(a) * 0.1, lx: Math.cos(a) * 0.21 - 0.07, ly: 0.02 + Math.sin(a) * 0.21, twist: 0,
  }
}
// Taking and giving: the hand with the lantern goes out to the thing, and the whole body follows it. The free hand does so
// to a handle. `ahead` and `up` are the way from the shoulder, `weight` is how far the gesture has come.
export function reaching({ reach, at, face }) {
  if (!reach) return { weight: 0, ahead: 1, up: 0 }
  // What lies under the feet is reached with a bow in front of them.
  const u = 1 - reach.left / reach.time, away = (reach.x - at.x) * face, dx = away > -0.5 ? Math.max(away, 0.4) : away
  const dy = reach.y - at.y - 0.25, d = Math.hypot(dx, dy)
  return { weight: mix(reach.from, 1, smooth(u / 0.26)) * smooth((1 - u) / 0.45), ahead: dx / d, up: dy / d }
}
function reachOut(pose, child) {
  const { weight, ahead, up } = reaching(child)
  const free = child.reach.grip ? { twist: -0.05 } : { lx: -0.2, ly: -0.16, twist: 0.05 }
  const out = {
    ...pose, x: pose.x + ahead * 0.055 * (1 - child.moving), y: pose.y + Math.min(0, up) * 0.09 - 0.015,
    lean: 0.27 * Math.abs(ahead), bend: pose.bend - 0.05 - up * 0.2, nod: -Math.asin(up) * 0.45, aside: 0, ...free,
  }
  return mixPose(pose, out, weight)
}

export function choosePose(child, s, duty) {
  let pose = mixPose(waiting(child), moving(child, duty), child.moving)
  pose = mixPose(pose, slipping(child), child.slip)
  if (child.push > 0.001) pose = mixPose(pose, pushing(child, child.grab), child.push)
  pose = mixPose(pose, flying(child), child.air)
  for (const name in HELD) if (child[name] > 0.001) pose = mixPose(pose, HELD[name].pose, child[name])
  pose = mixPose(pose, KNEEL, child.down * (1 - child.air))
  const interest = mix(0.8, 0.3, smooth(child.rest - 2) * child.ease)
  pose.nod = mix(pose.nod, child.gaze, child.notice * (1 - child.push) * (1 - child.down) * interest)
  if (child.reach) pose = reachOut(pose, child)
  const { crouch, bow, hard, balance } = child
  pose.x -= bow * 0.35
  pose.y += crouch - balance * 0.018
  // After a hard fall the free hand comes down to the ground.
  pose.lean += hard * 0.42 + bow * 2.3
  pose.bend += hard * 0.3 + bow * 1.1
  pose.nod -= hard * 0.55
  // Balance: the free arm goes out against the lean of the body.
  pose.lx = mix(pose.lx, -0.21 * child.counter, balance * 0.75)
  pose.ly = mix(pose.ly, -0.1, balance * 0.75)
  return pose
}

// Places of the feet in the air: forward, height, pitch, each as [from a standing jump, what a run adds].
// Without a jump (`hang`) the toes keep reaching for the ground that has gone.
const LEADING = {
  up: [[0.03, 0.2], [-0.03, 0.24], [-1, 0.85]], tuck: [[0.08, 0.13], [0.2, 0], [-0.25, 0]],
  down: [[0.07, 0.13], [0, 0], [-0.15, 0.2]], hang: [[0.07, 0], [-0.012, 0], [-0.5, 0]],
}
const OTHER = {
  up: [[-0.05, -0.27], [-0.06, 0.1], [-1.15, 0]], tuck: [[-0.05, -0.18], [0.17, 0], [-0.85, 0]],
  down: [[-0.05, -0.08], [0.015, 0.08], [-0.35, 0]], hang: [[-0.05, 0], [-0.02, 0], [-0.75, 0]],
}
const FLOATING = [[0.12, 0.08, -0.5], [-0.05, 0.05, -0.8]]
export function flyingFeet(child) {
  const { fall, leap, dive, jumped, time } = child
  const { rise, drop, long } = flight(fall), kick = long * Math.sin(time * 9) * 0.06, at = ([still, run]) => still + run * leap
  return [LEADING, OTHER].map(({ up, tuck, down, hang }, k) => up.map((_, i) => {
    const before = jumped ? mix(at(tuck[i]), at(up[i]), rise) : at(hang[i])
    const free = mix(mix(before, at(down[i]), drop) + (i ? 0 : k ? -kick : kick), FLOATING[k][i], dive)
    return Object.keys(HELD).reduce((place, name) => (HELD[name].feet ? mix(place, HELD[name].feet[k][i], child[name]) : place), free)
  }))
}
// Places of the feet of someone who stands, and how far their heels are raised.
export function standingFeet(child) {
  const { push, strain, down, drift, reach, brace } = child
  const wide = 0.075 + clamp(Math.abs(drift) / 3) * 0.045 + brace * 0.05
  const lunge = reach && reach.left > 0.24 && reaching(child).ahead > 0 ? 0.11 : 0
  return {
    spots: [mix(mix(wide + lunge, -0.16 - 0.08 * strain, push), 0.03, down), mix(mix(-wide, -0.38 - 0.18 * strain, push), -0.04, down)],
    heels: [down * 1.25, mix(push * 0.55, 1.35, down)],
  }
}
