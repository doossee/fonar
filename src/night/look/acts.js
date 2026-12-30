import { G, TAU } from '../units.js'
import { DRUMWORK } from './drumwork.js'
import { clamp, near } from './ease.js'
import { BALL, HEEL } from './gait.js'
import { POLEWORK } from './polework.js'
import { createWake, goOver } from './flow.js'

// What a machine makes the child do. A movement returns a figure:
// - `pose` is the back as in `pose.js`; `turn` the body round the vertical axis, `shrug` lifts the shoulders, `long` stretches
//   the arms, `overhead` tells that they are up, and `soft` how much the body swings under what it holds;
// - a hand is `free`, so far ahead, up and aside of its shoulder, or it holds a place `at` something; with `side` it comes there
//   round the side of the body; `palm` is where the fingers point, `fist` how far they are closed;
// - a foot has its `ankle` somewhere, or its `sole` at a place and a height over the ground, or stays where it is on the ground;
//   it `stands` when it carries the body.
// `of` names what a part of the body does: when that changes, it comes over to the new movement `within` so many seconds, each
// part on its own: a hand can still hold what the feet have already left.
const MOVES = { ...POLEWORK, ...DRUMWORK }
const BACK = ['x', 'y', 'lean', 'bend', 'nod', 'aside', 'twist']
// After an act the child comes back to standing within so many seconds.
const AFTER = 0.35
// The longest way from a shoulder to a wrist, and the direction in which no arm goes round: behind the back and up.
const ARM = 0.304, BEHIND = 2.2
// Whoever hangs on something does not start and stop with it: the body stays behind and swings past. For the way aside and
// up: how stiff that is, how soon it is over, and how much of the speed the body takes.
const SOFT = [{ rate: 10, calm: 0.4, share: 0.25 }, { rate: 17, calm: 0.55, share: 1 }]
// The hardest push that the body gives way to, and the hardest that hanging things feel (m/s²).
const HARD = 75, TUG = 22
// The air that streams along a body goes round it, and so much of it blows away from the back: more when it comes from below
// and meets the head. Wind from behind (m/s) presses what hangs there to the coat and hardly moves it.
const ASIDE = 0.45, ROUND_HEAD = 1, SHIELDED = 1.2
// Without weight a scarf would roll up: this draws it out behind the back and down (m/s²). After a landing it would roll up on
// the back: so much of the speed of the fall the air keeps for a moment, and blows past the body.
const DRAWN = 2.6, PASSING = 0.5

export const createActing = () => ({
  // The act that goes on and how long already, or how long there has been none; where the machine and the feet were when it
  // began, and whether the child stood on the ground. `pace` is the speed along a bough without its jerks.
  name: null, time: 1, from: null, spots: [0, 0], stood: true, v: [0, 0], angle: 0, pace: 0, felt: { x: 0, y: 0 }, air: { x: 0, y: 0 },
  give: [[0, 0], [0, 0]], back: createWake(), hands: [createWake(), createWake()], palms: [createWake(), createWake()], feet: [createWake(), createWake()],
})

// The wind that the scarf on the back feels.
function windAt({ x, y }, c) {
  const share = 1 - 0.7 * clamp((x * c) / SHIELDED)
  return { x: x * share - Math.max(-y * ASIDE, y * ROUND_HEAD) * c, y: y * share }
}
function feltBy(pull, pushed, c) {
  const [x, y] = [pull.x, pull.y].map((a, i) => clamp(a, -TUG, TUG) - clamp(pushed[i], -TUG, TUG)), drawn = DRAWN * (1 - clamp(Math.hypot(x, y) / G))
  return { x: x - drawn * c, y: y - drawn }
}
// The speed of the last step as the body sees it, which has turned by `turn` since then.
function speedBefore({ v: [x, y] }, turn) {
  const c = Math.cos(turn), s = Math.sin(turn)
  return [x * c + y * s, y * c - x * s]
}
// Begins the act that the machine tells, or goes on with it, and returns the figure.
export function perform(child, frame, dt) {
  const { acting } = child, { act, pull } = frame, speed = [frame.v.x, frame.v.y]
  if (!acting.name) {
    Object.assign(acting, { v: [child.v.x, child.v.y], angle: 0, give: [[0, 0], [0, 0]] })
    child.lead = child.feet[0].x * child.face >= child.feet[1].x * child.face ? 0 : 1
    child.reach = null
  }
  if (acting.name !== act) Object.assign(acting, { name: act, time: 0, from: frame, spots: child.feet.map(({ x }) => x), stood: child.grounded })
  const before = speedBefore(acting, frame.angle - acting.angle), pushed = speed.map((v, i) => clamp((v - before[i]) / dt, -HARD, HARD))
  acting.give = acting.give.map(([x, v], i) => {
    const { rate, calm, share } = SOFT[i], next = v - (pushed[i] * share + rate * rate * x + 2 * calm * rate * v) * dt
    return [x + next * dt, next]
  })
  acting.time += dt
  acting.pace = near(acting.pace, speed[0], 6, dt)
  const figure = MOVES[act](frame, child), c = Math.cos(child.yaw), felt = feltBy(pull, pushed, c)
  Object.assign(acting, { v: speed, angle: frame.angle, felt, air: windAt(frame.air, c) })
  for (const part of [...figure.hands, ...figure.feet]) part.within ??= figure.within
  return figure
}
// The act is over: returns the speed with which the feet meet the ground, or null when there was no act.
export function endAct({ acting }, dt) {
  acting.time += dt
  if (!acting.name) return null
  Object.assign(acting, { name: null, time: 0 })
  return Math.max(0, -acting.v[1])
}

// The air round someone who has just come out of an act.
export const airAfter = ({ acting: { v, time }, yaw }) => ({ x: Math.min(0, v[1]) * PASSING * Math.cos(yaw) * clamp(1 - time / 0.5), y: 0 })

// The back of the figure, or of the pose of someone on their own feet.
export function backOf({ acting, yaw, crouch }, pose, figure, dt) {
  const { soft = 0, within, of } = figure ? { of: acting.name, ...figure } : { of: null, within: AFTER }, [[aside], [up]] = acting.give, c = Math.cos(yaw)
  // The hips swing under the hands, and the shoulders stay over them.
  const moved = soft ? { ...pose, x: pose.x + aside * c * soft, y: pose.y + up * soft, lean: pose.lean - aside * c * soft * 2.6 } : pose
  // The knees give way at once when the feet meet the ground, whatever the back is still doing.
  const knees = figure ? 0 : crouch
  const now = goOver(acting.back, { of, at: BACK.map((key) => (key === 'y' ? moved.y - knees : moved[key])), within }, dt)
  return { ...pose, ...Object.fromEntries(BACK.map((key, i) => [key, now[i] + (key === 'y' ? knees : 0)])) }
}

// The same angle, counted so that a way between two of them never leads round behind the back.
const unwound = (angle) => angle - TAU * Math.floor((angle + BEHIND) / TAU)
// A hand goes on a curve round its shoulder and turns with the body. So its place is kept as an angle and a distance in the
// plane of the walk, and how far aside of that it is. `z` is how much nearer to the viewer than the shoulder it is.
export function handOf({ acting, yaw, long: stretched }, i, [sx, sy], [x, y, z = 0], { of = null, within = AFTER, side } = {}, dt) {
  const wake = acting.hands[i], c = Math.cos(yaw), s = Math.sin(yaw), ahead = (x - sx) * c + z * s
  const a = Math.atan2(ahead, sy - y), same = wake.goal && of === wake.of, before = same ? wake.goal : side && wake.last
  const angle = before ? before[0] + Math.atan2(Math.sin(a - before[0]), Math.cos(a - before[0])) : unwound(a)
  if (wake.last && !before) wake.last = [unwound(wake.last[0]), ...wake.last.slice(1)]
  const at = [angle, Math.min(Math.hypot(ahead, y - sy), ARM * stretched), (x - sx) * s - z * c], [now, long, aside] = goOver(wake, { of, at, within }, dt)
  if (!wake.off) return [x, y, z]
  return [sx + Math.sin(now) * long * c + aside * s, sy - Math.cos(now) * long, Math.sin(now) * long * s - aside * c]
}
// The direction of the fingers and how far the hand is closed. `palm` is how far forward and up they point in the figure.
export function palmOf({ acting, yaw }, i, [x, y, closed], { of = null, within = AFTER, palm, fist = closed } = {}, dt) {
  const at = palm ? [palm[0] * Math.cos(yaw), palm[1], fist] : [x, y, fist]
  return goOver(acting.palms[i], { of, at, within }, dt)
}

// The place of a boot whose ankle is at x, y from the middle of the body; `tall` is the height of the middle over the ground.
function soleUnder([x, y], pitch, c, tall) {
  const angle = -pitch * c, pivot = (pitch > 0 ? HEEL : BALL) * c, ax = x - 0.06 * Math.sin(angle), ay = y - 0.06 * Math.cos(angle)
  return [ax - pivot * (1 - Math.cos(angle)), ay + tall - pivot * Math.sin(angle), pitch]
}
// Puts the feet to the places of the figure. What stays on the ground goes back under the body with it.
export function setFeet({ acting, feet, lead, hips }, figure, tall, dt) {
  feet.forEach((foot, i) => {
    const { of, ankle, sole, pitch, within } = figure.feet[i === lead ? 0 : 1], [vx, vy] = acting.v, wake = acting.feet[i]
    const goal = ankle ? soleUnder(ankle, pitch, Math.cos(hips), tall) : sole && [...sole, pitch]
    const at = goal ?? [foot.x - vx * dt, foot.y - vy * dt, near(foot.pitch, pitch, 26, dt)]
    // What stays has no movement of its own that something could run on into.
    if (!goal) Object.assign(wake, { of, off: null, last: at, goal: at, speed: [-vx, -vy, (at[2] - foot.pitch) / dt] })
    const [x, y, turn] = goal ? goOver(wake, { of, at, within }, dt) : at, flat = !ankle && y < 0.01
    Object.assign(foot, { x, y, pitch: turn, swing: null, v: 0, time: 0, bend: near(foot.bend, flat ? clamp(-turn, 0, 0.8) : 0, 30, dt) })
  })
}
// Keeps in mind how the feet of someone on their own feet move, so that the next act begins with that.
export function noteFeet({ acting, feet }, dt) {
  feet.forEach(({ x, y, pitch }, i) => goOver(acting.feet[i], { of: null, at: [x, y, pitch], within: 0 }, dt))
}
