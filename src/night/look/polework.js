import { STAR } from '../star.js'
import { G, TAU } from '../units.js'
import { clamp, mix, smooth } from './ease.js'
import { through } from './flow.js'
import { back } from './pose.js'
import { HOOP, POLE } from './rig.js'

// What the child does on the icy poles of the star and in the flight between them: figures for `acts.js` out of the frames
// of `carried.js`.

const { step: MARK } = STAR
// The wrist stays so far before the bar that the fist closes round it. The lower hand holds it so high, the upper one a mark
// higher.
const FIST = 0.034, LOW = 0.075
const CLING = back([-0.02, -0.075, -0.07, 0.06, 0])
const isOdd = (mark) => Math.abs(Math.round(mark)) % 2 === 1

// How far the head goes down to see a place.
const gaze = ([x, y], most = 0.95) => clamp(-Math.atan2(y - 0.42, Math.max(0.2, Math.abs(x))), -most, 0.7)
const grip = (bar, dir, y, more) => ({ of: 'bar', at: [bar - dir * FIST, y], palm: [1, 0.22], fist: 1, ...more })
// Shins and boots round the bar, the leading leg above the other one.
const clamped = (bar, dir, [front, rear] = [0, 0], more) => [
  { of: 'bar', ankle: [bar + dir * 0.005, -0.4 + front], pitch: -0.6, ...more },
  { of: 'bar', ankle: [bar - dir * 0.03, -0.445 + rear], pitch: -0.85, ...more },
]

// The blue ring round the end of the pole lies as high as the star: on the way from the bank and back the knees go up, and the
// boots pass over its outer edge.
const EDGE = HOOP.x + HOOP.a - POLE.x
function overRing(bar, side, star, foot) {
  if (!foot.ankle) return foot
  const [x, y] = foot.ankle, near = smooth(1.7 - Math.abs(x - bar - side * EDGE) / 0.2), rise = Math.max(0, star[1] + 0.17 - y) * near
  return { ...foot, ankle: [x, y + rise], pitch: mix(foot.pitch, Math.max(foot.pitch, -0.25), smooth(rise / 0.12)) }
}

// Hand over hand: each hand goes on by two marks while the other one holds, up and down in the same way. The free hand
// arrives at the odd marks, the one with the lantern at the even ones.
function handOn(up, odd) {
  const k = up - (odd ? 0 : 1), under = Math.floor(k / 2) * 2, way = clamp((k - under - 0.1) / 0.76)
  return { y: LOW + (under + 2 * smooth(way) + (odd ? 0 : 1) - up) * MARK, off: Math.sin(way * Math.PI) }
}
const handsAt = (bar, dir, up, rise = 0) => [false, true].map((odd) => {
  const { y, off } = handOn(up, odd)
  return grip(bar - dir * 0.02 * off, dir, y + rise, { palm: [1, 0.22 + off * 0.5], fist: odd ? 1 - off * 0.8 : 1 })
})
// The legs follow like a caterpillar: they stretch while the feet hold, then the feet are drawn after.
const feetAt = (up) => [0.08, 0].map((late) => (Math.floor(up) + smooth((up - Math.floor(up) - 0.2 - late) / 0.72) - up) * MARK)

// Whoever turns round quickly draws the arms in.
const drawnIn = ([ahead, up, aside], yaw) => [ahead * (1 - 0.35 * Math.sin(yaw)), up, aside]

// From the ground: a dip, the push of the legs and a long reach. The hands are on the bar before the body stops.
const LEAP = [[0, -0.004, -0.062, 0.02, 0.07, 0.02], [0.27, -0.005, -0.15, 0.32, 0.2, -0.12], [0.52, 0.03, -0.03, 0.27, -0.04, -0.22], [0.78, -0.02, -0.055, -0.02, 0.05, -0.12], [1, -0.02, -0.075, -0.07, 0.06, 0]]
const LEAP_HANDS = [[[0, 0.23, -0.155], [0.25, 0.17, -0.18], [0.55, 0.22, -0.06]], [[0, 0.02, -0.285], [0.3, 0.16, -0.22], [0.6, 0.27, 0.02]]]
const GRAB = 0.34
function grab({ pole: [bar], star, up, comes: { left, then } }, { acting, yaw }) {
  const dir = Math.sign(bar), s = 1 - left / GRAB, ends = (then.y - then.base) / MARK, holds = handsAt(bar, dir, ends, (ends - up) * MARK)
  const faces = Math.cos(yaw) * dir > 0
  const leaps = LEAP_HANDS.map((rows) => ({ of: 'leap', free: drawnIn(through(s, rows), yaw), within: 0.14 }))
  const hands = holds.map((hold, i) => ((faces && s > (i ? 0.3 : 0.4)) || !acting.stood ? { ...hold, within: 0.18 } : leaps[i]))
  // The feet push off until the legs are straight, trail behind and swing past the bar, before they clasp it.
  const gone = Math.abs(bar - acting.from.pole[0])
  const feet = [0, 1].map((i) => {
    if (acting.stood && gone < (i ? 0.3 : 0.17)) return { of: 'ground', stands: gone < 0.12, pitch: -1.05 * smooth((gone - 0.02) / 0.2) }
    if (s > (i ? 0.66 : 0.58)) return { of: 'swing', ankle: i ? [dir * 0.17, -0.4] : [dir * 0.24, -0.32], pitch: i ? -0.7 : -0.35, within: 0.14 }
    return { of: 'leap', ankle: i ? [-dir * 0.22, -0.42] : [dir * 0.06, -0.36], pitch: i ? -1.1 : -0.45, within: 0.13 }
  }).map((foot) => overRing(bar, -dir, star, foot))
  const pose = acting.stood ? back(through(s, LEAP)) : CLING
  return { pose: { ...pose, nod: mix(pose.nod, gaze(star), smooth(s * 1.6 - 0.6)) }, hands, feet, within: 0.08 }
}
function hold({ up, pole: [bar], star, v }, { time }) {
  const dir = Math.sign(bar), climbs = clamp(v.y / 0.8, -1, 1), part = up - Math.floor(up), pull = Math.sin(part * Math.PI) ** 2
  const nod = mix(gaze(star), climbs > 0 ? -0.35 : 0.4, Math.abs(climbs) * 0.7)
  // Every hand draws the body up in a pull of its own.
  const y = CLING.y - Math.sin(part * TAU) * 0.014 + Math.sin(time * 1.9) * 0.003, twist = pull * (isOdd(Math.floor(up)) ? 0.03 : -0.03)
  const pose = { ...CLING, x: CLING.x - pull * 0.015, y, lean: CLING.lean + pull * 0.05, nod, twist }
  return { pose, hands: handsAt(bar, dir, up), feet: clamped(bar, dir, feetAt(up)), within: 0.2, soft: 1 }
}

// One hand takes the cord and draws it down, the other holds the pole.
function tug(frame, child) {
  const figure = hold(frame, child), { cord: [x, y], pole: [bar] } = frame, dir = Math.sign(bar), drawn = 0.16 * smooth((child.acting.time - 0.14) / 0.14)
  const free = isOdd(frame.up) ? 0 : 1
  figure.pose = { ...figure.pose, lean: figure.pose.lean + 0.12, nod: mix(figure.pose.nod, -0.1, 0.7) }
  figure.hands = figure.hands.map((hand, i) => (i === free ? { of: 'cord', at: [x - dir * 0.02, y - drawn], palm: [0.4, 1], fist: 1, within: 0.13 } : hand))
  return figure
}
// The hands stay as they are while the bar runs through them, half open, until its end.
function sliding(bar, dir, start) {
  const upper = isOdd(start) ? 1 : 0
  return [0, 1].map((i) => grip(bar, dir, LOW + (i === upper ? MARK : 0), { of: 'slide', palm: [1, 0.45], fist: i ? 0.45 : 0.85, within: 0.1 }))
}
function slide({ pole: [bar], start }, { acting }) {
  const dir = Math.sign(bar), falls = smooth(acting.time / 0.4)
  const legs = [{ of: 'slide', ankle: [bar - dir * 0.02, -0.41 - falls * 0.03], pitch: -0.75 }, { of: 'slide', ankle: [bar - dir * 0.13, -0.44], pitch: -1 }]
  return { pose: back([-0.035, -0.06 + falls * 0.015, -0.05, 0.2, 0.62]), hands: sliding(bar, dir, start), feet: legs, within: 0.22 }
}

// Without weight the body opens slowly and is never quite still. It turns round to the viewer while it goes by under the star.
function floating({ star }, { time, yaw }) {
  const wave = (rate, late, size) => Math.sin(time * rate + late) * size, c = Math.cos(yaw), s = Math.sin(yaw)
  // The lantern floats out from the hand.
  const away = c * 0.95 + wave(0.8, 1, 0.35)
  const leg = (i, ahead, up, pitch, within) => ({ of: 'float', ankle: [ahead * c + (i ? 0.07 : -0.07) * s, up], pitch, within })
  return {
    pose: { ...back([0, -0.05 + wave(1.1, 0, 0.006), -0.06 + wave(0.9, 1, 0.07), -0.02 + wave(1.25, 0.5, 0.09), gaze(star)]), twist: wave(0.8, 2, 0.02) },
    hands: [
      { of: 'float', free: [0.23 + wave(1.3, 0, 0.03), -0.02 + wave(1.7, 1, 0.05), 0.14], palm: [1, 0.1], fist: 1, within: 0.8 },
      { of: 'float', free: [-0.25 + wave(1.1, 2, 0.03), 0.01 + wave(1.45, 0, 0.08), 0.24], fist: 0.1, within: 0.9 },
    ],
    feet: [
      leg(0, 0.13 + wave(1.2, 0, 0.05), -0.42 + wave(1.6, 2, 0.02), -0.5 + wave(1.3, 1, 0.15), 0.8),
      leg(1, -0.18 + wave(1.2, 2.6, 0.05), -0.38 + wave(1.45, 0, 0.03), -1 + wave(1.1, 0, 0.15), 0.95),
    ],
    turn: Math.PI * smooth(0.5 - star[0] / 4.4), within: 0.7, loose: 1.6, adrift: { x: 3 * Math.sin(away), y: -3 * Math.cos(away) },
  }
}
function flight(frame, child) {
  const { pole: [bar, end], start, comes } = frame, { from, time } = child.acting, figure = floating(frame, child)
  if (comes?.what === 'caught' || comes?.what === 'flewby') return reach(frame, figure)
  if (comes?.what === 'burns') return { ...figure, ...shielded(child, smooth(1.1 - comes.left / 0.6)), within: 0.4 }
  if (time < 0.2) figure.hands = sliding(bar, Math.sign(from.pole[0]), start).map((hand, i) => (hand.at[1] > end + 0.02 ? hand : figure.hands[i]))
  return figure
}
// The arms go up for the other pole, and the hands take it as high as they can. They come down when the body has swung clear
// of the bar. `mark` is where it will come to rest: the hand that is the upper one there takes the bar above the other.
const taken = (bar, dir, mark, time) => [0, 1].map((i) => {
  const upper = i === (isOdd(mark) ? 1 : 0), down = smooth((time - (upper ? 0.05 : 0.1)) / 0.32)
  return grip(bar, dir, upper ? mix(0.51, LOW + MARK, down) : mix(0.43, LOW, down), { of: 'catch', palm: [mix(0.4, 1, down), mix(1, 0.3, down)], fist: i ? 0.7 : 1, within: 0.12 })
})
const restOf = ({ vy, y }) => (y + vy ** 2 / (2 * G)) / MARK
function reach({ pole: [bar, end], comes: { left, then } }, figure) {
  // On the way back round the star the pole goes by first, and nobody can take it behind their back.
  const dir = -Math.sign(then.x), ahead = bar * dir > -0.12, near = taken(bar, dir, restOf(then), 0), hands = near.map((hand, i) => {
    const free = hand.at[1] > 0.45 ? [0.08, 0.28] : [0.15, 0.22]
    return ahead && end < hand.at[1] - 0.05 ? hand : { of: 'reach', free, palm: [0.4, 1], fist: i ? 0 : 1, within: 0.52 }
  })
  return { ...figure, pose: { ...figure.pose, nod: mix(figure.pose.nod, -0.5, smooth(1 - left / 0.5)) }, hands }
}
function catching({ pole: [bar], up, side, comes }, { acting }) {
  const dir = -side, ends = comes ? (comes.then.y - comes.then.base) / MARK : up
  const hands = comes && comes.left < 0.08 ? handsAt(bar, dir, ends, (ends - up) * MARK).map((hand) => ({ ...hand, within: 0.14 })) : taken(bar, dir, ends, acting.time)
  const swings = [{ of: 'swing', ankle: [dir * 0.27, -0.33], pitch: -0.4, within: 0.25 }, { of: 'swing', ankle: [dir * 0.2, -0.41], pitch: -0.7, within: 0.28 }]
  const feet = acting.time < 0.16 ? swings : clamped(bar, dir, [0, 0], { of: 'catch', within: 0.25 })
  return { pose: CLING, within: 0.3, soft: 1, feet, hands }
}

// Off the pole with a turn to the bank, by way of the viewer: the hand that is on the side of the pole then lets go last. The
// leading foot is on the bank first, the other one closes up.
const HOP = 0.42
const HOP_BACK = [[0, 0.01, -0.09, 0.05, 0.12, 0.1], [0.35, 0.03, -0.04, 0.2, 0, 0.2], [0.75, 0, -0.055, 0.06, 0.08, 0.3], [0.9, -0.01, -0.095, 0.09, 0.12, 0.2], [1, -0.02, -0.115, 0.13, 0.15, 0.14]]
const HOP_HANDS = [[[0.1, 0.18, 0.02, 0], [0.35, 0.2, -0.17, 0.02], [0.6, 0.2, -0.17, 0.02], [1, 0.235, -0.13, 0]], [[0.2, 0.15, -0.05, 0.2], [0.45, 0.07, -0.16, 0.2], [0.75, -0.04, -0.24, 0.1], [1, -0.1, -0.25, 0]]]
function hop({ side, pole: [bar], star, bank: [x, y], comes: { left } }, { yaw }) {
  const s = 1 - left / HOP, legs = clamped(bar, -side), holds = handsAt(bar, -side, 1), last = side < 0 ? 1 : 0, turns = smooth(s / 0.65)
  const step = (place, lands, rise, pitch) => ({
    of: 'step', ankle: [x + side * place, y + 0.06 + rise * smooth((lands - s) / 0.45)], pitch: pitch * smooth((lands + 0.06 - s) / 0.3), stands: s > lands, within: 0.24,
  })
  // First the knees go up, so that the boots come out over the blue ring.
  const tuck = (ahead, up) => ({ of: 'tuck', ankle: [side * ahead, star[1] + up], pitch: -0.3, within: 0.1 })
  return {
    pose: back(through(s, HOP_BACK)), turn: Math.PI * (side > 0 ? 1 - turns : turns), within: 0.18, floor: y,
    hands: holds.map((hold, i) => (i === last && s < 0.24 ? hold : { of: 'hop', free: drawnIn(through(s, HOP_HANDS[i]), yaw), within: i === last ? 0.24 : 0.38 })),
    feet: [
      s < 0.12 ? legs[0] : s < 0.42 ? tuck(-0.02, 0.17) : step(-0.075, 0.98, 0.1, -0.6),
      s < 0.03 ? legs[1] : s < 0.3 ? tuck(0.15, 0.2) : step(0.085, 0.9, 0.1, 0.25),
    ],
  }
}

// Before the light: the arms go up before the face, the knees are drawn up to the chest and the head goes down behind them.
function shielded({ yaw }, tight) {
  const c = Math.cos(yaw)
  return {
    of: 'shield', pose: back([mix(-0.02, -0.05, tight), -0.06, mix(0.1, 0.5, tight), mix(0.25, 1.05, tight), mix(0, 0.6, tight)]),
    hands: [{ of: 'shield', free: [0.14, 0.13], palm: [0.1, 1], fist: 1 }, { of: 'shield', free: [0.17, 0.2], palm: [-0.2, 1], fist: 0.2 }],
    feet: [{ of: 'shield', ankle: [c * mix(0.12, 0.1, tight), mix(-0.4, -0.25, tight)], pitch: -0.5 }, { of: 'shield', ankle: [c * 0.03, mix(-0.43, -0.29, tight)], pitch: -0.8 }],
  }
}
// Thrown with the back against the wall of the pit: the head flies on until it meets the wall as well, the arm with the lantern
// is flung up and over last, and then the child drifts off without strength. The last number tells how flat the back lies.
const STRUCK = [
  [0, 0, -0.05, -0.05, -0.05, -0.1, 0.3], [0.06, -0.035, -0.06, -0.03, -0.2, -0.45, 1], [0.13, -0.04, -0.1, 0.02, -0.12, -0.42, 1],
  [0.32, 0, -0.1, 0.12, 0.45, 0.5, 0.4], [0.7, 0.01, -0.08, 0.08, 0.4, 0.66, 0], [1.1, 0, -0.07, 0.05, 0.3, 0.55, 0],
]
const STRUCK_HANDS = [
  [[0, 0.23, -0.02, 0.14], [0.07, 0.17, 0.2, 0.12], [0.15, -0.08, 0.28, 0.08], [0.23, -0.1, 0.25, 0.08], [0.5, 0.13, 0.19, 0.1], [0.9, 0.17, 0.05, 0.1]],
  [[0, -0.25, 0.01, 0.2], [0.09, -0.27, 0.04, 0.1], [0.17, -0.25, -0.05, 0.1], [0.45, -0.1, -0.2, 0.12], [0.9, 0.05, -0.24, 0.1]],
]
const STRUCK_FEET = [
  [[0, 0.1, -0.4, -0.5], [0.07, 0.2, -0.37, -0.2], [0.16, 0.22, -0.33, -0.2], [0.4, 0.15, -0.39, -0.5], [0.9, 0.08, -0.45, -0.9]],
  [[0, -0.1, -0.4, -0.8], [0.07, -0.02, -0.42, -0.3], [0.16, 0.08, -0.41, -0.4], [0.4, 0.02, -0.44, -0.8], [0.9, -0.05, -0.46, -1.1]],
]
function struck({ angle }, { acting: { time }, yaw }) {
  const c = Math.cos(yaw), [x, y, lean, bend, nod, flat] = through(time, STRUCK), feet = STRUCK_FEET.map((rows) => {
    const [ahead, up, pitch] = through(time, rows)
    return { of: 'struck', ankle: [ahead * c, up], pitch }
  })
  return {
    pose: back([x, y, lean + clamp(angle * c, -0.45, 0.45) * flat, bend, nod]), feet, within: 0.06,
    hands: STRUCK_HANDS.map((rows, i) => ({ of: 'struck', free: through(time, rows), fist: i ? 0.2 : 1 })),
  }
}
function gone(frame, child) {
  if (frame.why === 'burns') return { ...shielded(child, 1), within: 0.3 }
  return frame.why === 'hits' ? struck(frame, child) : floating(frame, child)
}

export const POLEWORK = { grab, hold, tug, slide, flight, catch: catching, hop, gone }
