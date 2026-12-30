import { clamp, fraction, mix, near, smooth } from './ease.js'

// Feet. `x` is the place of a flat sole under the ankle, measured from the body along the ground, `y` its height over
// the ground, `pitch` the raised toe (negative: the raised heel), `swing` 0..1 while the foot is on its way to a new place,
// `cycle` the step in which it was lifted last, `time` since it came down, `stop` where it lands when the walk ends,
// `pivot` the end of the sole on which it turns round with the body.
export const HEEL = -0.076, BALL = 0.07
const STEP = 0.24
const LONGEST = 0.36
const FASTEST = 4.5
// How far a foot may stay behind the hips, or go before them, until the leg is too short.
const STRETCH = 0.4
export const createFeet = () => [0.075, -0.075].map((x) => (
  { x, v: 0, y: 0, pitch: 0, from: 0, bend: 0, swing: null, cycle: -1, time: 1, stop: null, pivot: BALL }))

// Longer and quicker steps with speed; above 1.6 m/s both feet leave the ground for a moment, so it is a run.
const strideOf = (speed) => 0.42 + 0.36 * speed
export const dutyOf = (speed) => 0.66 - 0.123 * speed
export const runOf = (speed) => smooth((speed - 1) / 1.3)

// Moves a foot so that it reaches the goal in `left` seconds with the speed `end`, or comes as near to it as it can.
function glide(foot, aim, end, left, dt) {
  const T = Math.max(left, dt), a = foot.x, goal = clamp(aim, a - FASTEST * T, a + FASTEST * T), m0 = foot.v * T, m1 = end * T
  const k = dt / T, k2 = k * k, k3 = k2 * k
  foot.x = (2 * k3 - 3 * k2 + 1) * a + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * goal + (k3 - k2) * m1
  foot.v = ((6 * k2 - 6 * k) * a + (3 * k2 - 4 * k + 1) * m0 + (6 * k - 6 * k2) * goal + (3 * k2 - 2 * k) * m1) / T
}
// A planted foot belongs to the ground: it goes back under the body exactly as far as the ground does.
function plant(foot, ground, pitch, rate, dt) {
  foot.swing = null
  foot.time += dt
  foot.x -= ground
  foot.v = -ground / dt
  foot.y = near(foot.y, 0, 60, dt)
  foot.pitch = near(foot.pitch, pitch, rate, dt)
  foot.bend = clamp(-foot.pitch, 0, 0.8)
}
function lift(foot, cycle) {
  Object.assign(foot, { swing: 0, cycle, time: 0, from: foot.pitch, v: foot.v * 0.45, stop: null, pivot: BALL })
}
function swingUp(foot, height, strike, dt) {
  const u = foot.swing
  foot.y = near(foot.y, height * 5.65 * u * (1 - u) ** 1.6, 45, dt)
  const goal = mix(foot.from, strike, smooth((u - 0.12) / 0.74)) - height * 1.3 * Math.sin(Math.PI * clamp(u / 0.55))
  foot.pitch = near(foot.pitch, goal, 45, dt)
  foot.bend = near(foot.bend, 0, 16, dt)
}

// Someone who stands turns on the heel of the front foot and on the ball of the other one, someone who runs on both balls.
export function choosePivots({ feet, face, speed }) {
  const front = feet[0].x * face >= feet[1].x * face ? 0 : 1
  feet.forEach((foot, i) => { foot.pivot = i === front && speed < 0.6 ? HEEL : BALL })
}
// The body turns from the cosine `from` to the cosine `to`; the pivot of a planted foot keeps its place on the ground.
export function turnFeet({ feet }, from, to) {
  const quick = smooth(Math.abs(to - from) / 0.05)
  for (const foot of feet) {
    if (foot.swing !== null) continue
    foot.x += foot.pivot * (from - to)
    foot.pitch = mix(foot.pitch, foot.pivot > 0 ? -0.3 : 0.2, 0.45 * quick)
  }
}

// A foot on its way goes on, otherwise the one that has stayed behind makes the first step.
function setOff(child, dir, duty) {
  const { feet } = child, flying = feet.findIndex((f) => f.swing !== null)
  const first = flying >= 0 ? flying : feet[0].x * dir < feet[1].x * dir ? 0 : 1
  child.phase = Math.floor(child.phase) + 1 + fraction(duty + (1 - duty) * (feet[first].swing ?? 0) - first / 2)
  feet.forEach((foot, i) => { foot.cycle = Math.floor(child.phase + i / 2) - (i === flying ? 0 : 1) })
  child.walks = true
}
// `ground` is how far the ground went back under the body in this step, in metres; `room` how far before the body
// a foot may come down.
export function walk(child, face, ground, room, dt) {
  const { feet, speed, push, strain } = child, dir = Math.sign(ground), run = runOf(speed)
  const stride = strideOf(speed) * (1 - 0.28 * push), duty = dutyOf(speed) + 0.12 * push
  if (!child.walks) setOff(child, dir, duty)
  child.phase += Math.abs(ground) / stride
  const forward = dir * face > 0, strike = forward ? 0.34 - 0.2 * run : -0.3, leave = forward ? -0.85 - 0.15 * run : 0.15
  // The feet of someone who pushes stay far behind.
  const behind = push * (0.2 + 0.25 * strain)
  const reach = dir * (duty * stride * (0.45 - 0.07 * run) + 0.1 * child.brake) - face * behind
  const time = (stride * dt) / Math.abs(ground), flat = Math.min(0.1, 0.24 * duty * time)
  feet.forEach((foot, i) => {
    const step = child.phase + i / 2, cycle = Math.floor(step), t = step - cycle, done = foot.cycle === cycle
    const late = foot.x * dir < -0.32 - behind
    if (foot.swing === null && (late || (!done && t >= duty))) lift(foot, cycle)
    else if (!done || foot.swing === 1) foot.swing = null
    if (foot.swing === null) {
      // The heel strikes, the sole lies flat, the heel comes up over the ball of the foot.
      const off = foot.cycle === cycle ? 0 : clamp((t / duty - 0.45) / 0.55) ** 1.5
      return plant(foot, ground, strike * (1 - smooth(foot.time / flat)) + leave * off, 45, dt)
    }
    foot.swing = clamp(Math.max(foot.swing + dt / LONGEST, (t - duty) / (1 - duty)))
    const left = (1 - foot.swing) * Math.min(LONGEST, (1 - duty) * time)
    // The thing ahead comes nearer while the foot is in the air, unless it is pushed along.
    const nearest = room - (forward ? (Math.abs(ground) / dt) * left * (1 - push) : 0)
    glide(foot, face * Math.min(reach * face, nearest), (-0.45 * ground) / dt, left, dt)
    swingUp(foot, (0.045 + 0.058 * speed) * (1 - 0.4 * push), strike, dt)
  })
}

// Standing: the feet stay where they are, and one that is far from its place makes a small step to it.
// `spots` are the places of the front and of the back foot, `heels` how far their heels are raised, `hips` the place of the hips.
export function stand(child, face, ground, { spots, heels, hips }, dt) {
  const { feet } = child, front = feet[0].x * face >= feet[1].x * face ? 0 : 1
  // A walk that ends in the middle of a step sets the foot down where its speed takes it.
  if (child.walks)
    for (const foot of feet)
      if (foot.swing !== null) foot.stop = clamp(foot.x + foot.v * (1 - foot.swing) * STEP * 0.5, -0.24, 0.24)
  child.walks = false
  const off = feet.map((foot, i) => {
    // A foot on its way takes the place that the standing one leaves free.
    const other = feet[1 - i].x * face, frontTaken = Math.abs(other - spots[0]) < Math.abs(other - spots[1])
    const place = foot.swing === null ? (i === front ? 0 : 1) : frontTaken ? 1 : 0, goal = spots[place] * face
    if (foot.swing === 1) foot.swing = null
    if (foot.swing === null) {
      plant(foot, ground, -heels[place], 14, dt)
      return Math.abs(foot.x - goal)
    }
    foot.swing = Math.min(1, foot.swing + dt / STEP)
    glide(foot, foot.stop ?? goal, 0, (1 - foot.swing) * STEP, dt)
    swingUp(foot, 0.05, 0, dt)
    return 0
  })
  if (feet.some((f) => f.swing !== null)) return
  const worst = off[0] > off[1] ? 0 : 1, tight = Math.abs(feet[worst].x - hips) > STRETCH
  if (tight || (off[worst] > 0.045 && child.crouch > -0.05)) lift(feet[worst], -1)
}

// The feet leave the ground. `child.springs` are those that push off it in the first `child.launch` steps of a jump.
export function takeOff(child, face) {
  const { feet } = child, down = feet.map((foot) => foot.swing === null), both = down[0] === down[1]
  const front = feet[0].x * face >= feet[1].x * face ? 0 : 1
  // Off a run the foot that is on the ground, or comes to it next, pushes off, and the other knee goes up before it.
  child.lead = child.jumped && child.speed > 0.8 ? 1 - (both ? front : down[0] ? 0 : 1) : front
  // A foot that has just come down far ahead cannot throw the body up.
  child.springs = feet.map((foot, i) => (child.speed <= 0.8 || i !== child.lead) && foot.x * face < 0.2)
  child.walks = false
  child.flies = true
}
// In the air the feet go to the places of the pose: [forward, height, pitch] for the leading and for the other foot.
// `moved` is the way of the body in this step.
export function fly(child, face, places, moved, dt) {
  child.feet.forEach((foot, i) => {
    const [x, y, pitch] = places[i === child.lead ? 0 : 1]
    Object.assign(foot, { swing: null, time: 0, v: 0, pivot: BALL })
    if (child.launch > 0 && child.springs[i]) {
      foot.x -= moved.x
      foot.y = near(foot.y - moved.y, -child.risen, 40, dt)
      foot.pitch = near(foot.pitch, -0.95, 30, dt)
      foot.bend = clamp(-foot.pitch, 0, 0.8)
      return
    }
    const rate = (child.launch > 0 ? 6 : 14) * child.sure
    foot.x = near(foot.x, x * face, rate, dt)
    foot.y = near(foot.y, y, rate, dt)
    foot.pitch = near(foot.pitch, pitch, rate, dt)
    foot.bend = near(foot.bend, 0, 14, dt)
  })
}
// After a flight the foot that is in front meets the ground first.
export function touchDown(child, dir) {
  const first = child.feet[0].x * dir >= child.feet[1].x * dir ? 0 : 1
  child.phase = Math.floor(child.phase) + 1 + first / 2
  child.feet.forEach((foot) => { foot.cycle = -1 })
  child.walks = true
}
