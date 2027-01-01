import { AT } from '../way.js'
import { TAU } from '../units.js'
import { UPPER } from '../world.js'
import { SWING, beamShift } from '../swing.js'
import { INK, wind } from './parts.js'
import { grain, hewn, part, stamp, stone } from './tackle.js'
import { arc, polar, rect } from './shapes.js'

const { x: MIDDLE, pivotY: PIVOT, half: HALF, thickness: THICK, crankX: CRANK_X } = SWING
// Where two timbers of the beam are joined.
const SCARF = AT.swing + 12.225
const LEFT = AT.swing + 5.5, RIGHT = AT.swing + 14.6
const BEAM = { y: 4.93, top: 5.005, h: 0.15 }
const ROPE = 0.028
// The rope is led like that of a tower crane: from the winch along the beam, down through the seat, up again and on to
// the far post. So the carriage can roll to and fro without lifting the seat, and one metre of length takes two of rope.
const SHEAVE = { x: 0.68, r: 0.06 }
const HANGER = SHEAVE.x - SHEAVE.r
const LEVEL = PIVOT + SHEAVE.r
const GUIDE = { x: LEFT + 0.19, y: LEVEL - 0.09, r: 0.09 }

const FRAME = part(({ shape, rod, line, ring, rivets }) => {
  for (const [x, inward, seed] of [[LEFT, 1, 3], [RIGHT, -1, 4]]) {
    shape(hewn([x, 1.55], [x, BEAM.y], 0.14, 0.12, seed))
    line(...grain([x, 1.95], [x, 4.75], 0.11, seed + 2))
    const knee = [[x + inward * 0.02, 4.02], [x + inward * 0.78, BEAM.y - 0.04]]
    shape(hewn(...knee, 0.075, 0.07, seed + 6))
    line(...grain(...knee, 0.05, seed + 8))
    shape(rect(x - 0.085, BEAM.y - 0.17, x + 0.085, BEAM.top + 0.035))
    rivets([[x, BEAM.y - 0.12], [x, BEAM.y], [x + inward * 0.05, 4.08], [x + inward * 0.7, BEAM.y - 0.09]], 0.013)
    for (const [dx, w, h] of [[-0.14, 0.17, 0.15], [0.12, 0.22, 0.12]]) shape(stone(x + dx, UPPER + 0.02, w, h, seed + dx * 9))
  }
  shape(hewn([LEFT - 0.34, BEAM.y], [RIGHT + 0.32, BEAM.y], BEAM.h, BEAM.h, 5))
  line(...grain([LEFT - 0.3, BEAM.y], [RIGHT + 0.28, BEAM.y], BEAM.h, 7))
  // Two trees make the beam: they are cut slantwise, laid on each other and held by straps.
  line([[SCARF - 0.245, BEAM.top], [SCARF - 0.195, BEAM.y + 0.03], [SCARF + 0.195, BEAM.y - 0.03], [SCARF + 0.245, BEAM.top - BEAM.h]])
  for (const x of [SCARF - 0.265, SCARF + 0.265]) {
    shape(rect(x - 0.03, BEAM.top - BEAM.h - 0.015, x + 0.03, BEAM.top + 0.012))
    rivets([[x, BEAM.y - 0.035], [x, BEAM.y + 0.035]])
  }
  shape([[GUIDE.x - 0.03, GUIDE.y - 0.03], [GUIDE.x + 0.03, GUIDE.y - 0.03], [GUIDE.x + 0.04, BEAM.y], [GUIDE.x - 0.04, BEAM.y]])
  // The far end of the rope is tied to the post.
  rod([[RIGHT - 0.12, LEVEL], [RIGHT, LEVEL]], 0.022)
  ring(RIGHT, LEVEL, 0.02)
  for (const x of [RIGHT - 0.34, RIGHT - 0.27]) shape(rect(x - 0.012, LEVEL - 0.036, x + 0.012, LEVEL + 0.02))
  rod([[RIGHT - 0.41, LEVEL - 0.022], [RIGHT - 0.18, LEVEL - 0.022]], 0.02)
})

// A motor drives the big wheel through a small one; the crank pin of the wheel pushes the carriage once per turn.
const WHEEL = { x: MIDDLE - 3, y: 5.2, r: 0.39, pitch: 0.4, teeth: 48, pin: SWING.sway }
const PINION = { pitch: 0.05, teeth: 6 }
const TOOTH = 0.021
const toothed = (radius, teeth) => Array.from({ length: teeth * 4 }, (_, i) => (
  polar(radius + (i % 4 < 2 ? TOOTH : -TOOTH), ((i - 0.5) / (teeth * 4)) * TAU)))
const MOTOR = { x: WHEEL.x - WHEEL.pitch - PINION.pitch, y: WHEEL.y, r: 0.165 }
const EYE = { x: -0.43, y: WHEEL.y - PIVOT }
const REACH = MIDDLE + EYE.x - WHEEL.x
const HOUSING = part(({ shape, rod, line, ring, rivets }) => {
  const { x, y, r } = MOTOR
  shape(Array.from({ length: 72 }, (_, i) => {
    const [a, b] = polar(r + (i % 4 < 2 ? 0.018 : 0), (i / 72) * TAU)
    return [x + a, y + b]
  }))
  shape(rect(x - 0.2, BEAM.top - 0.02, x + 0.2, BEAM.top + 0.045))
  shape(rect(x - 0.09, y + r - 0.02, x + 0.05, y + r + 0.085))
  shape(rect(x - 0.105, y + r + 0.08, x + 0.065, y + r + 0.1))
  ring(x, y, r * 0.8)
  line([[x - 0.2, BEAM.top + 0.045], [x + 0.2, BEAM.top + 0.045]])
  rivets([[x - 0.165, BEAM.top + 0.02], [x + 0.165, BEAM.top + 0.02], [x - 0.02, y + r + 0.035]])
  // The cable comes up the post.
  const out = LEFT - 0.078
  rod([
    [x - 0.08, y + r + 0.03], [x - 0.24, y + 0.06], [LEFT + 0.12, BEAM.top + 0.09], [LEFT - 0.04, BEAM.top + 0.055], [out, BEAM.top - 0.03], [out, 1.7],
  ], 0.017)
  for (const at of [4.4, 3.5, 2.6]) shape(rect(out - 0.018, at - 0.012, LEFT, at + 0.012))
})
const BEARING = part(({ shape, ring, rivets }) => {
  const { x, y } = WHEEL
  shape([
    [x - 0.17, BEAM.top - 0.02], [x + 0.17, BEAM.top - 0.02], [x + 0.17, BEAM.top + 0.02], [x + 0.055, y + 0.03],
    [x + 0.03, y + 0.055], [x - 0.03, y + 0.055], [x - 0.055, y + 0.03], [x - 0.17, BEAM.top + 0.02],
  ])
  ring(x, y, 0.028)
  rivets([[x - 0.12, BEAM.top + 0.02], [x + 0.12, BEAM.top + 0.02]])
})
const CROWN = part(({ shape, bore }) => {
  shape(toothed(WHEEL.pitch, WHEEL.teeth))
  bore(0, 0, WHEEL.r - 0.05)
})
// A weight on the wheel balances the crank and shows how the wheel turns.
const BALANCE = [...arc(0, 0, WHEEL.r - 0.03, Math.PI - 0.62, Math.PI + 0.62, 10), ...arc(0, 0, 0.17, Math.PI + 0.62, Math.PI - 0.62, 6)]

const ROLLER = { x: 0.42, y: BEAM.top + 0.065 - PIVOT, r: 0.065 }
const CARRIAGE = part(({ shape, rod, line, rivets }) => {
  for (const side of [-1, 1]) {
    const x = side * ROLLER.x, at = side * SHEAVE.x
    shape([[x - 0.045, 0.09], [x + 0.045, 0.09], [x + 0.03, ROLLER.y + 0.03], [x - 0.03, ROLLER.y + 0.03]])
    rivets([[x, 0.115], [x, ROLLER.y - 0.12]])
    shape([[at - 0.028, 0.1], [at - 0.024, -0.026], [at + 0.024, -0.026], [at + 0.028, 0.1]])
  }
  rod([[-ROLLER.x, ROLLER.y + 0.012], [ROLLER.x, ROLLER.y + 0.012]], 0.03)
  shape(rect(-SHEAVE.x - 0.06, 0.088, SHEAVE.x + 0.06, 0.136))
  line([[-SHEAVE.x - 0.05, 0.1], [SHEAVE.x + 0.05, 0.1]])
  shape([[EYE.x - 0.085, ROLLER.y - 0.02], [EYE.x + 0.085, ROLLER.y - 0.02], [EYE.x + 0.034, EYE.y + 0.03], [EYE.x - 0.034, EYE.y + 0.03]])
})

const SEAT_TOP = THICK / 2
const BLOCK = { x: HANGER - 0.04, y: -0.105, r: 0.04 }
const SEAT = part(({ shape, line, rivets }) => {
  shape([
    [-HALF, 0.03], [-HALF + 0.018, SEAT_TOP], [HALF - 0.012, SEAT_TOP], [HALF, 0.045],
    [HALF - 0.008, -0.036], [0.3, -0.045], [-0.2, -0.04], [-HALF + 0.012, -0.038],
  ])
  line(...grain([-HALF + 0.05, 0.018], [HALF - 0.04, 0.018], 0.11, 3), [[-HALF + 0.004, 0.02], [-HALF + 0.13, 0.026], [-HALF + 0.21, 0.018]])
  for (const side of [-1, 1]) {
    const x = side * BLOCK.x
    shape(rect(x - 0.1, -THICK / 2, x + 0.1, -0.03))
    shape([[x - 0.022, -0.07], [x + 0.022, -0.07], [x + 0.018, BLOCK.y - 0.018], [x - 0.018, BLOCK.y - 0.018]])
    shape(rect(side * HANGER - 0.032, SEAT_TOP - 0.02, side * HANGER + 0.032, SEAT_TOP + 0.012))
    rivets([[x - 0.07, 0.03], [x + 0.07, 0.03]])
  }
})
const UNDER_SEAT = [
  [-HANGER, 0], ...arc(-BLOCK.x, BLOCK.y, BLOCK.r, Math.PI, Math.PI * 1.5, 4), ...arc(BLOCK.x, BLOCK.y, BLOCK.r, Math.PI * 1.5, TAU, 4), [HANGER, 0],
]

// The coils of the rope lie on each other, so the drum is thickest when the swing is short.
const DRUM = { x: CRANK_X, y: UPPER + 0.75, bare: 0.2, flange: 0.33, tooth: 0.035, teeth: 18 }
const COIL = { full: 0.2 + 0.036 * 4, per: 0.036 }
const coiled = (length) => COIL.full - COIL.per * length
const HANDLE = 0.37
const drumAngle = (length) => (2 / COIL.per) * Math.log(coiled(length))
// The place where a hand holds the crank.
export function crankGrip({ swing }) {
  const [x, y] = polar(HANDLE, drumAngle(swing.length))
  return { x: DRUM.x + x, y: DRUM.y + y }
}
const RATCHET = Array.from({ length: DRUM.teeth }, (_, i) => (i / DRUM.teeth) * TAU)
  .flatMap((a) => [polar(DRUM.flange, a), polar(DRUM.flange + DRUM.tooth, a)])
const PAWL = { x: DRUM.x - 0.3, y: DRUM.y + 0.47, tip: 2.62 }
const STAND = part(({ shape, rod, line, ring, rivets }) => {
  const { x, y } = DRUM
  shape(hewn([x, 1.6], [x, y + 0.56], 0.13, 0.115, 12))
  line(...grain([x, 1.95], [x, y + 0.52], 0.1, 13))
  shape(rect(x - 0.075, y + 0.41, x + 0.07, y + 0.49))
  rod([[x, PAWL.y], [PAWL.x - 0.03, PAWL.y]], 0.034)
  ring(PAWL.x, PAWL.y, 0.012)
  rivets([[x - 0.02, y + 0.45], [x + 0.035, y + 0.45]])
  for (const [dx, w, h] of [[-0.17, 0.24, 0.17], [0.16, 0.2, 0.13]]) shape(stone(x + dx, UPPER + 0.02, w, h, 4 + dx * 10))
})

// The straight rope between two drums that both turn on its left side.
function between(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), k = (a.r - b.r) / d
  return Math.atan2(dy, dx) + Math.acos(k)
}
function drawWinch(pen, { length, choice }) {
  const { x, y, flange, tooth, teeth, bare } = DRUM, r = coiled(length), angle = drumAngle(length), { g } = pen
  stamp(pen, STAND)
  pen.disc(x, y, r)
  for (let ring = bare; ring < r; ring += ROPE) pen.traceRing(x, y, ring, 0.008)
  pen.frame(x, y, angle, () => {
    g.fillStyle = INK
    g.beginPath()
    RATCHET.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b)))
    g.closePath()
    g.moveTo(flange - 0.035, 0)
    g.arc(0, 0, flange - 0.035, 0, TAU, true)
    g.fill()
    const spokes = Array.from({ length: 5 }, (_, i) => [polar(0.05, (i / 5) * TAU), polar(flange - 0.02, (i / 5) * TAU)])
    for (const spoke of spokes) pen.line(spoke, 0.03)
    pen.trace(spokes, 0.008)
    pen.traceRing(0, 0, flange - 0.017, 0.009)
    pen.line([[0, 0], [HANDLE, 0]], 0.042)
    pen.trace([[[0.06, 0], [0.33, 0]]], 0.01)
    pen.disc(0, 0, 0.06)
    pen.disc(HANDLE, 0, 0.055)
    pen.traceRing(HANDLE, 0, 0.03, 0.01)
    pen.traceRing(0, 0, 0.028, 0.01)
  })
  // The pawl hangs on the teeth and holds the drum; to pay out rope it has to be lifted off.
  const pitch = TAU / teeth, phase = ((((PAWL.tip - angle) % pitch) + pitch) % pitch) / pitch
  const out = SWING.lengths[choice] > length + 0.01 ? tooth * 2.4 : tooth * (1 - phase), [tx, ty] = polar(flange + out + 0.012, PAWL.tip)
  pen.shape([[PAWL.x - 0.026, PAWL.y], [PAWL.x + 0.026, PAWL.y], [x + tx + 0.02, y + ty - 0.012], [x + tx - 0.022, y + ty - 0.004]])
  pen.disc(PAWL.x, PAWL.y, 0.032)
  pen.traceRing(PAWL.x, PAWL.y, 0.014, 0.008)
}
function drawMotor(pen, shift, forth) {
  const { x, y, r, teeth, pin } = WHEEL, reach = REACH + shift
  // The pin stands where a rod of constant length puts it: on the upper half of its circle while the push goes to the right.
  const angle = Math.acos(Math.max(-1, Math.min(1, (reach ** 2 + pin ** 2 - REACH ** 2) / (2 * reach * pin)))) * (forth ? 1 : -1)
  stamp(pen, HOUSING)
  pen.frame(MOTOR.x, MOTOR.y, ((Math.PI - Math.PI / teeth - angle) * teeth) / PINION.teeth, () => {
    const gear = toothed(PINION.pitch, PINION.teeth)
    pen.shape(gear)
    pen.trace([[...gear, gear[0]]], 0.008)
  })
  pen.wheel(x, y, r, angle, { spokes: 5, rim: 0.13, hub: 0.2 })
  pen.frame(x, y, angle, () => {
    stamp(pen, CROWN)
    pen.shape(BALANCE)
    pen.trace([[...BALANCE, BALANCE[0]]], 0.009)
    pen.line([[0, 0], [pin, 0]], 0.07)
  })
  stamp(pen, BEARING)
  const from = [x + Math.cos(angle) * pin, y + Math.sin(angle) * pin], to = [MIDDLE + shift + EYE.x, WHEEL.y]
  pen.line([from, to], 0.036)
  pen.trace([[from, to]], 0.009)
  for (const [px, py] of [from, to]) {
    pen.disc(px, py, 0.052)
    pen.traceRing(px, py, 0.026, 0.01)
  }
}
// The rope along the beam stands still, so the carriage makes the sheaves roll under it.
function drawCarriage(pen, shift, length) {
  pen.frame(MIDDLE + shift, PIVOT, 0, () => {
    for (const side of [-1, 1]) {
      const paidOut = side < 0 ? 2 * length : 0
      pen.wheel(side * ROLLER.x, ROLLER.y, ROLLER.r, -shift / ROLLER.r, { spokes: 3, rim: 0.3, hub: 0.4 })
      pen.wheel(side * SHEAVE.x, 0, SHEAVE.r - ROPE / 2, (shift - paidOut) / SHEAVE.r, { spokes: 4, rim: 0.34, hub: 0.4 })
    }
    stamp(pen, CARRIAGE)
  })
}
// A rope in a fast swing lags a little behind its ends.
const hanger = (x0, x1, y1, lag) => Array.from({ length: 7 }, (_, i) => {
  const t = i / 6
  return [x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * lag, PIVOT + (y1 - PIVOT) * t]
})

// The swing: a motor rocks its carriage, and a winch lets the rope in and out.
export function drawSwing(pen, { sim, poses, time }) {
  if (!pen.sees(CRANK_X - 1, RIGHT + 1)) return
  const { swing } = sim, seat = poses.get(sim.seatBody), shift = beamShift(swing), carriage = MIDDLE + shift
  const lag = Math.max(-0.05, Math.min(0.05, -swing.speed * swing.length * 0.014)) + wind(time, seat.x) * 0.004
  stamp(pen, FRAME)
  drawMotor(pen, shift, Math.cos((TAU * swing.time) / SWING.period) > 0)
  drawCarriage(pen, shift, swing.length)
  pen.wheel(GUIDE.x, GUIDE.y, GUIDE.r - ROPE / 2, (-2 * swing.length) / GUIDE.r, { spokes: 4, rim: 0.26, hub: 0.3 })
  drawWinch(pen, swing)
  const drum = { ...DRUM, r: coiled(swing.length) }, lead = between(drum, GUIDE)
  pen.rope([
    [drum.x + Math.cos(lead) * drum.r, drum.y + Math.sin(lead) * drum.r], ...arc(GUIDE.x, GUIDE.y, GUIDE.r, lead, Math.PI / 2, 5),
    ...arc(carriage - SHEAVE.x, PIVOT, SHEAVE.r, Math.PI / 2, 0, 5), ...hanger(carriage - HANGER, seat.x - HANGER, seat.y, lag),
  ], ROPE, -2 * swing.length)
  const over = arc(carriage + SHEAVE.x, PIVOT, SHEAVE.r, Math.PI / 2, Math.PI, 5)
  pen.rope([[RIGHT - 0.1, LEVEL], ...over, ...hanger(carriage + HANGER, seat.x + HANGER, seat.y, lag)], ROPE)
  pen.frame(seat.x, seat.y, seat.angle, () => {
    const through = swing.length - shift
    for (const side of [-1, 1]) pen.wheel(side * BLOCK.x, BLOCK.y, BLOCK.r - 0.008, through / BLOCK.r, { spokes: 3, rim: 0.3, hub: 0.4 })
    pen.rope(UNDER_SEAT, ROPE, -through)
    stamp(pen, SEAT)
    pen.edge([[-HALF + 0.02, SEAT_TOP - 0.006], [HALF - 0.014, SEAT_TOP - 0.006]], 0.012)
  })
}
