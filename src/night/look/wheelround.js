import { CIRCLE } from '../tasks/wheel.js'
import { TAU } from '../units.js'
import { PLAYER } from '../world.js'
import { arc, polar, rect } from './shapes.js'
import { paintText } from './sign.js'
import { grain, part, stamp } from './tackle.js'

// What goes round on the axle: the wheel with its counterweight and the bucket with its catch, and the hand with the hook.
// Everything is drawn from the axle, with the bucket at the lowest point.
const DOWN = -Math.PI / 2
// The floor of the bucket is under the boots of the rider.
const FLOOR = CIRCLE + PLAYER.half + PLAYER.radius, HALF = 0.47, RAILS = [0.3, 0.6]
const RIM = { out: 3.11, in: 2.86, gap: 0.158 }
const HUB = 0.21
export const PULLEY = 0.72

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
// The belt runs on a wheel with six arms behind the spokes.
const DRIVE = part(({ shape, disc, bore, ring, rivets, line }) => {
  disc(0, 0, PULLEY)
  bore(0, 0, PULLEY - 0.06)
  ring(0, 0, PULLEY - 0.03)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU, at = (r, w) => polar(Math.hypot(r, w), a + Math.atan2(w, r)), far = PULLEY - 0.02
    shape([at(0.12, -0.05), at(far, -0.028), at(far, 0.028), at(0.12, 0.05)])
    line([at(0.28, 0), at(PULLEY - 0.1, 0)])
    rivets([polar(PULLEY - 0.03, a)], 0.012)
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


// The catch stands beside the bucket: a shoe on its side presses on a strong spring, and when it has come down to the ring that the crank
// has set, the rod behind it pulls the belt off its wheel.
const CATCH = { x: -HALF - 0.17, foot: -RIM.in + 0.02, long: 0.52, deep: 0.3, most: 2600 }
const SEAT = part(({ shape, rod, line, rivets }) => {
  const { x, foot, long } = CATCH
  shape(rect(x - 0.1, foot - 0.06, x + 0.1, foot))
  rod([[x, foot - 0.02], [x, foot + long + 0.12]], 0.02)
  line([[x - 0.08, foot - 0.02], [x + 0.08, foot - 0.02]])
  rivets([[x - 0.07, foot - 0.035], [x + 0.07, foot - 0.035]], 0.01)
})
const downTo = (force) => CATCH.foot + CATCH.long - CATCH.deep * Math.min(1, Math.max(0, force) / CATCH.most)
function drawCatch(pen, press, spring, thrown) {
  const { x, foot } = CATCH, y = downTo(press), ring = downTo(spring)
  stamp(pen, SEAT)
  pen.coil(x, foot, x, y - 0.02, 0.062, 6, 0.024)
  pen.line([[x - 0.09, y], [x + 0.2, y]], 0.045)
  pen.trace([[[x - 0.07, y + 0.004], [x + 0.17, y + 0.004]]], 0.009)
  // The ring that is set, with the finger that the shoe strikes.
  pen.line([[x - 0.1, ring - 0.035], [x + 0.055, ring - 0.035]], 0.026)
  pen.line([[x - 0.1, ring - 0.06], [x - 0.1, ring + 0.01]], 0.03)
  pen.bolts([[x - 0.1, ring - 0.03]], 0.01)
  // The rod to the hub lies along the wheel.
  const pull = thrown * 0.07
  pen.line([[x - 0.1, ring - 0.03], [-0.3, -1.5 - pull], [-0.1, -PULLEY + 0.05 - pull]], 0.018)
  pen.line([[-0.2, -PULLEY - 0.02 - pull], [0.02, -PULLEY - 0.02 - pull]], 0.04)
  pen.bolts([[-0.3, -1.5 - pull]], 0.012)
}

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


function drawFloor(pen, open) {
  for (const side of [-1, 1]) {
    pen.g.save()
    pen.g.translate(side * HALF, -FLOOR)
    pen.g.scale(-side, 1)
    pen.g.rotate(-1.75 * open)
    stamp(pen, FLAP)
    pen.g.restore()
  }
}
// `press` is the force on the catch, `spring` the one that is set, `thrown` 0..1 how far the rod has been pulled, `open` the floor.
export function drawRound(pen, { press, spring, thrown, open }) {
  stamp(pen, DRIVE)
  stamp(pen, ROUND)
  stamp(pen, CAGE)
  drawCatch(pen, press, spring, thrown)
  drawFloor(pen, open)
}
export function drawBucketFront(pen, open, mass) {
  stamp(pen, FRONT)
  // The bolt of the floor stands out of the boards; the hook lifts it.
  const lift = open * 0.06, eye = -FLOOR + 0.375 + lift
  pen.line([[0, -FLOOR + 0.28 + lift], [0, eye]], 0.026)
  pen.disc(0, eye, 0.038)
  pen.traceRing(0, eye, 0.018, 0.009)
  paintText(pen, mass, 0, -FLOOR + 0.145, 0.235)
}
// `angle` is that of the hand from the lowest point, `out` 0..1 how far the finger at its end has come out.
export function drawHand(pen, angle, out) {
  pen.frame(0, 0, angle + DOWN, () => {
    stamp(pen, POINTER)
    pen.frame(HAND - 0.02, 0, Math.PI - out * 1.75, () => stamp(pen, FINGER))
  })
}
