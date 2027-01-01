import { BALLS, hasMet, partsWith } from '../../balls.js'
import { DRUM } from '../../drum.js'
import { number } from '../../lessons.js'
import { BOUGH, CHILD } from '../../tasks/drum.js'
import { DRUM_FLOOR, UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { cordGrip } from '../drumcord.js'
import { ballsGrip } from '../drumballs.js'
import { drawDrum, drawDrumFront } from '../drum.js'
import { clamp } from '../ease.js'
import { FLIGHT_SCALE, PUSH, SPEED } from '../lensparts.js'

const { x: X, low: LOW, shaft: SHAFT, bough: TOP } = DRUM, LEFT = X - SHAFT, RIGHT = X + SHAFT
const metres = (value, digits = 0) => `${number(value, digits)} м`, fast = (v) => `${number(Math.abs(v), 2)} м/с`

// The speeds of the balls before and after they meet, and what both blows had in common.
function meeting({ row, text, arrow }, { heavy, state, seen, time }) {
  const met = hasMet({ state, time }) && seen.includes(heavy) && state !== 'sets', y = UPPER + 1.32
  const speeds = met ? partsWith(heavy) : [BALLS.speed, -BALLS.speed]
  if (state !== 'sets') speeds.forEach((v, i) => {
    const side = i ? 1 : -1, x = BALLS.x + side * 0.62
    if (Math.abs(v) < 0.01) return text(x, y, 'стоит', { size: 0.26 })
    text(x, y, fast(v), { size: 0.26, color: SPEED })
    arrow(x - Math.sign(v) * 0.24, y - 0.24, v * 0.36 + Math.sign(v) * 0.12, 0, SPEED)
  })
  const list = [...seen].sort((a, b) => a - b)
  const clear = UPPER + 2.95 + (list.length - 1) * 0.4 * row
  list.forEach((one, i) => text(BALLS.x, clear - i * 0.4 * row, `${BALLS.left[one]} и ${BALLS.right} кг: сошлись 1 + 1 = 2, разошлись ${one ? '2 + 0' : '1 + 1'} = 2`, { size: 0.26, color: SPEED, clear }))
}
// Before the cord only what is painted or set: no result of a law.
function lens(o) {
  const { sim, p, text, arrow, row, wide, view, thumbs } = o, { drum, tasks, balls } = sim, { q, state, plan, vy, v } = drum
  if (p.x < X + DRUM.rack - 2.4) return meeting(o, balls)
  if (state === 'ready') {
    text(RIGHT + 0.55, UPPER + 0.62 - 0.36 * row, `ты ${CHILD} кг`, { size: 0.26, align: 'left' })
    text(RIGHT + 0.55, UPPER + 0.62 - 0.72 * row, `барабан ${q.own} кг`, { size: 0.26, align: 'left' })
    return
  }
  if (!plan || state === 'pull' || state === 'step' || state === 'stamp') return
  const flies = state === 'fly' && !drum.free, falls = state === 'fall'
  if ((flies || falls) && Math.abs(vy) > 0.4 && !tasks.drum.outcome) {
    // On the rock of the cliff, between the words about the bough and the rows of the blow.
    const y = flies ? Math.max(UPPER + 0.62 + 0.5 * row, Math.min(p.y, LOW + TOP - 0.2 - 0.5 * row)) : p.y
    arrow(p.x + 0.42, p.y, 0, vy * FLIGHT_SCALE, SPEED)
    text(RIGHT + 0.55, y, fast(vy), { size: 0.28, align: 'left', color: SPEED })
  }
  // Once the flight has been judged, only its end counts.
  if (falls || tasks.drum.state === 'set' || tasks.drum.outcome) return
  // What the blow does: both speeds before it, and then both after it.
  const still = Math.abs(plan.after) < 0.05, rows = [
    `до удара: барабан ↑ ${fast(plan.v)}, ты ↓ ${fast(plan.v)}`, `после: ты ↑ ${fast(plan.up)}, барабан ${still ? 'стоит' : `${plan.after > 0 ? '↑' : '↓'} ${fast(plan.after)}`}`]
  // In the rock beside the shaft, on a narrow view under it, on a low one in the cliff.
  const beside = LEFT - 0.5 - wide(rows[0], 0.26) > view.left + thumbs(LOW - 0.8), under = view.bottom + 0.3 < DRUM_FLOOR - 0.32 - 0.6 * row
  const [x, top, align] = beside ? [LEFT - 0.5, LOW - 0.36, 'right'] : under ? [X, DRUM_FLOOR - 0.32, 'center'] : [RIGHT + 0.55, UPPER + 0.62, 'left']
  if (align === 'left') {
    rows[0] = `до: барабан ↑ ${number(plan.v, 2)}, ты ↓ ${fast(plan.v)}`
    rows[1] = rows[1].replace(' м/с, барабан', still ? ' м/с, барабан' : ', барабан')
  }
  text(x, top, rows[state === 'blow' ? 0 : 1], { size: 0.26, align, color: SPEED })
  if (flies && v > 0.4) arrow(X - 0.55, LOW + drum.y + 0.1, 0, v * FLIGHT_SCALE, SPEED)
}
// Two rulers on the rock begin at one line, where the hide is when the drum lies on its springs. How high the feet came stays there.
function outcome({ sim, text, strokes, wide, row, view, thumbs }) {
  const { drum: { q }, tasks: { drum: { outcome: found, state } } } = sim, fall = LEFT - 0.24, up = RIGHT + 0.26
  if (view.left > X + 6 || view.right < RIGHT + 0.4) return
  const tick = (x, y, half = 0.08) => [[x - half, y], [x + half, y]]
  strokes([[[fall, LOW], [fall, LOW + q.h]], tick(fall, LOW + q.h), [[fall - 0.1, LOW], [LEFT + 0.16, LOW]]], CHALK)
  strokes([[[up, LOW], [up, LOW + TOP]], ...[1, 2, 3].map((m) => tick(up, LOW + m, 0.05)), tick(up, LOW + TOP, 0.13), [[RIGHT - 0.16, LOW], [up + 0.1, LOW]]], CHALK)
  text(fall - 0.14, LOW + 0.55, `падать ${metres(q.h, 2)}`, { size: 0.28, align: 'right' })
  text(up + 0.22, LOW + TOP - 0.2, `ноги вверх на ${metres(BOUGH)}`, { size: 0.28, align: 'left' })
  if (!found || state === 'runs') return
  const { rise } = found, color = state === 'won' ? CHALK : PUSH, high = rise > BOUGH, y = LOW + Math.min(rise, TOP)
  // Short lines, for the rock on this side is narrow.
  const over = high && state !== 'won', rows = [`${over ? 'хватит на' : 'взлёт'} ${metres(rise, 2)}`, state === 'won' ? 'ветка в руках' : over ? 'слишком быстро' : `нужно ${metres(BOUGH)}`]
  strokes([[[up - 0.2, y], [up + 0.2, y]]], color, 0.05)
  // Under the word at the top of the ruler, and over the buttons.
  const first = clamp(y + 0.02, LOW + 1.1 + 0.4 * row, LOW + TOP - 0.2 - 0.44 * row), look = { size: 0.3, color, align: 'left' }
  const room = Math.max(...rows.map((words) => wide(words, 0.3))), x = Math.min(up + 0.32, view.right - room - 0.1 - thumbs(first - 0.4 * row))
  rows.forEach((words, i) => text(x, first - 0.4 * row * i, words, look))
}

export const look = {
  back: drawDrum,
  front: drawDrumFront,
  lens,
  outcome,
  grips: { balls: ballsGrip, pulled: cordGrip },
  answers: { clicks: ({ balls }, _, fx) => fx.glints(BALLS.x + balls.a, UPPER + BALLS.low, 5, 0.6, 0.5) },
}
