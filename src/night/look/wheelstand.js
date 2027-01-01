import { WHEEL } from '../wheel.js'
import { TAU } from '../units.js'
import { UPPER } from '../world.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { PUSH } from './lensparts.js'
import { PAINT, paintText } from './sign.js'
import { arc, polar, rect } from './shapes.js'
import { grain, hewn, part, stamp, stone } from './tackle.js'
import { PULLEY } from './wheelround.js'

// What stands round the wheel and carries it: the legs, the ring with the hours, and the tall mast with the motor and its belt.
const { x: X, y: Y } = WHEEL
// Two legs carry the axle.
const LEGS = part(({ shape, line, rivets }) => {
  for (const side of [-1, 1]) {
    const foot = [X + side * 2.86, 1.6], top = [X + side * 0.04, Y + 0.06]
    shape(hewn(foot, top, 0.17, 0.13, 21 + side))
    line(...grain([foot[0] - side * 0.3, foot[1] + 0.34], top, 0.12, 23 + side))
    for (const [dx, w, h] of [[-0.17, 0.26, 0.17], [0.17, 0.22, 0.14]]) shape(stone(foot[0] + dx, UPPER + 0.02, w, h, 27 + dx * 9 + side))
  }
  const brace = [[X - 1.4, 3.6], [X + 1.4, 3.6]]
  shape(hewn(...brace, 0.1, 0.1, 31))
  line(...grain(...brace, 0.08, 32))
  rivets([[X - 1.2, 3.61], [X + 1.2, 3.61]], 0.018)
})
const CAP = part(({ shape, ring, rivets }) => {
  shape([[X - 0.19, Y - 0.17], [X + 0.19, Y - 0.17], [X + 0.19, Y + 0.02], [X + 0.12, Y + 0.17], [X - 0.12, Y + 0.17], [X - 0.19, Y + 0.02]])
  ring(X, Y, 0.075)
  rivets([[X - 0.14, Y - 0.12], [X + 0.14, Y - 0.12]], 0.015)
})

export function drawLegs(pen) {
  stamp(pen, LEGS)
  stamp(pen, HOURS)
}
export const drawCap = (pen) => stamp(pen, CAP)

// Twelve knobs on a ring that stands still, those for 12, 3, 6 and 9 with a painted number.
export const DIAL = 1.6
const onDial = (hour) => polar(DIAL, Math.PI / 2 - (hour * TAU) / 12)
const HOURS = part(({ disc, bore, ring, rivets, rod }) => {
  // Like all of this part it is built from the axle.
  const at = ([x, y]) => [X + x, Y + y]
  disc(X, Y, DIAL + 0.02)
  bore(X, Y, DIAL - 0.02)
  ring(X, Y, DIAL)
  for (const a of [-0.93, -2.21]) rod([at(polar(DIAL, a)), at(polar(DIAL + 0.12, a))], 0.05)
  for (let hour = 1; hour <= 12; hour++) disc(...at(onDial(hour)), hour % 3 ? 0.05 : 0.17)
  for (let hour = 1; hour <= 12; hour++) if (hour % 3) rivets([at(onDial(hour))], 0.018)
  else ring(...at(onDial(hour)), 0.145)
})
// A curved arrow between the spokes tells which way the wheel is going to turn: against the clock for 1, with it for -1.
const WAY = { r: 1.16, from: 0.95, to: 2.19 }
const SIGN = part(({ shape, rod }) => {
  const at = ([x, y]) => [X + x, Y + y], band = (r) => arc(0, 0, r, WAY.from - 0.09, WAY.to + 0.09, 24).map(at)
  for (const a of [WAY.from + 0.1, WAY.to - 0.1]) rod([at(polar(WAY.r, a)), at(polar(DIAL, a))], 0.035)
  shape([...band(WAY.r + 0.11), ...band(WAY.r - 0.11).reverse()])
})
export function drawWay(pen, turns) {
  stamp(pen, SIGN)
  const at = (r, a) => { const [x, y] = polar(r, a); return [X + x, Y + y] }, [tail, tip] = turns > 0 ? [WAY.from, WAY.to] : [WAY.to, WAY.from]
  const way = Math.sign(tip - tail), points = Array.from({ length: 20 }, (_, i) => at(WAY.r, tail + ((tip - tail) * i) / 19))
  pen.line(points, 0.034, PAINT)
  pen.line([at(WAY.r + 0.065, tip - way * 0.13), at(WAY.r, tip), at(WAY.r - 0.065, tip - way * 0.13)], 0.034, PAINT)
}
// `chosen` is the hour of the hook: it stands out, so that one look at the dial is enough.
export function drawHours(pen, chosen) {
  for (const hour of [3, 6, 9, 12]) {
    const [x, y] = onDial(hour)
    paintText(pen, `${hour}`, X + x, Y + y, 0.23, hour === chosen ? PUSH : undefined)
  }
}

// The mast at the left holds the net too and goes up out of sight.
const MAST = { x: -6.86, top: 7.4 }, MOTOR = { x: -6.1, y: 1.72, r: 0.16, body: 0.235 }, SHELF = MOTOR.y - 0.31
const POST = piece(join(
  timber([MAST.x, UPPER - Y - 0.3], [MAST.x, MAST.top], 0.18, { seed: 61, end: 0.12, knots: 9, count: 3, wear: 0.05 }),
  { solids: [stone(MAST.x - 0.2, UPPER - Y + 0.03, 0.26, 0.17, 3), stone(MAST.x + 0.2, UPPER - Y + 0.02, 0.22, 0.14, 7)] },
  strap(MAST.x - 0.1, UPPER - Y + 0.1, MAST.x + 0.1, UPPER - Y + 0.2, [[MAST.x - 0.05, UPPER - Y + 0.15], [MAST.x + 0.05, UPPER - Y + 0.15]]),
))
const BENCH = piece(join(
  timber([MAST.x + 0.02, SHELF - 0.85], [MOTOR.x + 0.02, SHELF - 0.1], 0.075, { seed: 63 }),
  timber([MAST.x - 0.28, SHELF - 0.06], [MOTOR.x + 0.42, SHELF - 0.06], 0.12, { seed: 62, flat: 1 }),
  strap(MAST.x - 0.11, SHELF - 0.13, MAST.x + 0.11, SHELF + 0.01, [[MAST.x - 0.06, SHELF - 0.06], [MAST.x + 0.06, SHELF - 0.06]]),
))
const ENGINE = part(({ shape, line, ring, rivets, disc }) => {
  const { body: r } = MOTOR
  shape(Array.from({ length: 80 }, (_, i) => polar(r + (i % 4 < 2 ? 0.02 : 0), (i / 80) * TAU)))
  const foot = SHELF - MOTOR.y
  shape([[-0.27, foot + 0.02], [0.27, foot + 0.02], [0.24, foot + 0.075], [0.15, -0.12], [-0.15, -0.12], [-0.24, foot + 0.075]])
  shape(rect(-0.1, r - 0.02, 0.06, r + 0.1))
  shape(rect(-0.115, r + 0.09, 0.075, r + 0.115))
  ring(0, 0, r - 0.045)
  line([[-0.22, foot + 0.07], [0.22, foot + 0.07]])
  rivets([[-0.22, foot + 0.045], [0.22, foot + 0.045], [-0.02, r + 0.045]], 0.012)
  for (const x of [-0.19, 0.19]) disc(x, foot + 0.02, 0.035)
})

// The belt. When it has been thrown off its wheel it swings down from the motor and lies in a loop on the ground: `slack` is 0..1.
const D = Math.hypot(MOTOR.x, MOTOR.y), TILT = Math.atan2(MOTOR.y, MOTOR.x), LEAN = Math.acos((PULLEY - MOTOR.r) / D), STEPS = 16
const straight = ([ax, ay], [bx, by]) => Array.from({ length: STEPS - 1 }, (_, i) => [ax + ((bx - ax) * (i + 1)) / STEPS, ay + ((by - ay) * (i + 1)) / STEPS])
const round = arc(0, 0, PULLEY + 0.012, TILT + LEAN, TILT - LEAN + TAU, 24).reverse()
const small = arc(MOTOR.x, MOTOR.y, MOTOR.r + 0.012, TILT + LEAN, TILT - LEAN, 14)
const TAUT = [...small, ...straight(small.at(-1), round[0]), ...round, ...straight(round.at(-1), small[0]), small[0]]
const GROUND = UPPER - Y + 0.03
const LOOSE = TAUT.map((_, i) => {
  if (i < small.length) return small[i]
  const n = TAUT.length - small.length, t = (i - small.length + 1) / n, side = t < 0.5 ? -1 : 1, s = side < 0 ? t * 2 : 2 - t * 2, long = 5.6 * s, fall = MOTOR.y - GROUND
  const end = side < 0 ? small.at(-1) : small[0], x = side < 0 ? MOTOR.x + 0.19 : end[0] - 0.05
  if (long < fall) return [x + 0.09 * Math.sin((long / fall) * Math.PI) * side, end[1] + (GROUND - end[1]) * (long / fall)]
  return [x + (long - fall) * 0.95, GROUND + 0.05 + side * 0.03 + 0.03 * Math.sin((long - fall) * 5 + side)]
})
export function drawBelt(pen, run, slack) {
  const { g } = pen, points = TAUT.map(([x, y], i) => {
    // The far part of the belt falls first, the part at the motor follows it.
    const far = Math.min(1, Math.max(0, (x - MOTOR.x) / 6)), s = Math.min(1, slack * (1.25 + far * 0.35)), k = s * s * (3 - 2 * s), [lx, ly] = LOOSE[i]
    return [x + (lx - x) * k, y + (ly - y) * (s * s)]
  })
  pen.line(points, 0.036)
  g.setLineDash([0.05, 0.13])
  g.lineDashOffset = run
  pen.trace([points], 0.011)
  g.setLineDash([])
}
// `run` is how much of the belt has gone by.
export function drawMotor(pen, run) {
  drawPiece(pen, POST)
  drawPiece(pen, BENCH)
  pen.frame(MOTOR.x, MOTOR.y, 0, () => stamp(pen, ENGINE))
  pen.wheel(MOTOR.x, MOTOR.y, MOTOR.r, run / MOTOR.r, { spokes: 4, rim: 0.24, hub: 0.36 })
}
