import { number } from '../../lessons.js'
import { PLANK, SLOPE } from '../../slope.js'
import { SOFT } from '../../tasks/slope.js'
import { CHALK } from '../chalk.js'
import { clamp } from '../ease.js'
import { PUSH, SPEED, WEIGHT } from '../lensparts.js'
import { bar } from '../light.js'
import { cordGrip, drawFootPlate, drawSlope } from '../slope.js'
import { footGrip } from '../slopeboom.js'
import { plankGrip } from '../slopeplank.js'

const { topX, floor, liftX, half } = SLOPE
// What holds the little cart: only what the experiment itself shows.
function trial({ p, row, text, seen }, { plank: { h, goal } }) {
  if (h !== goal || !seen(PLANK.x)) return
  const near = clamp(3.2 - Math.abs(p.x - PLANK.x) * 0.8)
  const x = PLANK.x + 0.36, y = floor + 2.3
  text(x, y, `тележку держит гиря ${number(h * 2)} кг`, { color: WEIGHT, size: 0.24, share: near })
  text(x, y + 0.36 * row, `конец доски на высоте ${number(h)} м`, { size: 0.24, share: near })
}
// Before the cord only what is painted and what is set: the length of the slope and the pull along it are for the player to find.
function lens(o) {
  const { sim, text, span, arrow } = o, { lift, tasks: { slope: task } } = sim, { state, s, v } = lift
  if (!sim.hold) trial(o, lift)
  if (!task.outcome) span(topX - lift.foot, topX, floor - 0.3, `башмак на ${number(task.set)} м`)
  if (state !== 'run') return
  const x = liftX + half + 0.35, y = floor + s + 0.95
  text(x, y, `${number(v, 2)} м/с`, { size: 0.3, color: SPEED, align: 'left' })
  arrow(x + 0.4, y + 0.3, 0, 0.3 + v * 0.25, SPEED)
}
// How the machine has ended, in words. It is seen without the lens too: whoever has missed has to see by how much.
function outcome({ sim, view, row, thumbs, text }) {
  const { lift, tasks: { slope: { outcome: end, state } } } = sim, won = state === 'won'
  if (!end || (won && lift.state !== 'stopped')) return
  const words = end.hit === null ? ['кабина не тронулась', 'склон слишком пологий'] : [`${won ? 'пришла со скоростью' : 'удар'} ${number(end.hit, 2)} м/с`, `упор держит до ${number(SOFT)} м/с`]
  // They stand in the dark soil under the cabin, where nothing else is, and end before the buttons for the thumbs.
  const low = floor - 0.42 - 0.36 * row, edge = view.right - thumbs(low) - 0.2, aside = edge < liftX + 2
  words.forEach((value, i) => text(aside ? edge : liftX + 0.3, floor - 0.42 - 0.36 * row * i, value, { size: i ? 0.24 : 0.3, color: won ? CHALK : PUSH, align: aside ? 'right' : 'center' }))
}

export const look = {
  back: drawSlope,
  plates: drawFootPlate,
  casters: ({ sim, poses }) => [bar(poses.get(sim.liftBody), half, SLOPE.h)],
  lens,
  outcome,
  grips: { plank: plankGrip, foot: footGrip, notch: footGrip, cord: cordGrip, lift: cordGrip, pulled: cordGrip },
  loud: ['crash', 'stuck'],
}
