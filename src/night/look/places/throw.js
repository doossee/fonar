import { number } from '../../lessons.js'
import { TASKS } from '../../tasks/index.js'
import { G } from '../../units.js'
import { PEBBLES, THROW, isDecided, pebblesAt } from '../../throw.js'
import { UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { SPEED, PUSH } from '../lensparts.js'
import { cordGrip, crankGrip, drawThrow } from '../throw.js'
import { START, tossGrip } from '../throwpost.js'

const { edge, top, size } = THROW
// Marks of the box after every tenth of a second, as far down as the rim. No times stand beside them.
function marksOf(thrower) {
  const { q, set, state, time, at } = thrower, last = state === 'flies' ? time : at ?? TASKS.throw.outcome(q, set).time
  return Array.from({ length: Math.floor(last / 0.1 + 1e-6) + 1 }, (_, i) => [edge + set * i * 0.1, top + size / 2 - (G * (i * 0.1) ** 2) / 2])
}
function lens(o) {
  const { sim, text, height, span, dots, arrow, row, seen } = o, { thrower, tasks } = sim, { q } = thrower, { set, state } = tasks.throw
  if (seen(edge + THROW.tries) && thrower.pebbles.marks) text(edge + THROW.tries + START.x + 0.75, UPPER - 0.4 * row, 'пара следов каждые 0,1 с', { size: 0.24, color: PUSH })
  if (state === 'set') {
    const y = UPPER - 0.36
    arrow(edge - 2.6, y, 0.4 + set * 0.12, 0, SPEED)
    text(edge - 1.9, y - 0.34 * row, `лента ${number(set)} м/с`, { color: SPEED, size: 0.26 })
    height(edge + q.x - 0.62, top, top - q.h, `${number(q.h)} м`, { align: 'right' })
    span(edge, edge + q.x, top - q.h - THROW.tall - 0.14, `${number(q.x)} м`)
  }
  if (state !== 'set' && thrower.state !== 'runs') dots(marksOf(thrower), 0.06, PUSH)
}
// The marks that the pebbles leave in the air, two and two, until they are thrown again.
function drawPairs({ sim, strokes, dots, seen }) {
  const { marks } = sim.thrower.pebbles, x0 = edge + THROW.tries + START.x
  if (!marks || !seen(x0)) return
  const pairs = Array.from({ length: marks }, (_, i) => pebblesAt(i * PEBBLES.each)).map(({ x, y }) => [x, UPPER + y])
  strokes(pairs.slice(1).map(([x, y]) => [[x0 + 0.08, y], [x0 + x - 0.08, y]]), CHALK, 0.01)
  dots(pairs.flatMap(([x, y]) => [[x0, y], [x0 + x, y]]), 0.045, CHALK)
}
// How the machine has ended, seen without the lens too: whoever has missed has to see on which side and by how much.
function outcome(o) {
  drawPairs(o)
  const { sim, row, text, strokes } = o, { state, outcome: end } = sim.tasks.throw, { q } = sim.thrower
  if (!end || !isDecided(sim.thrower)) return
  const rim = top - q.h, x = edge + q.x
  if (state === 'won') return text(x, rim - THROW.tall - 0.12 - 0.16 * row, 'ящик в ковше', { size: 0.26 })
  const at = edge + end.at, low = rim - 0.74, words = end.shield ? `ящик ударился о щит, до ковша ${number(q.x)} м` : `ящик упал в ${number(end.at, Math.abs(end.at - q.x) < 0.15 ? 2 : 1)} м, ковш в ${number(q.x)} м`
  strokes([[[at, rim + 0.12], [at, low]], [[x, rim - THROW.tall - 0.06], [x, low]], [[at, low + 0.08], [x, low + 0.08]]], PUSH)
  text((x + at) / 2, low - 0.18 * row, words, { size: 0.28, color: PUSH })
}

export const look = {
  back: drawThrow,
  lens,
  outcome,
  grips: { toss: tossGrip, speed: crankGrip, notch: crankGrip, cord: cordGrip, pulled: cordGrip },
  answers: {
    sinks: ({ thrower }, _, fx) => fx.splash(edge + thrower.box.x, 2.6, size / 2),
    patter: (sim, _, fx) => { for (const x of [0, pebblesAt(9).x]) fx.puff(edge + THROW.tries + START.x + x, UPPER, 3, 0.5) },
    boxed: ({ thrower: { q } }, _, fx) => fx.crumbs(edge + q.x, top - q.h - THROW.tall, 6, 0.3),
  },
  loud: ['shield'],
}
