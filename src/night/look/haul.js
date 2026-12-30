import { TAU } from '../units.js'
import { WAGONS } from '../wagons.js'
import { clamp, mix, near, smooth } from './ease.js'
import { arc, polar, rect } from './shapes.js'
import { part, stamp } from './tackle.js'

// What takes the loads home when the ride is over: a rope on a drum that hangs under a beam, and beside the drum a small motor
// whose roller presses on its rim.
const MOTOR = { r: 0.08, roller: 0.045, foot: 0.112 }
const HOUSING = part(({ shape, line, ring, rivets }) => {
  const { r, foot } = MOTOR
  shape(Array.from({ length: 96 }, (_, i) => polar(r + (i % 4 < 2 ? 0.006 : 0), (i / 96) * TAU)))
  shape(rect(-0.045, 0, 0.045, foot))
  shape(rect(-0.085, foot - 0.018, 0.085, foot))
  shape(rect(-0.026, -r - 0.032, 0.036, 0))
  shape(rect(-0.033, -r - 0.042, 0.043, -r - 0.03))
  ring(0, 0, r * 0.78)
  line([[-0.08, foot - 0.017], [0.08, foot - 0.017]])
  rivets([[-0.065, foot - 0.009], [0.065, foot - 0.009]], 0.006)
})
// `at` is the side of the rim on which the roller presses, `travel` how far the rim has gone past it.
export function drawMotor(pen, { x, y, rim }, at, travel) {
  const [dx, dy] = polar(rim + MOTOR.roller, at)
  pen.frame(x + dx, y + dy, 0, () => stamp(pen, HOUSING))
  pen.wheel(x + dx, y + dy, MOTOR.roller, -travel / MOTOR.roller, { spokes: 3, rim: 0.3, hub: 0.4 })
}
// The strap that carries the axle (x, y) of a wheel under a beam.
export const hanger = (x, y, beam) => part(({ shape, ring }) => {
  shape([[x - 0.022, y - 0.026], [x + 0.022, y - 0.026], [x + 0.028, beam], [x - 0.028, beam]])
  ring(x, y, 0.011)
})

// A line led over supports. `hang` tells how deep the stretch that begins at x would hang if it were two metres long: the
// bend stays the same, so a shorter stretch hangs less. `shake` is how far it swings there.
export function strung(knots, hang, shake) {
  const points = [knots[0]]
  for (let i = 1; i < knots.length; i++) {
    const [ax, ay] = knots[i - 1], [bx, by] = knots[i], long = Math.abs(bx - ax), steps = Math.max(1, Math.ceil(long * 4))
    const deep = hang(ax) * long ** 2, wide = shake(ax, i), waves = Math.PI * Math.round(long * 1.2)
    for (let k = 1; k <= steps; k++) {
      const t = k / steps
      points.push([ax + (bx - ax) * t, ay + (by - ay) * t - t * (1 - t) * deep + Math.sin(t * waves) * wide])
    }
  }
  return points
}
// The knots with one more at x, where a jaw lifts the hanging line to the height of its supports as it closes, from 0 to 1.
function gripped(knots, x, hang, closed) {
  const next = knots.findIndex(([to], i) => i && (to - x) * (knots[i - 1][0] - x) <= 0)
  if (next < 1) return knots
  const [ax, ay] = knots[next - 1], [bx, by] = knots[next], level = ay + ((by - ay) * (x - ax)) / (bx - ax)
  return [...knots.slice(0, next), [x, level - hang(ax) * (x - ax) * (bx - x) * (1 - closed)], ...knots.slice(next)]
}

// The endless rope of the wagons. The upper strand runs to the right and brings the left wagon home, the lower one runs
// to the left and brings the right wagon home. All radii are measured to the middle of the rope.
export const RAIL = WAGONS.top - 0.35
export const STRANDS = { other: RAIL + 0.11, own: RAIL + 0.05 }
const ROPE = 0.028, SLEEPER = RAIL - 0.043, STRINGER = RAIL - 0.24
const TURN = { x: 42.21, y: STRANDS.other - 0.07, r: 0.07 }
const DRUM = { x: 60.15, y: STRINGER - 0.23, r: 0.145, rim: 0.195 }
// Where the drive under the end of the track begins.
export const DRIVE_FROM = DRUM.x - 0.35
const OVER = { x: DRUM.x + DRUM.r - 0.06, y: STRANDS.other - 0.06, r: 0.06 }
const UNDER = { x: DRUM.x - DRUM.r - 0.04, y: STRANDS.own - 0.04, r: 0.04 }
// The rollers stand on sleepers halfway between the stakes of the signal wire.
const ROLLERS = [42.9, 44.4, 46.4, 48.4, 50.4, 52.4, 54.4, 56.4, 58.4], ROLLER = { r: 0.028, aside: 0.04 }
const rollersOf = (strand, side) => ROLLERS.map((x) => ({ x: x + side * ROLLER.aside, y: strand - ROPE / 2 - ROLLER.r }))
const HIGH = rollersOf(STRANDS.other, 1), LOW = rollersOf(STRANDS.own, -1), ROLLING = [...HIGH, ...LOW]

const ALONG = [[TURN.x, TURN.y + TURN.r], ...HIGH.map(({ x }) => [x, STRANDS.other]), [OVER.x, STRANDS.other]]
const BACK = [[UNDER.x, STRANDS.own], ...[...LOW].reverse().map(({ x }) => [x, STRANDS.own]), [TURN.x, TURN.y - TURN.r]]
// The whole rope once round, in the direction in which it runs.
const loopOf = (along, back, hang, shake) => [
  ...strung(along, hang.along, shake),
  ...arc(OVER.x, OVER.y, OVER.r, Math.PI / 2, 0, 4),
  ...arc(DRUM.x, DRUM.y, DRUM.r, 0, -Math.PI, 14),
  ...arc(UNDER.x, UNDER.y, UNDER.r, 0, Math.PI / 2, 4),
  ...strung(back, hang.back, shake),
  ...arc(TURN.x, TURN.y, TURN.r, -Math.PI / 2, -Math.PI * 1.5, 10),
]
const lengthOf = (points) => points.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - points[i][0], y - points[i][1]), 0)
const BINDING = { every: lengthOf(loopOf(ALONG, BACK, { along: () => 0.01, back: () => 0.01 }, () => 0)) / 13, long: 0.11, twine: 0.008, gap: 0.022 }

const STANDS = part(({ shape, rod, disc, line }) => {
  for (const x of ROLLERS) shape(rect(x - 0.065, SLEEPER - 0.01, x + 0.065, SLEEPER + 0.012))
  for (const { x, y } of HIGH) shape([[x - 0.016, SLEEPER], [x + 0.016, SLEEPER], [x + 0.008, y], [x - 0.008, y]])
  // The fork that holds the last sheave is bolted to the stop of the wagon.
  rod([[TURN.x - 0.17, TURN.y], [TURN.x, TURN.y]], 0.026)
  disc(TURN.x, TURN.y, 0.024)
  for (const { x, y } of [OVER, UNDER]) {
    const foot = x === OVER.x ? x + 0.13 : x - 0.04
    shape([[foot - 0.03, SLEEPER - 0.01], [foot + 0.03, SLEEPER - 0.01], [x + 0.014, y + 0.014], [x - 0.014, y + 0.014]])
  }
  line([[TURN.x - 0.1, TURN.y + 0.008], [TURN.x - 0.02, TURN.y + 0.008]])
})
const HANGER = hanger(DRUM.x, DRUM.y, STRINGER + 0.03)

// The bindings are dashes of the rope itself, so that they bend round a sheave with it: a black body and three turns of twine.
// They begin half a step on, so that none of them rests on a sheave before the first haul.
function drawBindings(pen, loop, s) {
  const { g } = pen, { every, long, twine, gap } = BINDING, turns = 3 * twine + 2 * gap
  g.save()
  // Round ends, which other drawings may leave behind, would make balls of the twine.
  g.lineCap = 'butt'
  g.setLineDash([long, every - long])
  g.lineDashOffset = (long - every) / 2 - s
  pen.line(loop, ROPE + 0.018)
  g.setLineDash([twine, gap, twine, gap, twine, every - turns])
  g.lineDashOffset = (turns - every) / 2 - s
  pen.trace([loop], ROPE + 0.006)
  g.restore()
}
// `s` is how far the rope has run, `grip` how firmly each wagon holds its strand, `own` and `other` are where the wagons are.
export function drawHaulLine(pen, { s, grip, quiver }, own, other, time) {
  const jaws = { own: own - jawAt(STRANDS.own), other: other + jawAt(STRANDS.other) }, pull = Math.max(grip.own, grip.other)
  // The rope is tight from each clamp onwards as far as the drum; what no clamp pulls hangs a little deeper meanwhile.
  const deep = (tight) => 0.012 + pull * 0.006 - tight * 0.015
  const hang = {
    along: (x) => deep(Math.max(grip.own, x < jaws.other ? 0 : grip.other)),
    back: (x) => deep(x > jaws.own ? 0 : grip.own),
  }
  const along = gripped(ALONG, jaws.other, hang.along, grip.other), back = gripped(BACK, jaws.own, hang.back, grip.own)
  const loop = loopOf(along, back, hang, (x) => quiver * Math.sin(time * 46 + x * 1.9))
  drawMotor(pen, DRUM, 2.62, (-s * DRUM.rim) / DRUM.r)
  pen.rope(loop, ROPE, -s)
  drawBindings(pen, loop, s)
  pen.wheel(DRUM.x, DRUM.y, DRUM.rim, -s / DRUM.r, { spokes: 5, rim: 0.22, hub: 0.2 })
  stamp(pen, HANGER)
  pen.wheel(TURN.x, TURN.y, TURN.r - ROPE / 2, -s / TURN.r, { spokes: 4, rim: 0.24, hub: 0.3 })
  pen.wheel(OVER.x, OVER.y, OVER.r - ROPE / 2, -s / OVER.r, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.wheel(UNDER.x, UNDER.y, UNDER.r - ROPE / 2, s / UNDER.r, { spokes: 3, rim: 0.3, hub: 0.4 })
  stamp(pen, STANDS)
  for (const { x, y } of ROLLING) {
    pen.disc(x, y, ROLLER.r)
    pen.traceRing(x, y, ROLLER.r * 0.4, 0.007)
  }
}

// A clamp hangs in the middle under a wagon and reaches towards home. Free, it is drawn up between the beams with its jaw open.
const REACH = 0.26, PIVOT = -0.15, UP = -0.128, OPEN = 0.5
// Up to BITE the arm comes down to the strand, from there on the jaw closes. Near home it gives way and the rope slips through.
const BITE = 0.6, gripOf = (shut) => smooth((shut - BITE) / (1 - BITE))
const JAW = [[-0.012, 0.004], [0.105, 0.004], [0.12, 0.018], [0.1, 0.036], [0.01, 0.038], [-0.012, 0.03]]
// The lower jaw is a lip no deeper than the rope, so that it clears the rollers on which the rope lies.
const LIP = [[-0.012, 0], [0.108, 0], [0.116, 0.006], [0.1, ROPE / 2], [-0.012, ROPE / 2]]
// How far from the middle of the wagon the jaws hold a strand of this height.
const jawAt = (strand) => Math.sqrt(REACH ** 2 - (strand - WAGONS.top - PIVOT) ** 2) + 0.05
// `side` is the direction of home, `strand` the height of its rope seen from the floor of the wagon, `shut` goes from 0 to 1.
export function drawClamp(pen, side, strand, shut) {
  const y = mix(UP, strand, smooth(shut / BITE)), x = side * Math.sqrt(REACH ** 2 - (y - PIVOT) ** 2)
  const open = OPEN * (1 - gripOf(shut))
  const c = Math.cos(open), s = Math.sin(open)
  pen.shape([[-0.05, -0.15], [0.05, -0.15], [0.02, PIVOT - 0.026], [-0.02, PIVOT - 0.026]])
  pen.line([[0, PIVOT], [x, y]], 0.026)
  pen.trace([[[x * 0.12, PIVOT + (y - PIVOT) * 0.12], [x * 0.9, PIVOT + (y - PIVOT) * 0.9]]], 0.008)
  pen.shape(JAW.map(([a, b]) => [x + side * a, y + b]))
  pen.shape(LIP.map(([a, b]) => [x + side * (a * c - b * s), y - b * c - a * s]))
  pen.disc(x, y + 0.008, 0.021)
  pen.bolts([[0, PIVOT], [x, y + 0.008]], 0.007)
}

const SHUTTING = 0.22, OPENING = 0.35
// How far a jaw may close on the moving rope: not before the rope has caught up with the wagon, and less and less where the
// wagon falls behind it near home.
function together(wagon, rope) {
  if (wagon > rope + 0.05) return 0
  return rope ? clamp(wagon / rope) : 1
}
// What the rope remembers between two pictures: how far each clamp is shut, and how the drum runs out when the motor stops.
const records = new WeakMap()
// `late` is by how many seconds the picture is behind the simulation.
export function haulOf({ wagons }, time, late) {
  if (!records.has(wagons)) records.set(wagons, { time, own: 0, other: 0, v: 0, out: 0 })
  const m = records.get(wagons), { rope, state, idle } = wagons, hauls = state === 'back', dt = clamp(time - m.time, 0, 0.1)
  m.time = time
  // The arms come down while the rope still lies.
  const down = hauls || (state === 'run' && idle > WAGONS.wait - SHUTTING)
  for (const name of ['own', 'other']) {
    const { s, v } = wagons[name], goal = down && s > 0 ? BITE + (1 - BITE) * together(-v, rope.v) : 0
    m[name] = m[name] < goal ? Math.min(goal, m[name] + dt / SHUTTING) : Math.max(goal, m[name] - dt / OPENING)
  }
  m.v = hauls ? rope.v : near(m.v, 0, 9, dt)
  if (!hauls) m.out += m.v * dt
  // The motor speeds the rope up evenly, so its speed tells how long ago it has started with a jerk.
  const quiver = hauls ? 0.013 * Math.exp((-4 * rope.v) / WAGONS.haul) : 0.004 * Math.min(1, m.v)
  return { s: rope.s + m.out - rope.v * late, quiver, shut: m, grip: { own: gripOf(m.own), other: gripOf(m.other) } }
}
