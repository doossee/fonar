import { DRUM, STAMP } from '../drum.js'
import { G } from '../units.js'
import { PLAYER } from '../world.js'
import { clamp, mix, mixPose, smooth } from './ease.js'
import { through } from './flow.js'
import { back } from './pose.js'

// What the child does on the falling drum, in the flight from it and at the bough: figures for `acts.js` out of the frames of
// `carried.js`. The lantern hangs on the belt here, so both hands are free.

// The hide under the feet, from the middle of the body.
const HIDE = -PLAYER.half - PLAYER.radius
// The arm opposite to the leading leg goes ahead. The hands are numbered as in the figure.
const sides = ({ lead }, fore, rear) => [0, 1].map((i) => (i === lead ? rear : fore))
const free = (of, [ahead, up], more) => ({ of, free: [ahead, up], ...more })
// A foot on the hide, which goes wherever the body goes.
const onHide = (at, pitch) => ({ of: 'hide', sole: [at, 0], pitch, stands: true })

// The stamp: a dip, then the knee and the fists go up, and all of it comes down at once. The last rows are never reached: the
// foot strikes at full speed.
const WIND_UP = [
  [0, -0.004, -0.062, 0.02, 0.07, 0.1], [0.08, -0.012, -0.092, 0.06, 0.13, 0.25], [0.19, -0.035, -0.044, -0.11, 0, 0.42],
  [0.23, -0.033, -0.043, -0.09, 0.01, 0.42], [STAMP, 0, -0.085, 0.13, 0.14, 0.38], [0.42, 0.02, -0.13, 0.25, 0.25, 0.3],
]
const FOOT = [[0, 0.08, 0, 0], [0.07, 0.08, 0.005, -0.5], [0.19, 0.14, 0.25, -0.3], [0.24, 0.14, 0.28, -0.05], [STAMP, 0.09, 0, 0], [0.4, 0.07, -0.19, 0]]
const FORE = [[0, 0.1, -0.26], [0.05, 0.08, -0.27], [0.17, 0.225, -0.1], [0.2, 0.22, -0.11], [0.26, 0.155, -0.205], [STAMP, 0.02, -0.285], [0.42, -0.09, -0.27]]
const REAR = [[0, 0.02, -0.285], [0.05, -0.03, -0.285], [0.17, -0.225, -0.13], [0.2, -0.22, -0.14], [0.26, -0.155, -0.22], [STAMP, -0.03, -0.285], [0.42, 0.08, -0.27]]
function stamp(_, child) {
  const { acting: { time, spots }, lead, hips } = child, c = Math.cos(hips), [ahead, high, pitch] = through(time, FOOT)
  const heel = -0.3 * smooth((time - 0.1) / 0.1) * smooth((STAMP - time) / 0.06), on = mix(spots[lead], ahead * c, smooth((time - 0.05) / 0.12))
  return {
    pose: back(through(time, WIND_UP)), within: 0.1, floor: HIDE,
    hands: sides(child, free('stamp', through(time, FORE), { fist: 1 }), free('stamp', through(time, REAR), { fist: 1 })),
    feet: [{ of: 'hide', sole: [on, Math.max(0, high)], pitch }, onHide(spots[1 - lead], heel)],
  }
}

// The ground goes: a look down, then everything gets light, until the child expects the springs.
const DROPS = [[0, 0.005, -0.09, 0.17, 0.16, 0.36], [0.05, 0.005, -0.105, 0.15, 0.2, 0.5], [0.18, -0.005, -0.04, 0.02, 0.03, 0.5], [0.32, -0.005, -0.03, -0.04, -0.04, 0.12], [0.47, -0.01, -0.055, 0.04, 0.07, 0.2]]
const DROP_FORE = [[0, -0.02, -0.285], [0.08, -0.04, -0.28], [0.22, 0.19, -0.2], [0.36, 0.28, -0.02], [0.47, 0.28, 0.03]]
const DROP_REAR = [[0, 0.02, -0.285], [0.08, 0.03, -0.285], [0.22, -0.18, -0.21], [0.36, -0.27, -0.04], [0.47, -0.265, 0.01]]
function fall(_, child) {
  const { acting: { time, spots }, lead } = child, light = smooth(time / 0.2) * smooth((0.47 - time) / 0.1)
  return {
    pose: back(through(time, DROPS)), within: 0.06, floor: HIDE, shrug: 0.02 * light,
    hands: sides(child, free('drop', through(time, DROP_FORE), { fist: 0.3, within: 0.12 }), free('drop', through(time, DROP_REAR), { fist: 0.3, within: 0.12 })),
    feet: [onHide(spots[lead], -0.4 * light), onHide(spots[1 - lead], -0.6 * light)],
  }
}

// The blow from below: ankles, knees and back give way, the head and the arms follow late.
const GIVES = [[0, -0.01, -0.055, 0.04, 0.07, 0.2], [0.034, -0.035, -0.15, 0.2, 0.2, 0.12], [0.067, -0.07, -0.26, 0.42, 0.42, 0.2], [0.1, -0.08, -0.3, 0.5, 0.5, 0.5], [0.133, -0.07, -0.26, 0.42, 0.42, 0.6]]
const GIVE_FORE = [[0, 0.28, 0.03], [0.034, 0.28, -0.05], [0.067, 0.24, -0.16], [0.1, 0.17, -0.24], [0.133, 0.1, -0.28]]
const GIVE_REAR = [[0, -0.265, 0.01], [0.034, -0.27, -0.05], [0.067, -0.23, -0.16], [0.1, -0.15, -0.24], [0.133, -0.08, -0.28]]
function blow(_, child) {
  const { acting: { time, spots }, lead } = child
  return {
    pose: back(through(time, GIVES)), within: 0.04, floor: HIDE,
    hands: sides(child, free('blow', through(time, GIVE_FORE)), free('blow', through(time, GIVE_REAR))),
    feet: [onHide(spots[lead], 0), onHide(spots[1 - lead], 0)],
  }
}

// Hand over hand along the bough: the hands hold it a SPAN apart, and each of them goes on by two spans while the other one
// holds. A wrist is so far below the middle of the bough, and nobody holds further from the middle of the body than FAR spans.
const SPAN = DRUM.along / 3, WRIST = 0.05, FAR = 0.55
// The weight of the body stretches the arms.
const LONG = 1.22

// Thrown up: the legs push until they are straight, the head looks for the bough. The arms are left behind and then float out.
const SOARS = [[0, -0.07, -0.26, 0.42, 0.42, 0.6], [0.06, -0.05, -0.185, 0.29, 0.27, 0.5], [0.15, -0.01, -0.07, 0.04, -0.01, 0.1], [0.26, 0.005, -0.03, -0.06, -0.14, -0.35], [0.5, 0, -0.035, -0.03, -0.1, -0.42]]
const SOAR_FORE = [[0, 0.1, -0.28], [0.08, 0.05, -0.29], [0.15, 0.06, -0.285], [0.34, 0.21, -0.17], [0.6, 0.26, -0.06]]
const SOAR_REAR = [[0, -0.08, -0.28], [0.08, -0.12, -0.27], [0.18, -0.16, -0.25], [0.35, -0.21, -0.19], [0.6, -0.25, -0.08]]
const SOAR_LEGS = [
  [[0, 0.09, -0.51, 0], [0.05, 0.06, -0.5, -0.6], [0.12, 0.03, -0.495, -1.1], [0.35, 0.07, -0.47, -0.9], [0.8, 0.1, -0.44, -0.7]],
  [[0, -0.065, -0.51, 0], [0.05, -0.05, -0.5, -0.7], [0.12, -0.04, -0.49, -1.2], [0.35, -0.08, -0.47, -1.15], [0.8, -0.12, -0.43, -1.05]],
]
// Falling back: a look down, the knees drawn up, and then the legs out for the hide.
const SINKS = back([-0.01, -0.06, 0.1, 0.12, 0.42])
const SINK_LEGS = [[0.13, -0.41, -0.25], [-0.04, -0.37, -0.7]], LAND_LEGS = [[0.1, -0.505, -0.2], [-0.075, -0.5, -0.4]]
// Arms out for the balance, each of them on a small circle of its own.
const balanced = (side, time) => free('balance', [side * (0.24 + Math.cos(time * 10 + side) * 0.03), 0.02 + Math.sin(time * 10 + side) * 0.06], { fist: 0.1, within: 0.42, side: true })
// In how many seconds the hands of somebody who is stretched can be at the bough, or at the highest place; whether that is
// near enough to reach for it.
function reachFor({ bough, v: { y } }) {
  const way = bough - 0.6, square = y * y - 2 * G * way
  return (square > 0 ? (y - Math.sqrt(square)) / G : y / G) < 0.52 && y > 0 && way - (y * y) / (2 * G) < 1.4
}
// In the flight the body opens to the viewer: that brings the far hand ahead and the near one behind, each on its own side.
const apart = ({ face }, fore, rear) => (face > 0 ? [rear, fore] : [fore, rear])
function handsInFlight(frame, child) {
  const { v, bough, slipped } = frame, { acting: { time } } = child, high = bough - WRIST
  // Too fast to take hold: the mittens knock against the bark.
  if ((v.y > 0 || slipped) && high < 0.66) return [-0.5, 0.5].map((x) => ({ of: 'bark', at: [x * SPAN, high], palm: [0.2, 1], fist: 0.6, within: 0.05 }))
  if (!slipped && reachFor(frame)) {
    const [fore, rear] = [false, true].map((side) => ({ of: 'reach', free: [0, 0.34, 0.15], palm: [0.2, 1], fist: 0, within: 0.48, side }))
    return apart(child, fore, rear)
  }
  if (slipped || v.y < 0) return apart(child, balanced(1, time), balanced(-1, time))
  return apart(child, free('soar', through(time, SOAR_FORE), { within: 0.15 }), free('soar', through(time, SOAR_REAR), { within: 0.15 }))
}
// At the bough the head stays under the wood. The arms stop whoever comes too fast: they give way, the head goes down between
// them, and the legs still fly on.
const STRETCHED = back([0, -0.15, -0.02, -0.06, -0.35]), knocked = (bough) => back([-0.03, Math.max(-0.29, bough - 0.72), 0.06, 0.14, 0.62])
function fly(frame, child) {
  // Whoever lets go of the bough is stretched already.
  const { v, comes, slipped, bough } = frame, { acting: { time, from }, hips, face } = child, falls = from.slipped, age = falls ? time + 0.5 : time
  const c = Math.cos(hips), kick = 0.03 * Math.sin(time * 8)
  const sinks = smooth((slipped ? 1.5 - v.y : -v.y) / 3.2), lands = comes?.what === 'landed' && v.y < 0 ? smooth(1 - comes.left / 0.32) : 0
  const holds = comes?.what === 'bough', knocks = !falls && (slipped || comes?.what === 'slipped')
  const near = holds || knocks ? smooth(((holds ? 0.88 : 0.76) - bough) / 0.16) : 0
  const hands = handsInFlight(frame, child), up = hands[0].of === 'reach' || hands[0].of === 'bark'
  return {
    pose: mixPose(mixPose(back(through(age, SOARS)), SINKS, sinks), holds ? STRETCHED : knocked(bough), near), within: falls ? 0.25 : 0.05, hands,
    shrug: up ? 0.03 : 0, long: up ? LONG : 1, overhead: up, turn: Math.PI / 2 - face * (Math.PI / 2 - (up ? 0.9 : 0)),
    feet: SOAR_LEGS.map((rows, i) => {
      const [ahead, high, pitch] = through(age, rows).map((x, j) => mix(mix(x, SINK_LEGS[i][j], sinks), LAND_LEGS[i][j], lands))
      return { of: 'fly', ankle: [(ahead + kick * (i ? -1 : 1) * (1 - lands)) * c, high], pitch }
    }),
  }
}

function handOn({ bough, along }, i, moves, { time, hands }) {
  const at = along / SPAN + 0.5, n = (at - i - FAR) / 2, held = Math.floor(n), way = clamp((n - held) / (1 - FAR)), off = Math.sin(way * Math.PI) * moves
  // Whoever stops in the middle of it takes the bough at the nearest place.
  const next = held + Math.round(way), rests = clamp(i + 2 * next - at, -FAR, FAR), ahead = mix(rests, i + 2 * (held + smooth(way)) - at, moves)
  return { of: `bough ${next}`, at: [ahead * SPAN, bough - WRIST - 0.07 * off], palm: [0.15 + off * 0.4, 1], fist: 1 - off * 0.8, within: hands[i].of === 'down' ? 0.3 : time < 0.1 ? 0.08 : 0.2 }
}
// Where the feet find the cliff, from the axis of the drum, and on which part of the way along the bough they go there.
const STEPS = [{ from: 0.5, to: 0.88, place: DRUM.shaft + 0.15 }, { from: 0.84, to: 1.1, place: DRUM.shaft + 0.36 }]
function footOver(along, i, { x, y, pitch }) {
  const { from, to, place } = STEPS[i], s = clamp((along - from) / (to - from)), way = smooth(s), at = place - along
  if (s === 1) return { of: 'hang', sole: [at, 0], pitch: -clamp((-at - 0.02) * 3.5, 0, 0.8), stands: true }
  return { of: 'hang', ankle: [mix(x, at, way), mix(y, -0.51, way) + 0.11 * Math.sin(s * Math.PI)], pitch: mix(pitch, 0.1 * (1 - way), smooth(s * 1.6)) }
}
// The hands come down as soon as the feet carry: first the one that would have to go on.
const LETS_GO = [1.17, 1.05], DOWN = [[0.04, -0.285], [0.17, -0.22]]
function hang(frame, child) {
  const { along } = frame, { acting: { time, pace }, yaw } = child, moves = clamp(Math.abs(pace) / 0.8), part = along / SPAN, wave = Math.cos(part * Math.PI)
  const up = smooth((along - 0.9) / 0.27), sways = (0.3 * Math.exp(-2 * time) * Math.sin(5.4 * time) + 0.025 * Math.sin(3.3 * time)) * (1 - up)
  const y = mix(mix(-0.155, -0.14 - 0.022 * Math.sin(part * Math.PI) ** 2, moves), -0.06, up), turn = mix(0.55 + 0.4 * wave, 0, up)
  const stride = moves * (0.28 * Math.cos(part * Math.PI * 2) + 0.05) + sways, hip = 0.15 * sways * Math.cos(yaw)
  const leg = (long, angle, pitch) => ({ x: hip + Math.sin(angle) * long, y: y - Math.cos(angle) * long, pitch })
  // On the way the head leans back, most of all under the hand that holds, or it would hide both hands.
  const under = Math.sin(part * Math.PI) ** 2 * moves * (1 - up), leans = (0.22 + 0.3 * under) * moves * (1 - up)
  const nod = mix(mix(-0.35, 0.06, smooth(time / 0.6)), 0.3, smooth((along - 0.3) / 0.3) * (1 - up)) - leans
  // The body stays turned to the cliff. On the way back the child looks over the shoulder at the hand that goes ahead.
  const returns = smooth((-pace - 0.15) / 0.5), looks = mix(0.25, 2.2, returns)
  return {
    pose: {
      ...back([0.15 * sways - 0.03 * under, y - 0.02 * under, 0.1 * up - 0.5 * sways - 0.12 * under, 0.07 * up, mix(nod, 0.2, returns)]),
      aside: (looks - turn) / Math.cos(turn), twist: (0.025 - 0.055 * wave) * (1 - up),
    },
    within: 0.2, soft: 1 - up, shrug: 0.03 * (1 - up), long: mix(LONG, 1, up), overhead: along < LETS_GO[1], turn,
    hands: [0, 1].map((i) => (along > LETS_GO[i] ? free('down', DOWN[i], { within: 0.3 }) : handOn(frame, i, moves, child.acting))),
    feet: [leg(0.445, stride + 0.05, -0.8), leg(0.42, stride * 0.7 - 0.14, -1)].map((hangs, i) => footOver(along, i, hangs)),
  }
}

export const DRUMWORK = { stamp, fall, blow, fly, hang }
