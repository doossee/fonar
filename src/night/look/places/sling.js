import { number } from '../../lessons.js'
import { PAIR, SLING, isDecided } from '../../sling.js'
import { TASKS } from '../../tasks/index.js'
import { G } from '../../units.js'
import { UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { SPEED, PUSH } from '../lensparts.js'
import { cordGrip, crankGrip, drawSling } from '../sling.js'
import { fireGrip } from '../slingpair.js'

const { x: end, top, tries } = SLING, EACH = 0.2
// Marks of the bundle after every fifth of a second, as far as the height of the net. No times stand beside them.
function marksOf({ q, set, state, time }) {
  const { aside, up, time: ends } = TASKS.sling.outcome(q, set), last = state === 'flies' ? Math.min(time, ends) : ends
  return Array.from({ length: Math.floor(last / EACH + 1e-6) + 1 }, (_, i) => [end + aside * i * EACH, top + up * i * EACH - (G * (i * EACH) ** 2) / 2])
}
function lens(o) {
  const { sim, text, span, dots, arrow, row, seen } = o, { slinger, tasks } = sim, { q } = slinger, { set, state } = tasks.sling
  if (seen(end + tries) && slinger.pair.marks) text(end + tries + 1.2, UPPER - 0.4 * row, 'след каждые 0,1 с', { size: 0.24, color: PUSH })
  if (state !== 'set') {
    if (!['ready', 'slides'].includes(slinger.state)) dots(marksOf(slinger), 0.07, PUSH)
    return
  }
  const { l, a, b, R } = q, long = 0.5 + set * 0.07, tip = [(a / l) * long, (b / l) * long], y = UPPER - 0.42
  arrow(end + 0.12, top + (0.12 * b) / a, ...tip, SPEED)
  text(end + tip[0] + 0.3, top + tip[1] + 0.26 * row, `${number(set)} м/с`, { size: 0.26, color: SPEED, align: 'left' })
  span(end, end + R, y, `${number(R)} м`)
  text(end - 0.25, y - 0.66 * row, `жёлоб ${number(l)} м: вбок ${number(a)} м, вверх ${number(b)} м`, { size: 0.26, align: 'right' })
}
// What the slanting pebble leaves on the ground under its way, until the pebbles are fired again.
function drawTrail({ sim, strokes, dots, seen }) {
  const { marks } = sim.slinger.pair, x0 = end + tries
  if (!marks || !seen(x0)) return
  const at = Array.from({ length: marks }, (_, i) => x0 + PAIR.aside * PAIR.each * i)
  strokes(at.map((x) => [[x, UPPER + 0.02], [x, UPPER + 0.15]]), CHALK, 0.012)
  dots(at.map((x) => [x, UPPER + 0.015]), 0.045, CHALK)
}
// How the machine has ended, seen without the lens too: whoever has missed has to see on which side and by how much.
function outcome(o) {
  drawTrail(o)
  const { sim, row, text, strokes } = o, { state, outcome: result } = sim.tasks.sling, { q } = sim.slinger
  if (!result || !isDecided(sim.slinger)) return
  const x = end + q.R, at = end + result.at, low = top - 1.2
  if (state === 'won') return text(x, top - SLING.sinks - SLING.deep - 0.24 - 0.1 * row, 'узелок в сетке', { size: 0.26 })
  strokes([[[at, top + 0.14], [at, low]], [[x, top - SLING.deep - 0.12], [x, low]], [[at, low + 0.08], [x, low + 0.08]]], PUSH)
  const close = Math.abs(result.at - q.R) < 0.3 ? 2 : 1
  text(Math.min((x + at) / 2, x + 1.5), low - 0.18 * row, `узелок опустился в ${number(result.at, close)} м, сетка в ${number(q.R)} м`, { size: 0.28, color: PUSH })
}

export const look = {
  back: drawSling,
  lens,
  outcome,
  grips: { fire: fireGrip, speed: crankGrip, notch: crankGrip, cord: cordGrip, pulled: cordGrip },
  answers: {
    knocks: (sim, _, fx) => fx.crumbs(end + tries + 2.45, UPPER + PAIR.high - 0.1, 4, 0.1),
    thumps: ({ slinger: { bundle } }, _, fx) => fx.puff(end + bundle.x, UPPER, 5, 0.8),
    rustles: ({ slinger: { bundle } }, _, fx) => fx.crumbs(end + bundle.x, UPPER + 1.6, 10, 0.7),
    netted: ({ slinger: { q } }, _, fx) => fx.crumbs(end + q.R, top - SLING.deep, 4, 0.2),
    spans: (sim, _, fx) => fx.puff(end + SLING.hinge + SLING.gap + 0.1, UPPER, 9, 1.1, 0.2),
  },
}
