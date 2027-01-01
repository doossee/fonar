import { COUPLE, LONG, SIDING, markOf, pairSpeed, riseAt, siblingX } from '../../couple.js'
import { number } from '../../lessons.js'
import { MARK } from '../../tasks/couple.js'
import { CHALK } from '../chalk.js'
import { coupleGrips, drawCouple } from '../couple.js'
import { clamp } from '../ease.js'
import { FRICTION, PUSH, SPEED } from '../lensparts.js'
import { bar } from '../light.js'

const { x: X, y: Y, half: HALF } = COUPLE, LOW = Y - 0.46
// From so many pixels in a metre the letters painted on the wagons can be read well.
const PAINTED = 60
const metres = (value, digits = 1) => `${number(value, digits)} м`, fast = (v) => `${number(v, 2)} м/с`

// What the experiment shows: the speeds while the wagons roll, and what has been seen stays on the board of chalk over them.
function siding({ row, text, arrow }, { side }) {
  const { state, a, b, v, u, together, heavy, seen } = side, at = (x) => SIDING.x + x
  const list = seen.filter((one) => !(state === 'rolls' && !together && one === heavy)).toSorted()
  list.forEach((one, i) => text(at(siblingX / 2 + 0.2), Y + 3.35 + (list.length - 1 - i) * 0.4 * row, `${SIDING.m} и ${SIDING.other[one]} кг: было ${fast(SIDING.v)}, вместе ${fast(pairSpeed(one))}`, { size: 0.26, color: SPEED }))
  if (state !== 'rolls') return
  const over = Y + 2.75
  if (!together) {
    text(at(a), over, fast(v), { size: 0.26, color: SPEED })
    if (v > 0.5) arrow(at(a) - 0.3, over - 0.32, v * 0.2, 0, SPEED)
    text(at(siblingX), over, 'стоит', { size: 0.26 })
  } else if (u > 0.05) {
    const middle = at((a + siblingX + b) / 2)
    text(middle, over, `вместе ${fast(pairSpeed(heavy))}`, { size: 0.26, color: SPEED })
    arrow(middle - 0.2, over - 0.32, u * 0.2 + 0.1, 0, SPEED)
  }
}
// Before the cord only what is painted, measured or set: no result of a law.
function lens(o) {
  const { sim, p, row, view, text, strokes, arrow } = o, { couple, tasks } = sim, { q, state, known, v, clock, plan, time } = couple
  if (p.x < X - 19.6) return siding(o, couple)
  if (state !== 'runs' && state !== 'stopped') {
    o.span(X, X + q.d, Y - 0.34, `путь до моста ${metres(q.d)}`)
    if (view.scale < PAINTED) {
      text(X + couple.c + HALF + 0.15, Y + riseAt(q, couple.c) + 0.75, `с тобой ${q.m1} кг`, { size: 0.26, align: 'left' })
      text(X - HALF, Y + 1.1, `${q.m2} кг`, { size: 0.26 })
    }
    if (known) strokes([[[X + COUPLE.zero, Y - 0.34], [X + markOf(q), Y - 0.34]], [[X + COUPLE.zero, Y - 0.24], [X + COUPLE.zero, Y - 0.44]]], PUSH)
  }
  if (tasks.couple.state !== 'runs') return
  const x = X + couple.c, braking = time > plan.grip && time < plan.loose && v
  text(clock === null ? x : X + couple.f - LONG, Y + 3.5, clock === null ? fast(v) : `${number(clock)} с: ${fast(Math.max(0, v))}`, { size: 0.32, color: SPEED })
  if (braking) {
    arrow(x - HALF - 0.05, Y + 0.3, -(0.4 + q.F * 0.0022), 0, FRICTION)
    text(x - HALF - 0.2, Y + 0.72, `${q.F} Н`, { size: 0.26, color: FRICTION, align: 'right' })
  }
}
// The mark of the test ride and how the machine has ended. They are seen without the lens too: whoever has missed has to see by how much.
function outcome({ sim, row, text, strokes, wide, view, thumbs }) {
  const { couple, tasks: { couple: { state, outcome: found } } } = sim, { q, known } = couple
  // The words end before the edge of the cliff: on the fog behind it they cannot be read.
  const inside = (x, words, size, y) => { const half = wide(words, size) / 2 + 0.15 + thumbs(y - size / 2); return Math.min(COUPLE.x + COUPLE.ravine[0] - 0.35 - wide(words, size) / 2, clamp(x, view.left + half, Math.max(view.left + half, view.right - half))) }
  if (known && state === 'set') text(X + markOf(q), LOW - 0.12 * row, `${MARK} с · ${metres(MARK * q.v)}`, { size: 0.3, color: PUSH })
  if (!found || state === 'runs') return
  const y = LOW - 0.16 * row, look = { size: 0.34, color: state === 'won' ? CHALK : PUSH }
  if (state === 'won') {
    const words = `пара на ${metres(found.at, 2)}, мост на ${metres(q.d)}: успела`
    return text(inside(X + q.d, words, 0.34, y), y, words, look)
  }
  const early = found.at > q.d, where = couple.clock === null ? couple.c + HALF : early ? q.d - COUPLE.stop : found.at
  const words = couple.clock === null ? (found.slowed ? 'еле ползёт, до сцепки не дошла' : 'остановилась до сцепки') : early ? 'пара ждала у моста' : `пара на ${metres(found.at, 2)}, мост на ${metres(q.d)}`
  strokes([[[X + where, Y + 0.1], [X + where, Y - 0.34]]], PUSH, 0.045)
  text(inside(X + where, words, 0.34, y), y, words, look)
}

export const look = {
  back: drawCouple,
  casters: ({ sim, poses }) => [sim.coupleOwn, sim.coupleOther].map((body) => bar(poses.get(body), HALF, COUPLE.h)),
  lens,
  outcome,
  grips: coupleGrips,
  answers: {
    grips: ({ couple }, _, fx) => fx.glints(X + couple.c + COUPLE.axle, Y + 0.16, 7, -2, 0.6),
    couples: ({ couple }, _, fx) => { fx.glints(X + couple.f - LONG, Y + 0.42, 10, 1.4, 1); fx.crumbs(X + couple.f - LONG, Y + 0.3, 6, 0.1) },
    level: ({ couple }, _, fx) => couple.latched && fx.glints(X + couple.q.d, Y, 8, 0.6, 0.8),
    bumps: ({ couple }, _, fx) => fx.crumbs(X + couple.q.d - COUPLE.stop, Y + 0.4, 9, 0.12),
    clacks: ({ couple }, _, fx) => fx.glints(SIDING.x + couple.side.a + SIDING.half, Y + 0.34, 6, 1, 0.6),
  },
  loud: ['couples', 'level'],
}
