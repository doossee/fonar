import { number } from '../../lessons.js'
import { MEET, boxAt } from '../../meet.js'
import { MARK } from '../../tasks/meet.js'
import { CHALK } from '../chalk.js'
import { FRICTION, PUSH } from '../lensparts.js'
import { bar } from '../light.js'
import { cordGrip, drawMeet } from '../meet.js'
import { CLOCK, handAt } from '../meethatch.js'
import { basketGrip } from '../meetrail.js'
import { arc } from '../shapes.js'

// The rows of chalk in the ground: a line, and the words under it.
const LINE = -0.24
const ticks = (...places) => places.map(([x, y]) => [[x, y - 0.08], [x, y + 0.08]])
// Whether words whose middle is at `x` can stand under their line: the buttons for the thumbs may cover them there.
function isFree({ row, thumbs, view }, x) {
  const room = thumbs(LINE - 0.46 * row) + 0.35
  return room === 0.35 || (x > view.left + room && x < view.right - room)
}
// Words under a line, or beside it. `side` is where there is room, 1 for the right.
function under(o, [x0, x1], value, side, { size, color }) {
  const { row, text } = o, x = (x0 + x1) / 2
  if (isFree(o, x)) return text(x, LINE - 0.3 * row, value, { size, color })
  text(side > 0 ? x1 + 0.2 : x0 - 0.2, LINE, value, { size, color, align: side > 0 ? 'left' : 'right' })
}
function lens(o) {
  const { sim, row, text, strokes, dots, wide } = o, { meet, tasks } = sim, { q, chips, marked, known } = meet, { set, state } = tasks.meet
  const start = MEET.x + MEET.chip, seam = MEET.x - q.L, mark = start + MARK * q.v
  // The way of a chip is measured by one mark only; the speed is for the player to find.
  if (marked || known) {
    strokes([...ticks([start, LINE], [mark, LINE]), [[start, LINE], [mark, LINE]]])
    under(o, [start, mark], `${MARK} с · ${number(MARK * q.v)} м`, 1, { size: 0.26 })
    const chip = chips.find(({ time }) => time < MARK)
    if (chip) dots([[MEET.x + chip.x, LINE]], 0.07, PUSH)
  } else {
    strokes(ticks([start, LINE]))
    under(o, [start, start], chips.length ? '0 с' : 'щепки', 1, { size: 0.24 })
  }
  if (state === 'missed' || state === 'won') return
  const words = `ящик в ${number(set)} м от второй ленты`, middle = seam - set / 2, told = wide('2 с · 3,6 м', 0.26), half = (start + mark) / 2
  // The way of the box has the same row as that of a chip, unless they meet.
  const end = isFree(o, half) ? Math.max(mark, half + told / 2) + 0.3 : mark + 0.4 + told
  const line = LINE - (Math.min(seam - set, middle - wide(words, 0.24) / 2) < end ? 0.74 * row : 0)
  strokes([...ticks([seam, line], [seam - set, line]), [[seam - set, line], [seam, line]]], FRICTION)
  text(middle, line - 0.3 * row, words, { size: 0.24, color: FRICTION })
}
// How the machine has ended, in words and on the dial. It is seen without the lens too: whoever has missed has to see by how much.
function outcome(o) {
  const { sim, strokes } = o, { outcome, state, q } = sim.tasks.meet
  if (!outcome) return
  if (state === 'won') return under(o, [MEET.x, MEET.x], 'ящик в люке', -1, { size: 0.26, color: CHALK })
  if (sim.meet.box.state === 'rides') return under(o, [MEET.x, MEET.x], 'люк закрылся, ящик ещё едет', -1, { size: 0.28, color: PUSH })
  const { late } = outcome, short = late > 0 ? MEET.x - Math.min(q.L, late * q.u) : MEET.x, around = Math.max(-11, Math.min(11, late))
  // Late: from where the box was when the hatch opened.
  strokes(late > 0 ? [...ticks([MEET.x, LINE], [short, LINE]), [[short, LINE], [MEET.x, LINE]]] : ticks([MEET.x, LINE]), PUSH)
  const bow = arc(MEET.x + CLOCK.x, CLOCK.y, CLOCK.r + 0.11, handAt(q.T), handAt(q.T + around), Math.max(2, Math.ceil(Math.abs(around) * 3)))
  strokes([...bow.slice(1).map((to, i) => [bow[i], to]), tickOn(q.T + around)], PUSH)
  under(o, [short, MEET.x], `ящик приехал на ${number(Math.abs(late), 2)} с ${late > 0 ? 'позже' : 'раньше'}`, -1, { size: 0.28, color: PUSH })
}
const tickOn = (seconds) => [0.03, 0.19].map((out) => [MEET.x + CLOCK.x + Math.cos(handAt(seconds)) * (CLOCK.r + out), CLOCK.y + Math.sin(handAt(seconds)) * (CLOCK.r + out)])
const boxGrip = ({ meet, hold, player }) => ({ x: boxAt(meet) + MEET.half * Math.sign(player.translation().x - boxAt(meet)), y: MEET.top + MEET.half * (hold ? 1 : 1.1) })

export const look = {
  back: drawMeet,
  casters: ({ sim: { meet } }) => [bar({ x: boxAt(meet), y: MEET.top + MEET.half + meet.box.y, angle: 0 }, MEET.half, MEET.half * 2)],
  lens,
  outcome,
  grips: { chip: basketGrip, box: boxGrip, notch: boxGrip, pulled: cordGrip },
  answers: {
    pan: (sim, at, fx) => fx.crumbs(MEET.x, MEET.top - MEET.deep, 7, 0.2),
    straw: (sim, at, fx) => fx.crumbs(MEET.x + 0.95, MEET.top + 0.2, 12, 0.12),
  },
}
