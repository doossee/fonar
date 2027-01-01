import { number } from '../../lessons.js'
import { SCALES } from '../../scales.js'
import { written } from '../../sum.js'
import { BUFFER, CHILD } from '../../tasks/winch.js'
import { G } from '../../units.js'
import { UPPER } from '../../way.js'
import { WINCH } from '../../winch.js'
import { CHALK } from '../chalk.js'
import { PUSH, WEIGHT } from '../lensparts.js'
import { bar } from '../light.js'
import { cordGrip, crankGrip, drawWinchPlace, scalesGrip } from '../winch.js'
import { CLOCK } from '../winchclock.js'

const newtons = (value) => written({ value, unit: { kg: 1, m: 1, s: -2 } })
// The lift gains and loses 1 m/s in a second, see scales.js.
const NOW = { speeds: 'разгон 1 м/с²', even: 'едет ровно', brakes: 'тормоз 1 м/с²' }, WORDS = ['разгон', 'ровно', 'тормоз']
const besideScales = (p) => p.x < SCALES.x + 2.1

function scalesLens({ sim, row, text }) {
  const { scales } = sim, { seen, reads, part, s } = scales, y = UPPER - 0.3
  if (reads) text(SCALES.x + 1.25, UPPER + s + 2.62 + 0.12 * row, `весы ${newtons(reads)}${part ? `, ${NOW[part]}` : ''}`, { size: 0.28, color: WEIGHT, align: 'right' })
  // What the scales have shown stays written under the lift.
  Object.entries({ up: 'вверх', down: 'вниз' }).forEach(([way, name], i) => {
    if (seen[way].length) text(SCALES.x, y - i * 0.33 * row, `${name}: ${seen[way].map((value, k) => `${WORDS[k]} ${newtons(value)}`).join(', ')}`, { size: 0.22, color: PUSH })
  })
}
// While the winch pulls: the rope upwards, gravity downwards, both on the scale of the force.
const LONG = 1 / 640
function pullLens({ sim, row, text, arrow }) {
  const { winch, tasks } = sim, roof = UPPER + winch.s + WINCH.roof, x = WINCH.x - 0.22
  if (winch.state !== 'runs' || winch.buffered) return
  arrow(x, roof + 0.12, 0, tasks.winch.set * LONG, PUSH)
  arrow(WINCH.x + 0.22, UPPER + winch.s - 0.16, 0, -(winch.q.cabin + CHILD) * G * LONG, WEIGHT)
  text(WINCH.x + 0.36, UPPER + winch.s - 0.2 - 0.3 * row, 'сила тяжести', { size: 0.24, color: WEIGHT, align: 'left' })
  text(WINCH.x, roof + 0.32 + tasks.winch.set * LONG, `канат ${newtons(tasks.winch.set)}`, { size: 0.24, color: PUSH })
}
function lens(o) {
  const { sim, p, text, row } = o, { winch } = sim
  if (besideScales(p)) return scalesLens(o)
  pullLens(o)
  if (winch.state === 'waits') text(WINCH.x - 1.1, UPPER - 0.42, `от пола кабины до подхватов ${number(winch.q.h)} м`, { size: 0.24 })
  if (winch.state === 'runs') text(WINCH.x + CLOCK.x, UPPER + CLOCK.y - CLOCK.r - 0.9 - 0.2 * row, `${number(winch.time)} с`, { size: 0.3 })
}
// How the machine has ended, in words and with a line where the floor was at the stroke. It is seen without the lens too.
function outcome({ sim, row, text, strokes }) {
  const { state, outcome: end } = sim.tasks.winch, { q } = sim.winch
  if (!end || (state === 'won' && sim.winch.state === 'open')) return
  const won = state === 'won', color = won ? CHALK : PUSH, y = UPPER + end.at, low = UPPER - 0.48 - 0.14 * row, stood = !end.a
  if (!stood) {
    strokes([[[WINCH.x - 0.95, y], [WINCH.x + 1.5, y]]], color, 0.03)
    // Beside the line, over it when the catches are lower, so that both can be told apart.
    text(WINCH.x + 1.55, y + 0.02, `${number(end.at, 2)} м`, { size: 0.28, color, align: 'left' })
  }
  const words = won ? `подхваты поймали кабину на ${number(end.at, 2)} м` : stood ? 'кабина не тронулась'
    : end.at >= q.h + BUFFER - 1e-9 ? `кабина проскочила ${number(q.h)} м, остановил упор` : `кабина на ${number(end.at, 2)} м, подхваты на ${number(q.h)} м`
  text(WINCH.x - 0.9, low, words, { size: 0.3, color })
}

const straw = ({ winch }, p, fx) => {
  for (const side of [-0.5, 0.5]) fx.crumbs(WINCH.x + side, UPPER + winch.s + WINCH.roof + 0.1, 9, 0.22)
}
const sparks = ({ winch }, p, fx) => {
  for (const side of [-1, 1]) fx.glints(WINCH.x + side * WINCH.half, UPPER + winch.q.h, 5, -side * 0.8, 0.5)
}
export const look = {
  back: drawWinchPlace,
  casters: ({ sim, poses }) => [bar(poses.get(sim.cabinBody), WINCH.half, WINCH.h), bar(poses.get(sim.scalesBody), SCALES.half, SCALES.h)],
  lens,
  outcome,
  grips: { winch: crankGrip, notch: crankGrip, pulled: cordGrip, platform: scalesGrip },
  answers: { sack: straw, snaps: sparks, docks: ({ winch }, p, fx) => fx.puff(WINCH.x, UPPER + winch.s, 3, 0.4, 0.5) },
  loud: ['stroke', 'sack'],
}
