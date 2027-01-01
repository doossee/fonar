import { CLOCK, leanOf } from '../clock.js'
import { number } from '../lessons.js'
import { drawHook, ringOfNotches } from './clockwheel.js'
import { drawBell } from './clockdial.js'
import { drawChain, drawFerry, drawGangway } from './clockferry.js'
import { BOB, FRAMEWORK, JETTY, LANDING_JETTY, LATH, NAIL, RIGHT, ROPE, STRUTS, WEIGHT, WHEEL, drawMarks } from './clockframe.js'
import { drawPebble } from './clockpebble.js'
import { crankHandle, drawCrank } from './crank.js'
import { clamp, near, smooth } from './ease.js'
import { drawPiece } from './joinery.js'
import { wind } from './parts.js'
import { arc, rect } from './shapes.js'
import { drawSign } from './sign.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'

// The clock that counts the swings of a pendulum, the jetty it stands on and the ferry that it has to catch.
const LOW = 2.4, CORD = { x: CLOCK.cord - CLOCK.x + 0.16, y: 1.98, long: 0.7 }
const swings = (n) => `${n} ${n < 5 ? 'качания' : 'качаний'}`

// What the moving parts remember between two pictures.
const records = new WeakMap()
function recall({ sim, time }) {
  const { clock } = sim, pulled = clock.set === null ? 0 : 1, fallen = clock.hook === null ? 0 : 1
  if (!records.has(sim)) records.set(sim, { time, cord: pulled, fallen, open: pulled, wheel: clock.swings, v: clock.v, lean: 0, turns: 0, rung: 9, state: clock.state })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  // The ferry leans against a change of its speed like a weight on a spring.
  m.turns += (-60 * m.lean - 3.5 * m.turns) * dt - (clock.v - m.v) * 0.9
  m.lean = clamp(m.lean + m.turns * dt, -0.9, 0.9)
  m.rung = clock.state === 'measures' && m.state !== 'measures' ? 0 : m.rung + dt
  return Object.assign(m, {
    time, v: clock.v, state: clock.state, cord: near(m.cord, pulled, 14, dt), open: near(m.open, pulled, 16, dt), fallen: near(m.fallen, fallen, 34, dt), wheel: near(m.wheel, clock.swings, 18, dt),
  })
}
const angleOf = (length) => -length * 4
export const lengthGrip = ({ clock }) => crankHandle(CLOCK.crank, CLOCK.deck, angleOf(clock.length))
export const cordGrip = (sim) => ({ x: CLOCK.x + CORD.x, y: CLOCK.deck + tasselGrip(CORD.y, CORD.long, TUG * (records.get(sim)?.cord ?? 0)) })

// The rope of the pendulum comes from the crank, runs under the beam and ends over the nail.
function drawFeed(pen, { length }) {
  pen.rope([[ROPE.x - 0.07, LOW], [ROPE.x - 0.07, ROPE.y], ...arc(ROPE.x, ROPE.y, ROPE.r, Math.PI, Math.PI / 2, 5), [NAIL.x - 0.03, NAIL.y + 0.055], [NAIL.x, NAIL.y]], 0.022, length)
  pen.wheel(ROPE.x, ROPE.y, ROPE.r, length / ROPE.r, { spokes: 4, rim: 0.3, hub: 0.4 })
}
function drawPendulum(pen, clock, open) {
  const { length } = clock
  pen.frame(NAIL.x, NAIL.y, -CLOCK.lean, () => {
    drawPiece(pen, LATH)
    drawMarks(pen)
    // The catch lies round the rope over the weight and swings back when the cord is pulled.
    pen.frame(-0.06, -length + BOB + 0.13, open * 2.2, () => {
      pen.shape(rect(-0.06, -0.022, 0.12, 0.022))
      pen.shape(rect(0.09, -0.022, 0.12, 0.06))
      pen.disc(0, 0, 0.034)
      pen.bolts([[0, 0]], 0.011)
    })
  })
  pen.frame(NAIL.x, NAIL.y, leanOf(clock), () => {
    pen.rope([[0, 0], [0, -length + BOB + 0.09]], 0.024, length)
    pen.frame(0, -length, 0, () => drawPiece(pen, WEIGHT))
  })
  pen.disc(NAIL.x, NAIL.y, 0.05)
  pen.traceRing(NAIL.x, NAIL.y, 0.036, 0.01)
  pen.bolts([[NAIL.x, NAIL.y]], 0.014)
}

export function drawClock(pen, stage) {
  if (!pen.sees(CLOCK.x - 1, CLOCK.bank + 1)) return
  const { sim, poses, time } = stage, { clock } = sim, m = recall(stage), { x } = poses.get(sim.ferryBody)
  drawPebble(pen, clock)
  drawChain(pen, x, clock.s)
  drawFerry(pen, clock, x, { time, lean: m.lean })
  drawBell(pen, clock, m.rung)
  pen.frame(CLOCK.x, CLOCK.deck, 0, () => drawFeed(pen, clock))
  drawCrank(pen, CLOCK.crank, CLOCK.deck, angleOf(clock.length), `${number(sim.tasks.clock.set, 2)} м`, { chain: LOW })
  pen.frame(CLOCK.x, CLOCK.deck, 0, () => {
    for (const build of [JETTY, LANDING_JETTY]) drawPiece(pen, build)
    drawPiece(pen, STRUTS)
    drawPiece(pen, FRAMEWORK)
    ringOfNotches(pen, clock.q.n, m.wheel)
    drawHook(pen, m.fallen, clock)
    drawSign(pen, WHEEL.x - 0.1, 0, [swings(clock.q.n)], { seed: 17, size: 0.3, middle: 4.12 })
    drawPendulum(pen, clock, smooth(m.open))
    // The cord goes up along the post to the catch and to the wheel.
    pen.line([[CORD.x, CORD.y], [RIGHT - 0.12, CORD.y + 0.16], [RIGHT - 0.12, WHEEL.y - 0.42 - m.cord * 0.05], [WHEEL.x + 0.3, WHEEL.y - 0.3]], 0.011)
    pen.shape(rect(CORD.x - 0.03, CORD.y - 0.014, RIGHT, CORD.y + 0.014))
    pen.disc(CORD.x, CORD.y, 0.026)
    drawTassel(pen, CORD.x, CORD.y, CORD.long, TUG * m.cord, wind(time, CLOCK.cord) * 0.014)
  })
  drawGangway(pen, poses.get(sim.gangwayBody), [CLOCK.x + RIGHT + 0.12, CLOCK.deck + 2.7])
}
