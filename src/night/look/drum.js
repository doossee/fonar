import { BLOW, DRUM, LOWER, fallSpeed } from '../drum.js'
import { HIDE } from '../machines.js'
import { DT } from '../units.js'
import { clamp, near } from './ease.js'
import { BOUNCE, createCrumbs, drawCrumbs, moveCrumbs, throwCrumbs } from './drumcrumbs.js'
import { drawDust } from './drumdust.js'
import { drawNearSide, drawShell, hideUnder } from './drumshell.js'
import { GIVE } from './bough.js'
import { drawCatches, drawRig, drawTable } from './hoist.js'
import { drawWeights } from './ironweights.js'
import { drawOak } from './oak.js'
import { drawSelector, gripAt, placed, swung } from './selector.js'

// While the drum is in one of these states the catches hold it.
const HELD = ['ready', 'step', 'stamp', 'down', 'wait', 'up']
// How long after the blow has begun the catches wait above before they come down as fast as the drum is let down.
const FOLLOW = 0.35
const HOOKING = 0.5, LONG_AGO = -99
// So fast the stamp throws up what lies next to the feet, in m/s. When the child lands it is this share of the speed of the hide.
const STAMPED = 0.3, LANDED = 0.4

const moments = new WeakMap()
const firstMoment = ({ drum }, time, y) => ({
  time, y, rise: 0, state: drum.state, slipped: drum.slipped, off: 0, open: HELD.includes(drum.state) ? 0 : 1,
  holds: DRUM.hooks.map((_, i) => (i < drum.count ? 1 : 0)), lever: { from: placed(drum.set), to: placed(drum.set), at: LONG_AGO },
  boom: LONG_AGO, freed: LONG_AGO, slip: LONG_AGO, grab: LONG_AGO, let: LONG_AGO, load: 0, jolt: { at: LONG_AGO, hard: 1 }, crumbs: createCrumbs(),
})
// Notes when things happened that go on trembling for a while.
function noteChanges(m, { state, slipped, set, time: lasts, dentSpeed }, time) {
  if (m.state !== state) {
    if (state === 'fall') {
      m.freed = time
      throwCrumbs(m.crumbs, (give) => STAMPED * give)
    }
    if (state === 'blow' || (state === 'fly' && m.state === 'fall')) {
      m.boom = time - lasts - (state === 'fly' ? BLOW : 0)
      m.jolt = { at: m.boom + BLOW, hard: 1 }
    }
    // The hide comes up with the speed of the fall against crumbs that still fall as fast. Where it gives way they bounce off it.
    if (state === 'fly' && m.state !== 'hang') throwCrumbs(m.crumbs, (give) => fallSpeed() * (1 + 2 * BOUNCE * give))
    if (state === 'land' && m.state === 'fly') {
      m.jolt = { at: time - lasts, hard: 0.5 }
      throwCrumbs(m.crumbs, (give) => LANDED * dentSpeed * give)
    }
    if (state === 'hang') m.grab = time
    if (m.state === 'hang') m.let = time
  }
  if (slipped && !m.slipped) m.slip = time
  if (m.lever.to !== placed(set)) m.lever = { from: m.stick.angle, to: placed(set), at: time }
  Object.assign(m, { state, slipped })
}
// `off` is how far the catches are above the ears of the drum. They stay above while it falls and come down after it.
function moveCatches(m, y, time, dt) {
  const held = HELD.includes(m.state)
  if (held) m.off = near(m.off, 0, 14, dt)
  else if (m.state === 'fall' || time - m.boom < FOLLOW) m.off = DRUM.drop - y
  else m.off = Math.max(0, m.off + (m.y - y) - LOWER * dt)
  const closing = held || (m.state === 'land' && y < 0.01 && m.off < 0.01)
  m.open = clamp(m.open + (closing ? -dt / 0.14 : dt / 0.05))
}
// What lies on the hide goes with it, and flies when the hide stops, comes against it or throws it up.
function shakeHide(m, stage, y, time, dt) {
  const rise = dt ? (y - m.y) / dt : m.rise
  m.press = pressOf(stage, y, m.jolt, time)
  const hide = hideUnder(m.press)
  moveCrumbs(m.crumbs, { top: (x) => y + hide(x), rise, jerk: rise - m.rise, pressed: m.state === 'blow' }, dt)
  m.rise = rise
}
// What has to be remembered between two pictures: where the catches are, how far the hooks have turned, where the lever stands.
function momentOf(stage) {
  const { sim, time, late, poses } = stage, { drum } = sim, y = poses.get(sim.drumBody).y + HIDE / 2 - DRUM.low
  if (!moments.has(sim)) moments.set(sim, firstMoment(sim, time, y))
  const m = moments.get(sim), dt = clamp(time - m.time, 0, 0.2)
  noteChanges(m, drum, time)
  moveCatches(m, y, time, dt)
  shakeHide(m, stage, y, time, dt)
  m.holds = m.holds.map((hold, i) => clamp(hold + (i < drum.count ? dt : -dt) / HOOKING))
  m.stick = swung(m.lever, time - m.lever.at)
  if (drum.state === 'hang') m.load = drum.x
  return Object.assign(m, { time, late, y, bend: drum.bend })
}

// The point of the handle that a hand takes hold of. The hand is moved in the step after the last picture and shown in the next
// one, so it is led to where the lever will be then.
export function leverGrip(sim) {
  const m = moments.get(sim)
  return gripAt(m ? swung(m.lever, m.time + m.late + DT - m.lever.at).angle : placed(sim.drum.set))
}

const fading = (t, rate) => (t < 0 ? 0 : Math.exp(-rate * t))
// How the hide gives way: how deep, where the boots are, and what is left of its trembling.
function pressOf({ sim: { drum, face }, walker }, y, { at, hard }, time) {
  const top = DRUM.low + y, on = Math.abs(walker.x - DRUM.x) < DRUM.half && walker.y < top + 0.1, t = time - at
  return {
    dent: drum.state === 'blow' ? Math.max(0, top - walker.y) : drum.dent, at: on ? clamp(walker.x - DRUM.x + 0.035 * face, -0.5, 0.5) : 0,
    ripple: 0.016 * hard * fading(t, 3.4) * Math.sin(t * 58),
  }
}
// How much of the weight of the child hangs on the bough: it swings on after the hands have taken hold and let go, or have
// knocked it up. Its leaves tremble then, most of all after a knock.
function boughOf({ time, grab, let: gone, state, load, slip, bend }) {
  const bounce = (t) => fading(t, 4) * Math.cos(t * 12), shaken = time - slip
  return {
    load: DRUM.x + load, pull: (state === 'hang' ? 1 - bounce(time - grab) : bounce(time - gone)) - bend / GIVE, shaken,
    shake: Math.max(fading(shaken, 1.4), 0.4 * fading(time - grab, 2.2), 0.4 * fading(time - gone, 2.2)),
  }
}
function drawMachine(pen, m) {
  const { y, off, open } = m, since = m.time - m.boom, freed = m.time - m.freed
  const kick = 0.018 * fading(freed, 9) * Math.sin(freed * 40), swing = 0.05 * fading(freed, 1.5) * Math.sin(freed * 4.7)
  drawRig(pen, { y, out: DRUM.drop - y - off, shiver: 0.014 * fading(since, 3.5) * Math.sin(since * 60) })
  drawWeights(pen, DRUM.low + y - DRUM.tall, m.holds, (i) => 0.06 * fading(since, 1.2) * Math.sin(since * 6.3 + i * 0.25))
  drawTable(pen)
  pen.frame(0, DRUM.low, 0, () => drawDust(pen, m.time - m.jolt.at, m.jolt.hard))
  pen.frame(0, DRUM.low + y, 0, () => drawShell(pen, m.press))
  drawCatches(pen, { high: y + off + kick, open, swing })
  pen.frame(0, DRUM.low, 0, () => drawCrumbs(pen, m.crumbs))
}

export function drawDrum(pen, stage) {
  if (!pen.sees(DRUM.lever - 1, DRUM.x + 6)) return
  const m = momentOf(stage)
  drawSelector(pen, m.stick)
  pen.frame(DRUM.x, 0, 0, () => drawMachine(pen, m))
  drawOak(pen, boughOf(m), m.time)
}
export function drawDrumFront(pen, { sim }) {
  const m = moments.get(sim)
  if (!m || !pen.sees(DRUM.x - 1, DRUM.x + 1)) return
  pen.frame(DRUM.x, DRUM.low + m.y, 0, () => drawNearSide(pen, m.press))
}
