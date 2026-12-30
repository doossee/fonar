import { TAU } from '../units.js'
import { PLAYER, UPPER } from '../world.js'
import { WHEEL } from '../wheel.js'
import { random } from './parts.js'
import { arc, polar, rect } from './shapes.js'
import { grain, hewn, part, stamp, stone } from './tackle.js'

const { x: X, y: Y } = WHEEL
const DOWN = -Math.PI / 2
// The bucket hangs in the rim where its angle is zero, at the lowest point. Its floor is under the boots of the rider.
const FLOOR = WHEEL.r + PLAYER.half + PLAYER.radius, HALF = 0.47, RAILS = [0.3, 0.6]
const RIM = { out: 3.11, in: 2.86, gap: 0.158 }
const HUB = 0.21

const band = (r, w, from, to, steps) => [...arc(0, 0, r + w / 2, from, to, steps), ...arc(0, 0, r - w / 2, to, from, steps)]
const ROUND = part(({ shape, disc, bore, rod, line, ring, rivets }) => {
  shape(band(RIM.out, 0.06, DOWN + RIM.gap, DOWN + TAU - RIM.gap, 90))
  disc(0, 0, RIM.in + 0.022)
  bore(0, 0, RIM.in - 0.022)
  // Tie rods lead from the hub to the rim past its middle, so that they turn it and not only hold it.
  for (let i = 0; i < 8; i++) for (const side of [-1, 1]) {
    const a = DOWN + ((i + 0.5) / 8) * TAU
    rod([polar(HUB, a + side * 1.25), polar(RIM.in, a)], 0.018)
  }
  const bays = 52, first = 2
  rod(Array.from({ length: bays - 2 * first + 1 }, (_, i) => polar(i % 2 ? RIM.in : RIM.out, DOWN + ((i + first) / bays) * TAU)), 0.017)
  // Iron blocks between the rings carry the bucket on the other side.
  shape(band((RIM.in + RIM.out) / 2, 0.2, DOWN + Math.PI - 0.3, DOWN + Math.PI + 0.3, 14))
  for (const a of [-0.2, -0.1, 0, 0.1, 0.2]) line([polar(RIM.in + 0.04, DOWN + Math.PI + a), polar(RIM.out - 0.04, DOWN + Math.PI + a)])
  rivets([-0.25, -0.15, -0.05, 0.05, 0.15, 0.25].map((a) => polar(2.985, DOWN + Math.PI + a)), 0.013)
  ring(0, 0, RIM.in)
  line(arc(0, 0, RIM.out, DOWN + RIM.gap + 0.02, DOWN + TAU - RIM.gap - 0.02, 90))
})
// The stepped pulley: one wheel behind the other, each a little smaller, on six arms.
const STEPS = part(({ shape, disc, bore, ring, rivets, line }) => {
  for (const r of WHEEL.pulleys) {
    disc(0, 0, r)
    bore(0, 0, r - 0.045)
    ring(0, 0, r - 0.022)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, at = (r, w) => polar(Math.hypot(r, w), a + Math.atan2(w, r)), far = WHEEL.pulleys[0] - 0.02
    shape([at(0.12, -0.05), at(far, -0.028), at(far, 0.028), at(0.12, 0.05)])
    line([at(0.28, 0), at(WHEEL.pulleys[3] - 0.08, 0)])
    rivets(WHEEL.pulleys.map((r) => polar(r - 0.022, a)), 0.012)
  }
  disc(0, 0, HUB)
  ring(0, 0, HUB - 0.03)
  rivets(Array.from({ length: 8 }, (_, i) => polar(HUB - 0.065, (i / 8) * TAU)), 0.012)
})
// The cage behind the rider: two posts bolted to both rings and the rails between them.
const CAGE = part(({ shape, rod, line, rivets }) => {
  for (const side of [-1, 1]) {
    const x = side * HALF
    shape([[x - 0.03, -FLOOR - 0.09], [x + 0.03, -FLOOR - 0.09], [x + 0.022, -FLOOR + 0.66], [x - 0.022, -FLOOR + 0.66]])
    shape(rect(x - 0.055, -FLOOR - 0.095, x + 0.055, -FLOOR + 0.0))
    rivets([[x, -FLOOR - 0.045], [x, -RIM.in + 0.0], [x, -FLOOR + RAILS[1]]], 0.012)
    line([[x, -FLOOR + 0.26], [x, -FLOOR + 0.52]])
  }
  rod([[-HALF, -FLOOR + RAILS[1]], [HALF, -FLOOR + RAILS[1]]], 0.022)
})
// The side of the bucket next to the viewer: boards up to the knees, on which stands what the floor bears, and a rail.
const FRONT = part(({ shape, rod, line, rivets }) => {
  const [low, high] = RAILS.map((up) => -FLOOR + up), foot = -FLOOR - 0.005
  shape([[-HALF - 0.02, foot], [HALF + 0.02, foot], [HALF + 0.02, low], [-HALF - 0.02, low]])
  line([[-HALF + 0.05, foot + 0.1], [HALF - 0.05, foot + 0.1]], [[-HALF + 0.05, foot + 0.2], [HALF - 0.05, foot + 0.2]])
  line(...grain([-HALF + 0.04, foot + 0.05], [HALF - 0.04, foot + 0.05], 0.07, 51, 1), ...grain([-HALF + 0.04, foot + 0.26], [HALF - 0.04, foot + 0.26], 0.05, 52, 1))
  rod([[-HALF - 0.01, high], [HALF + 0.01, high]], 0.03)
  line([[-HALF + 0.03, high + 0.004], [HALF - 0.03, high + 0.004]])
  for (const side of [-1, 1]) {
    shape(rect(side * HALF - 0.03, foot, side * HALF + 0.03, high + 0.05))
    rivets([foot + 0.05, foot + 0.15, foot + 0.25, high].map((y) => [side * HALF, y]), 0.012)
  }
})
const FLAP = part(({ shape, line, rivets }) => {
  shape([[0, 0.0], [HALF - 0.012, 0.0], [HALF - 0.012, -0.066], [0, -0.066]])
  shape(rect(-0.035, -0.08, 0.06, 0.012))
  line([[0.07, -0.022], [HALF - 0.06, -0.022]], [[0.1, -0.046], [HALF - 0.09, -0.046]])
  rivets([[0.012, -0.033]], 0.014)
})

// The hand of a clock: a tapered bar with a ring near its end, and a tail that keeps it in balance.
const HAND = 2.84, EYELET = { at: 2.3, r: 0.13 }
const POINTER = part(({ shape, disc, bore, line, ring, rivets }) => {
  shape([[-0.62, -0.05], [0, -0.062], [EYELET.at - EYELET.r, -0.032], [EYELET.at - EYELET.r, 0.032], [0, 0.062], [-0.62, 0.05]])
  disc(EYELET.at, 0, EYELET.r + 0.035)
  bore(EYELET.at, 0, EYELET.r - 0.03)
  shape([[EYELET.at + EYELET.r - 0.01, -0.032], [HAND, -0.02], [HAND, 0.02], [EYELET.at + EYELET.r - 0.01, 0.032]])
  disc(-0.6, 0, 0.15)
  ring(-0.6, 0, 0.1)
  disc(0, 0, 0.13)
  ring(0, 0, 0.095)
  ring(EYELET.at, 0, EYELET.r)
  line([[0.2, 0], [EYELET.at - EYELET.r - 0.06, 0]], [[EYELET.at + EYELET.r + 0.05, 0], [HAND - 0.03, 0]])
  rivets([[0, 0], [-0.6, 0]], 0.022)
})
// The finger at its end lies along the hand and comes out against the wheel.
const FINGER = part(({ shape, line, rivets }) => {
  shape([[-0.05, -0.035], [0.03, -0.04], [0.2, -0.02], [0.245, 0.045], [0.215, 0.05], [0.17, 0.022], [0.02, 0.035], [-0.05, 0.03]])
  line([[0.03, 0], [0.18, 0.004], [0.226, 0.044]])
  rivets([[0, 0]], 0.014)
})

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

// The stand of the motor. A weight on a rope draws the motor away from the wheel, so that the belt stays taut on any pulley.
const STAND = { left: 122.32, right: 125.02, y: 4.72, top: 4.79 }
const MOTOR = { r: 0.16, body: 0.235 }
const SHEAVE = { x: 122.02, y: 4.9, r: 0.085 }
const LEVER = { x: STAND.left + 0.13, y: 2.36, long: 0.82, arc: 0.44 }
const leverAt = ({ pulley }) => {
  const { pulleys } = WHEEL, last = pulleys.length - 1, i = Math.max(0, pulleys.findIndex((r) => pulley >= r - 1e-6))
  // Between two pulleys the lever stands between two notches.
  const at = i ? i - (pulley - pulleys[i]) / (pulleys[i - 1] - pulleys[i]) : 0
  return 1.32 - (Math.min(last, at) / last) * 0.95
}
const CRANK = { x: STAND.right, y: UPPER + 0.86, r: 0.25, small: 0.07, big: 0.14 }
const FRAME = part(({ shape, rod, line, ring, rivets }) => {
  const { left, right, y, top } = STAND
  for (const [x, inward, seed] of [[left, 1, 41], [right, -1, 42]]) {
    shape(hewn([x, 1.55], [x, y], 0.15, 0.13, seed))
    line(...grain([x, 1.95], [x, y - 0.2], 0.12, seed + 2))
    const knee = [[x + inward * 0.03, y - 0.68], [x + inward * 0.62, y - 0.03]]
    shape(hewn(...knee, 0.075, 0.07, seed + 4))
    line(...grain(...knee, 0.05, seed + 6))
    rivets([[x, y - 0.05], [x + inward * 0.05, y - 0.63], [x + inward * 0.55, y - 0.08]], 0.014)
    for (const [dx, w, h] of [[-0.15, 0.19, 0.15], [0.14, 0.23, 0.13]]) shape(stone(x + dx, UPPER + 0.02, w, h, seed + dx * 9))
  }
  shape(hewn([left - 0.42, y], [right + 0.2, y], 0.14, 0.14, 45))
  line(...grain([left - 0.38, y], [right + 0.16, y], 0.12, 46))
  // The rail on which the motor slides.
  shape(rect(left + 0.1, top - 0.02, right - 0.02, top + 0.022))
  rivets([left + 0.2, left + 0.9, left + 1.6, left + 2.3].map((x) => [x, top]), 0.01)
  shape([[SHEAVE.x - 0.035, y + 0.02], [SHEAVE.x + 0.035, y + 0.02], [SHEAVE.x + 0.025, SHEAVE.y + 0.03], [SHEAVE.x - 0.025, SHEAVE.y + 0.03]])
  // The notched arc of the lever.
  const { x, y: low, arc: r } = LEVER, notches = WHEEL.pulleys.map((pulley) => leverAt({ pulley })), from = notches.at(-1) - 0.17, to = notches[0] + 0.17
  shape([...arc(x, low, r + 0.035, from, to, 12), ...arc(x, low, r - 0.02, to, from, 12)])
  line(...notches.map((a) => [polar(r - 0.012, a), polar(r + 0.03, a)].map(([dx, dy]) => [x + dx, low + dy])))
  shape([[left, low - 0.09], [x + 0.06, low - 0.055], [x + 0.06, low + 0.055], [left, low + 0.12]])
  rod([[left, 3.02], [x + polar(r, to)[0], low + polar(r, to)[1]]], 0.026)
  ring(x, low, 0.03)
  // The bearing of the crank.
  shape(rect(CRANK.x - 0.1, CRANK.y - 0.1, CRANK.x + 0.1, CRANK.y + 0.1))
})
const ENGINE = part(({ shape, line, ring, rivets, disc }) => {
  const { body: r } = MOTOR
  shape(Array.from({ length: 80 }, (_, i) => polar(r + (i % 4 < 2 ? 0.02 : 0), (i / 80) * TAU)))
  const foot = STAND.top - Y
  shape([[-0.27, foot + 0.02], [0.27, foot + 0.02], [0.24, foot + 0.075], [0.15, -0.12], [-0.15, -0.12], [-0.24, foot + 0.075]])
  shape(rect(-0.1, r - 0.02, 0.06, r + 0.1))
  shape(rect(-0.115, r + 0.09, 0.075, r + 0.115))
  ring(0, 0, r - 0.045)
  line([[-0.22, foot + 0.07], [0.22, foot + 0.07]])
  rivets([[-0.22, foot + 0.045], [0.22, foot + 0.045], [-0.02, r + 0.045]], 0.012)
  for (const x of [-0.19, 0.19]) disc(x, foot + 0.02, 0.035)
})
const LOAD = part(({ shape, rod, line, ring, rivets }) => {
  shape([[-0.12, -0.36], [0.12, -0.36], [0.135, -0.33], [0.12, -0.04], [0.06, 0], [-0.06, 0], [-0.12, -0.04], [-0.135, -0.33]])
  rod([[0, -0.02], [0, 0.07]], 0.03)
  ring(0, 0.06, 0.03)
  line([[-0.12, -0.12], [0.12, -0.12]], [[-0.125, -0.24], [0.125, -0.24]])
  rivets([[-0.08, -0.18], [0.08, -0.18]], 0.01)
})

// The belt is always of one length: so far from the axle the motor stands with the belt on a pulley of radius `r`.
const beltLength = (d, r) => {
  const more = r - MOTOR.r
  return 2 * Math.sqrt(d * d - more * more) + Math.PI * (r + MOTOR.r) + 2 * more * Math.asin(more / d)
}
const LENGTH = beltLength(4.7, WHEEL.pulleys[0])
function motorAt(r) {
  let d = 5
  for (let i = 0; i < 5; i++) d += (LENGTH - beltLength(d, r)) / 2
  return d
}
// A place just above the upper run of the belt, between the rim and the motor, and the direction in which the belt goes there:
// away from the wheel.
export function upperRun({ pulley: r }) {
  const d = motorAt(r), s = (r - MOTOR.r) / d, c = Math.sqrt(1 - s * s), up = r + 0.8 * (MOTOR.r - r) + 0.15
  return { x: X - 0.8 * d - s * up, y: Y + c * up, ux: -c, uy: -s }
}
function drawBelt(pen, { pulley: r, run }, d) {
  const lean = Math.acos((r - MOTOR.r) / d), { g } = pen
  // The motor is on the left; the belt leaves each pulley where its radius is square to the straight run.
  const points = [...arc(0, 0, r + 0.012, Math.PI - lean, -Math.PI + lean, 36), ...arc(-d, 0, MOTOR.r + 0.012, -Math.PI + lean, -Math.PI - lean, 14)]
  points.push(points[0])
  pen.frame(X, Y, 0, () => {
    pen.line(points, 0.036)
    g.setLineDash([0.05, 0.13])
    g.lineDashOffset = run
    pen.trace([points], 0.011)
    g.setLineDash([])
  })
}
function drawStand(pen, wheel, d) {
  const x = X - d, { g } = pen, away = X - 4.7 - x, load = 4.42 - away
  stamp(pen, FRAME)
  const top = [SHEAVE.x, SHEAVE.y]
  pen.wheel(...top, SHEAVE.r, away / SHEAVE.r, { spokes: 4, rim: 0.3, hub: 0.34 })
  pen.rope([[x - 0.22, SHEAVE.y + SHEAVE.r + 0.012], ...arc(...top, SHEAVE.r + 0.012, Math.PI / 2, Math.PI, 5), [SHEAVE.x - SHEAVE.r - 0.012, load + 0.06]], 0.024, -away)
  pen.frame(SHEAVE.x - SHEAVE.r - 0.012, load, 0, () => stamp(pen, LOAD))
  pen.frame(x, Y, 0, () => stamp(pen, ENGINE))
  pen.wheel(x, Y, MOTOR.r, wheel.run / MOTOR.r, { spokes: 4, rim: 0.24, hub: 0.36 })
  // The lever of the belt.
  const a = leverAt(wheel), [hx, hy] = polar(LEVER.long, a), at = [LEVER.x, LEVER.y], end = [LEVER.x + hx, LEVER.y + hy]
  pen.line([at, end], 0.042)
  pen.trace([[at, end]], 0.01)
  pen.line([[LEVER.x + hx * 0.8, LEVER.y + hy * 0.8], [LEVER.x + hx * 1.06, LEVER.y + hy * 1.06]], 0.07)
  pen.disc(LEVER.x, LEVER.y, 0.055)
  pen.traceRing(LEVER.x, LEVER.y, 0.028, 0.01)
  // Its rod goes up the post to the fork that leads the belt.
  const [rx, ry] = polar(0.3, a), eye = [STAND.left + 0.115, LEVER.y + 0.62 + ry * 0.35]
  pen.line([[LEVER.x + rx, LEVER.y + ry], eye, [STAND.left + 0.115, STAND.y - 0.7]], 0.02)
  g.lineCap = 'butt'
}
// The places where a hand holds the two handles.
export function beltGrip({ wheel }) {
  const [x, y] = polar(LEVER.long, leverAt(wheel))
  return { x: LEVER.x + x, y: LEVER.y + y }
}
const crankAngle = ({ hand }) => (hand * CRANK.big) / CRANK.small + 0.6
export function handGrip({ wheel }) {
  const [x, y] = polar(CRANK.r, crankAngle(wheel))
  return { x: CRANK.x + x, y: CRANK.y + y }
}
function drawCrank(pen, wheel) {
  const { x, y, r, small, big } = CRANK, dx = X - x, dy = Y - y, d = Math.hypot(dx, dy), along = Math.atan2(dy, dx), open = Math.acos((big - small) / d)
  const side = (k) => {
    const a = along + Math.PI - k * open
    return [[x + Math.cos(a) * small, y + Math.sin(a) * small], [X + Math.cos(a) * big, Y + Math.sin(a) * big]]
  }
  for (const k of [-1, 1]) pen.chain(side(k), -k * wheel.hand * big, 0.045)
  const a = crankAngle(wheel), [hx, hy] = polar(r, a)
  pen.wheel(x, y, r, a, { spokes: 4, rim: 0.13, hub: 0.2 })
  pen.disc(x + hx, y + hy, 0.045)
  pen.traceRing(x + hx, y + hy, 0.022, 0.01)
}

const bucketFrame = (pen, wheel, late, draw) => pen.frame(X, Y, wheel.angle - wheel.speed * late, draw)
// The wheel behind the hero.
export function drawWheel(pen, { sim: { wheel }, late }) {
  if (!pen.sees(SHEAVE.x - 0.4, X + 3.3)) return
  const d = motorAt(wheel.pulley)
  stamp(pen, LEGS)
  drawCrank(pen, wheel)
  drawStand(pen, wheel, d)
  bucketFrame(pen, wheel, late, () => {
    stamp(pen, ROUND)
    stamp(pen, STEPS)
    stamp(pen, CAGE)
    drawFloor(pen, wheel)
  })
  drawBelt(pen, wheel, d)
  stamp(pen, CAP)
}
function drawFloor(pen, { open }) {
  for (const side of [-1, 1]) {
    pen.g.save()
    pen.g.translate(side * HALF, -FLOOR)
    pen.g.scale(-side, 1)
    pen.g.rotate(-1.75 * open)
    stamp(pen, FLAP)
    pen.g.restore()
  }
}
// What of the wheel is on the viewer's side of the hero: the rails with the latch of the floor, and the hand with its hook.
export function drawWheelFront(pen, { sim: { wheel }, late }) {
  if (!pen.sees(X - 3.3, X + 3.3)) return
  bucketFrame(pen, wheel, late, () => {
    stamp(pen, FRONT)
    // The bolt of the floor stands out of the boards; the hook lifts it.
    const lift = wheel.open * 0.06, eye = -FLOOR + 0.375 + lift
    pen.line([[0, -FLOOR + 0.28 + lift], [0, eye]], 0.026)
    pen.disc(0, eye, 0.038)
    pen.traceRing(0, eye, 0.018, 0.009)
    pen.engrave(`${WHEEL.floor} Н`, 0, -FLOOR + 0.145, 0.15)
  })
  pen.frame(X, Y, wheel.hand + DOWN, () => {
    stamp(pen, POINTER)
    pen.frame(HAND - 0.02, 0, Math.PI - wheel.out * 1.75, () => stamp(pen, FINGER))
  })
}

// Fallen leaves lie under the wheel, deepest where whoever is thrown comes down.
const HEAP = { from: 119.75, to: X + WHEEL.wall - 0.03 }
const deep = (x) => 0.045 + 0.17 * Math.exp(-(((x - X - WHEEL.wall + 0.1) / 0.75) ** 2)) + 0.1 * Math.exp(-(((x - 126.9) / 1.3) ** 2)) + 0.08 * Math.exp(-(((x - 121) / 1) ** 2))
const LEAVES = part(({ shape, line }) => {
  const next = random(77), { from, to } = HEAP
  const top = Array.from({ length: 90 }, (_, i) => from + ((to - from) * i) / 89)
  shape([...top.map((x) => [x, UPPER + deep(x) * 0.62]), [to, UPPER - 0.05], [from, UPPER - 0.05]])
  for (let i = 0; i < 520; i++) {
    const x = from + next() * (to - from), y = UPPER + deep(x) * (0.35 + next() * 0.65), a = (next() - 0.5) * 2.2, l = 0.035 + next() * 0.035, w = l * (0.4 + next() * 0.25)
    const at = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v]
    shape([at(-l, 0), at(-l * 0.2, w), at(l, 0), at(-l * 0.2, -w)])
    if (i % 5 === 0) line([at(-l * 0.8, 0), at(l * 0.8, 0)])
  }
})
export function drawLeaves(pen) {
  if (pen.sees(HEAP.from, HEAP.to)) stamp(pen, LEAVES, 0.008)
}
// How deep the leaves are where somebody comes down, 0 where there are none.
export const leavesAt = (x, y) => (x > HEAP.from && x < HEAP.to && y < UPPER + 0.2 ? deep(x) : 0)
