import { G, TAU, towards } from './units.js'

// A big wheel with one bucket on its rim, open towards the axle. A belt turns the wheel through one of several pulleys on
// its axle, and the hook of a long hand opens the floor of the bucket where the player has set it.
// `r` is how far the middle of the rider is from the axle, `spin` the angular acceleration of the start, `floor` the greatest
// force in newtons that the floor of the bucket bears. All angles go against the clock from the lowest point.
export const WHEEL = {
  x: 129, y: 5.1, r: 2.5, belt: 2.1, pulleys: [1.2, 0.9, 0.75, 0.6], spin: 1.5, floor: 1100,
  hours: [12, 1, 2, 3, 4, 5, 6], boarding: 0.45, rate: 2.4,
  // The hook comes out when the wheel has run up: so far from the lowest point.
  arms: Math.PI * 1.5,
  // Where the handles stand that shift the belt and turn the hand.
  shifter: 122.8, crank: 125,
  // The wall beside the wheel: how far from the axle it stands and how high above the axle its top is.
  wall: 3.4, ledge: 1.5,
}
export const hookAngle = (hour) => Math.PI - ((hour % 12) * TAU) / 12
const fullSpeed = ({ choice }) => WHEEL.belt / WHEEL.pulleys[choice]

// `state`: ready, board, ride, and away when the rider has left it and the bucket swings back down. `run` is how much of the
// belt has gone by, `out` tells how far the hook is out and `open` how far the floor of the bucket, both 0..1.
export const createWheel = () => ({
  state: 'ready', angle: 0, speed: 0, gain: 0, time: 0, run: 0, choice: 0, pulley: WHEEL.pulleys[0], set: 0, hand: hookAngle(WHEEL.hours[0]),
  out: 0, open: 0, last: null,
})

// Where the middle of the rider is, how fast it goes, and the frame of the bucket: its turn, the pull that is felt in it and
// the air that blows into it.
export function riderOf({ angle, speed, gain }) {
  const { r } = WHEEL, c = Math.cos(angle), s = Math.sin(angle)
  return {
    p: { x: WHEEL.x + r * s, y: WHEEL.y - r * c }, v: { x: speed * r * c, y: speed * r * s },
    frame: { angle, felt: { x: -G * s - gain * r, y: -G * c - speed ** 2 * r }, air: { x: -0.5 * speed * r, y: 0 }, grounded: true, hold: { brace: 1 } },
  }
}
// The way of somebody who gets into the bucket.
export function boarderOf({ from, time }) {
  const to = riderOf({ angle: 0, speed: 0, gain: 0 }).p, t = Math.min(1, time / WHEEL.boarding), k = t * t * (3 - 2 * t)
  const rate = (6 * t * (1 - t)) / WHEEL.boarding, dx = to.x - from.x, dy = to.y - from.y
  return { p: { x: from.x + dx * k, y: from.y + dy * k }, v: { x: dx * rate, y: dy * rate } }
}
// The force between the rider and the floor of the bucket; below zero nothing holds the rider any more.
export const floorForce = ({ angle, speed }, mass) => mass * (speed ** 2 * WHEEL.r + G * Math.cos(angle))

export function shiftBelt(wheel) {
  wheel.choice = (wheel.choice + 1) % WHEEL.pulleys.length
}
// The hand goes round like that of a clock, but only down to the lowest point and then back up.
export function turnHand(wheel) {
  wheel.set = (wheel.set + 1) % WHEEL.hours.length
}
// The rider steps in from the place `from`.
export function board(wheel, from) {
  Object.assign(wheel, { state: 'board', time: 0, from: { ...from } })
}

// Returns `arms` when the hook comes out, `shuts` when the bucket is ready again, and how the rider leaves the bucket:
// `slips` out of it near the top, breaks the `floor` or is let go by the `hook`.
export function stepWheel(wheel, mass, dt) {
  const { hours, pulleys, rate, r } = WHEEL, armed = wheel.state === 'ride' && wheel.angle > WHEEL.arms
  wheel.pulley = towards(wheel.pulley, pulleys[wheel.choice], 0.8 * dt)
  wheel.hand = towards(wheel.hand, hookAngle(hours[wheel.set]), rate * (wheel.set ? 1 : 2) * dt)
  wheel.out = towards(wheel.out, armed ? 1 : 0, 9 * dt)
  wheel.open = towards(wheel.open, wheel.state === 'away' && wheel.last.why !== 'slips' ? 1 : 0, 7 * dt)
  wheel.run += wheel.speed * wheel.pulley * dt
  wheel.gain = 0
  if (wheel.state === 'board') {
    wheel.time += dt
    if (wheel.time >= WHEEL.boarding) Object.assign(wheel, { state: 'ride', angle: 0, speed: 0, time: 0 })
  } else if (wheel.state === 'ride') {
    const before = wheel.angle, full = fullSpeed(wheel)
    wheel.gain = Math.min(WHEEL.spin, (full - wheel.speed) / dt)
    wheel.speed += wheel.gain * dt
    wheel.angle += wheel.speed * dt
    const force = floorForce(wheel, mass), hook = TAU + hookAngle(hours[wheel.set])
    const why = force < 0 ? 'slips' : force > WHEEL.floor ? 'floor' : before < hook && wheel.angle >= hook ? 'hook' : null
    if (!why) return !armed && wheel.angle > WHEEL.arms ? 'arms' : null
    Object.assign(wheel, { state: 'away', angle: wheel.angle % TAU, last: { why, v: wheel.speed * r, force, hour: hours[wheel.set] } })
    return why
  } else if (wheel.state === 'away') {
    // Without the belt the bucket swings down by its own weight, and the bearings stop it.
    wheel.speed += (-6 * Math.sin(wheel.angle) - 2.6 * wheel.speed) * dt
    wheel.angle += wheel.speed * dt
    const off = Math.atan2(Math.sin(wheel.angle), Math.cos(wheel.angle))
    if (Math.abs(off) < 0.01 && Math.abs(wheel.speed) < 0.03) {
      Object.assign(wheel, { state: 'ready', angle: 0, speed: 0 })
      return 'shuts'
    }
  }
  return null
}
