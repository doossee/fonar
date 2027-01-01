import { number } from '../../lessons.js'
import { SPRING } from '../../spring.js'
import { UPPER } from '../../way.js'
import { WAGONS, isPushing, otherX, ownX } from '../../wagons.js'
import { CHALK } from '../chalk.js'
import { FORCE_SCALE, PUSH } from '../lensparts.js'
import { bar } from '../light.js'
import { cordGrip, drawPush, ironGrip, springGrip } from '../push.js'

const LOW = UPPER - 0.42, bumpers = (wagons) => [otherX(wagons) - WAGONS.half, ownX(wagons) + WAGONS.half]
const metres = (value, digits = 1) => `${number(value, digits)} м`

function springLens({ sim: { spring }, row, text }) {
  const { seen } = spring
  seen.toSorted((a, b) => a.kg - b.kg).forEach(({ kg, left, right }, i) =>
    text(SPRING.x, UPPER + 2.62 + (seen.length - 1 - i) * 0.36 * row, `слева ${kg} кг, справа 1 кг: пути ${metres(left)} и ${metres(right)}`, { size: 0.24, color: PUSH }))
}
function lens(o) {
  const { sim, p, row, text, strokes, arrow } = o, { wagons } = sim, { q, state, own, other, time } = wagons
  if (p.x < WAGONS.x - 1.4) return springLens(o)
  const [left, right] = bumpers(wagons), from = WAGONS.x + q.bell, to = from + 4 * WAGONS.half + WAGONS.gap
  if (state === 'waits') {
    o.span(WAGONS.x, from, LOW + 0.1, `её путь ${metres(q.bell)}`)
    o.span(to, to + q.gate, LOW + 0.1, `твой путь ${metres(q.gate)}`)
    return
  }
  if (state === 'rolls' && (isPushing(wagons) || time < 1.4)) {
    // Both forces are drawn from the place where the hands are, equally long.
    const long = WAGONS.force * FORCE_SCALE * 1.6, middle = (left + right) / 2, y = UPPER + 2.24
    for (const side of [-1, 1]) {
      arrow(middle + side * 0.12, y, side * long, 0, PUSH)
      text(middle + side * (long + 0.3), y, `${WAGONS.force} Н`, { size: 0.26, color: PUSH, align: side > 0 ? 'left' : 'right' })
    }
  }
  if (state !== 'rolls') return
  // The ways that both have come by now.
  for (const [a, b, s, name] of [[left, from, other.s, 'её путь'], [to, right, own.s, 'твой путь']]) if (s > 0.05) {
    strokes([[[a, LOW + 0.1], [b, LOW + 0.1]], ...[a, b].map((x) => [[x, LOW + 0.18], [x, LOW + 0.02]])])
    text((a + b) / 2, LOW - 0.2 * row, `${name} ${metres(s)}`, { size: 0.26 })
  }
}
// How the machine has ended: the place of the wagon that was late, when the other one came. It is seen without the lens too.
function outcome({ sim, row, text, strokes }) {
  const { state, outcome: end } = sim.tasks.push, { q, state: now } = sim.wagons, low = LOW - 0.12 * row
  if (!end || now === 'open') return
  const middle = WAGONS.x + WAGONS.gate / 2
  if (state === 'won') return text(middle, low, 'обе вагонетки приехали разом', { size: 0.3, color: CHALK })
  const mark = (x, value, side) => {
    strokes([[[x, UPPER - 0.1], [x, UPPER + 1.9]]], PUSH, 0.03)
    text(x + side * 0.12, UPPER + 2.08, value, { size: 0.28, color: PUSH, align: side > 0 ? 'left' : 'right' })
  }
  if (end.at < q.bell) {
    mark(WAGONS.x + q.bell - end.at, metres(end.at, 2), 1)
    return text(middle, low, `когда ты у ворот, вторая проехала ${metres(end.at, 2)} из ${metres(q.bell)}`, { size: 0.3, color: PUSH })
  }
  // Both ways are as the masses, so the way of the hero at the stroke follows from the outcome.
  const mine = (q.gate * q.bell) / end.at, x = WAGONS.x + WAGONS.end - q.gate + mine
  mark(x, metres(mine, 2), -1)
  text(middle, low, `колокол уже ударил, а ты на ${metres(mine, 2)} из ${metres(q.gate)}`, { size: 0.3, color: PUSH })
}

export const look = {
  back: drawPush,
  casters: ({ sim, poses }) => [sim.ownBody, sim.otherBody].map((body) => bar(poses.get(body), WAGONS.half, WAGONS.top)),
  lens,
  outcome,
  grips: { iron: ironGrip, spring: springGrip, pulled: cordGrip },
  answers: {
    heave: ({ wagons }, p, fx) => { for (const x of [ownX(wagons), otherX(wagons)]) fx.puff(x, UPPER, 3, 0.4, 0.5) },
    bumps: ({ wagons }, p, fx) => fx.glints(ownX(wagons) + WAGONS.half, UPPER + 0.4, 6, -1.4, 0.8),
    tolls: ({ wagons }, p, fx) => fx.crumbs(otherX(wagons) - WAGONS.half, UPPER + 0.42, 7, 0.05),
    pegs: (sim, p, fx) => fx.crumbs(SPRING.x + SPRING.seat + SPRING.way + SPRING.half, SPRING.top + UPPER + 0.2, 4, 0.05),
  },
  loud: ['tolls'],
}
