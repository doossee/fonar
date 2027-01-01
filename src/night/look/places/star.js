import { number } from '../../lessons.js'
import { clockOf, counts } from '../../pebble.js'
import { STAR } from '../../star.js'
import { ROUNDS } from '../../tasks/star.js'
import { UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { FLIGHT_SCALE, FRICTION, PUSH, SPEED } from '../lensparts.js'
import { drawStar, drawStarFront } from '../star.js'
import { beadsGrip } from '../starbeads.js'
import { stepGrip } from '../starstep.js'

const { x: X, y: Y } = STAR
// Where the radius of the pebble ends on its circle, as an angle, and the places on the pole that have a number.
const RADIUS = -0.35, NUMBERS = [0.5, 1, 1.5, 2, 2.5]
// How the flight has ended, in words, and where they stand under the star.
const TOLD = 0.3, TELLS = -2.45
const endOf = ({ outcome: { why, at }, state, q }) =>
  state === 'won' ? ['ровно полкруга'] : why === 'burns' ? ['звезда притянула'] : why === 'wall' ? ['полёт ушёл к стене']
    : [`полёт прошёл в ${number(at, 2)} м от звезды,`, `а шест в ${number(q.R)} м`]
function lens(o) {
  const { sim, p, view, row, text, strokes, arrow, dots } = o, { star, pebble, tasks: { star: { set, outcome } } } = sim, { q } = pebble
  const { state, way } = star, flies = state === 'flight', under = UPPER - 0.34
  // A word is gone while the child flies past it.
  const word = (x, y, value, more) => {
    const { size, align } = more, left = align === 'left' ? x : align === 'right' ? x - o.wide(value, size) : x - o.wide(value, size) / 2
    if (state === 'free' || !o.covered(p, left, y, value, size)) text(x, y, value, more)
  }
  // Both distances are counted from the middle of the star: to the circle of the pebble and to the pole.
  const end = [X + Math.cos(RADIUS) * q.r, Y + Math.sin(RADIUS) * q.r], tip = X - STAR.far
  strokes([[[X - 0.55, Y], [tip + 0.02, Y]], [[tip + 0.02, Y - 0.08], [tip + 0.02, Y + 0.08]]], CHALK, 0.014)
  if (!outcome) {
    strokes([[[X, Y], end]], CHALK, 0.014)
    dots([end], 0.045, CHALK)
    word(end[0] + 0.12, end[1] - 0.12, `${number(q.r)} м`, { size: 0.28, align: 'left' })
  }
  word(X - (q.r + STAR.far) / 2 + 0.1, Y - 0.24 * row, `${number(q.R)} м`, { size: 0.28 })
  if (pebble.round === null && !pebble.shots.length) dots(Array.from({ length: 72 }, (_, i) => [X + Math.cos(i * Math.PI / 36) * q.r, Y + Math.sin(i * Math.PI / 36) * q.r, 0.6]), 0.02, CHALK)
  // The numbers of the pole stand on the side of the bank, clear of whoever sits there.
  if (!outcome && !flies && !sim.hold) for (const h of NUMBERS) word(X - STAR.far - 0.3, Y + h, number(h), { size: 0.2, align: 'right' })
  // The clock beside the beads. One round is for the player to find.
  const seconds = clockOf(pebble), beads = X + STAR.beads
  if (seconds !== null && o.seen(beads)) text(beads + 0.1, under, counts(pebble) ? `${number(seconds)} с` : `${ROUNDS} кругов · ${number(q.t)} с`, { size: 0.28, color: PUSH })
  else if (pebble.state === 'waits' && o.seen(beads)) text(beads + 0.1, under, 'ждём камешек', { size: 0.26 })
  if (!outcome && !flies && state !== 'slide' && !sim.hold) {
    const at = X - STAR.far + 0.42
    strokes([[[at, Y + 0.03], [at, Y + star.seat - 0.02]], ...[0.03, star.seat].map((h) => [[at - 0.07, Y + h], [at + 0.07, Y + h]])], FRICTION)
    text(at + 0.14, Y + Math.max(0.42, star.seat - 0.12), `${number(set, 2)} м`, { size: 0.28, color: FRICTION, align: 'left' })
  }
  if (flies || state === 'slide') {
    const v = Math.hypot(star.vx, star.vy), beside = Math.sign(star.x) || 1
    arrow(p.x, p.y, star.vx * FLIGHT_SCALE, star.vy * FLIGHT_SCALE, SPEED)
    text(p.x + beside * 0.45, Math.max(p.y - 0.75, view.bottom + 0.2), `${number(v)} м/с`, { color: SPEED, size: 0.28, align: beside < 0 ? 'right' : 'left' })
  }
  // A dot every tenth of a second: close together where the flight is slow.
  const told = outcome ? endOf(sim.tasks.star) : [], half = Math.max(0, ...told.map((value) => o.wide(value, TOLD) / 2 + 0.1)), low = TELLS - told.length * 0.42 * row + 0.15
  const onWords = ([dx, dy]) => Math.abs(dx) < half && dy < TELLS + 0.3 && dy > low
  dots(way.map(([dx, dy], i) => [X + dx, Y + dy, i % 2 ? 0.6 : 1]).filter(([dx, dy]) => !onWords([dx - X, dy - Y])), 0.055, PUSH)
}
// How far from the star the flight came by on the other side. Whoever has missed has to see by how much.
function outcome({ sim, row, text, strokes, dots }) {
  const { outcome, state } = sim.tasks.star
  if (!outcome || (state === 'won' && sim.star.state === 'free')) return
  const { at, why } = outcome, y = Y - 0.62
  endOf(sim.tasks.star).forEach((value, i) => text(X, Y + TELLS - i * 0.42 * row, value, { size: TOLD, color: PUSH }))
  if (why === 'burns' || why === 'wall') return
  strokes([[[X + 0.6, y], [X + at, y]], [[X + at, y - 0.12], [X + at, Y + 0.12]], [[X + 0.6, y - 0.09], [X + 0.6, y + 0.09]]], PUSH)
  dots([[X + at, Y]], 0.07, PUSH)
}

const crumbsAt = ({ x, y }, fx, many) => fx.crumbs(X + x, Y + y, many, 0.05)
export const look = {
  back: drawStar,
  front: drawStarFront,
  lens,
  outcome,
  // Beside the step, for over the head hangs the plate with the same height.
  heldAt: ({ star }) => ({ x: X - STAR.far + 1.75, y: Y + star.seat + 0.3 }),
  grips: { shoot: beadsGrip, seat: stepGrip, notch: stepGrip },
  answers: { chips: ({ pebble }, p, fx) => crumbsAt(pebble.shots.at(-1), fx, 8) },
}
