import { DROP } from '../../drop.js'
import { number } from '../../lessons.js'
import { MARK, STONE } from '../../tasks/drop.js'
import { UPPER } from '../../world.js'
import { cordGrip, drawDrop } from '../drop.js'
import { stoneGrip } from '../dropmast.js'
import { pegGrip } from '../droppeg.js'
import { clamp } from '../ease.js'
import { FRICTION, PUSH } from '../lensparts.js'

function lens(o) {
  const { sim, p, row, text, strokes, dots, span } = o, { drop, tasks } = sim, { q, stone, wagon, known } = drop, { x: mast } = DROP
  const rail = UPPER, start = mast + DROP.from, wayAt = rail - 0.24, setAt = wayAt - 0.72 * row
  // The way of the wagon in two seconds is measured by its marks; its speed is for the player to find. It begins where a small screen
  // has its arrows, so it has the upper row.
  if (known) {
    span(start, start + MARK * q.v, wayAt, `${MARK} с · ${number(MARK * q.v)} м`)
    const { x, v } = wagon
    if (v > 0 && x < DROP.from + MARK * q.v) dots([[mast + x, wayAt]], 0.07, PUSH)
  } else {
    strokes([[[start, wayAt - 0.1], [start, wayAt + 0.1]]])
    text(start, wayAt - 0.3 * row, '0 с', { size: 0.24 })
  }
  for (let m = 0; m <= 6; m++) text(mast - m, rail + 1.2, `${m}`, { size: 0.2, still: true, share: clamp(Math.abs(p.x - mast + m) * 4 - 1) })
  const { set, outcome } = tasks.drop
  if (!outcome) {
    strokes([[[mast, setAt + 0.08], [mast, setAt - 0.08]], [[mast - set, setAt + 0.08], [mast - set, setAt - 0.08]], ...(set ? [[[mast - set, setAt], [mast, setAt]]] : [])], FRICTION)
    text(mast - set / 2, setAt - 0.3 * row, `колышек за ${number(set, 2)} м до мачты`, { size: 0.24, color: FRICTION })
  }
  const high = rail + STONE.at(-1).way, side = mast + DROP.stone - 0.42
  if (o.seen(side - 0.4)) STONE.slice(0, stone.marks).forEach(({ time, way }) => {
    strokes([[[side - 0.12, high - way], [side + 0.12, high - way]]], PUSH)
    // The child stands before the lowest mark, so its words are in the ground.
    const ground = way === STONE.at(-1).way
    text(side + (ground ? 0.12 : -0.22), high - way - (ground ? 0.26 * row : 0), `${number(time)} с · ${number(way)} м`, { size: 0.24, color: PUSH, align: 'right' })
  })
}
// How the machine has ended, in words. It is seen without the lens too: whoever has missed has to see by how much.
function outcome({ sim, row, text, strokes }) {
  const { outcome, state } = sim.tasks.drop, { x } = DROP, line = UPPER - 0.24 - 0.72 * row, below = line - 0.3 * row
  if (!outcome) return
  if (state === 'won') return text(x, below, 'гиря в вагонетке', { size: 0.26 })
  const far = Math.abs(outcome.at), gap = `${number(far, far < 0.1 ? 2 : 1)} м`
  strokes([[[x, line], [x + outcome.at, line]], ...[x, x + outcome.at].map((at) => [[at, line - 0.08], [at, line + 0.08]])], PUSH)
  text(x, below, `гиря упала на ${gap} ${outcome.at > 0 ? 'позади' : 'впереди'} вагонетки`, { size: 0.28, color: PUSH })
}

export const look = {
  back: drawDrop,
  lens,
  outcome,
  grips: { stone: stoneGrip, peg: pegGrip, notch: pegGrip, pulled: cordGrip },
}
