import { CLOCK, PEBBLE, TRIALS } from '../../clock.js'
import { number } from '../../lessons.js'
import { bellGrip } from '../clockdial.js'
import { hangs, pebbleGrip } from '../clockpebble.js'
import { cordGrip, drawClock, lengthGrip } from '../clock.js'
import { clamp } from '../ease.js'
import { PUSH, SPEED } from '../lensparts.js'
import { bar } from '../light.js'

const { deck, water, end, over, bank, nail, landing } = CLOCK
function trial({ p, row, text, seen }, { pebble }) {
  if (!seen(PEBBLE.x)) return
  const share = clamp(3 - Math.abs(p.x - PEBBLE.x) * 0.8), { l } = hangs(pebble), x = PEBBLE.x + 0.36, y = deck + 3.05
  if (pebble.state !== 'takes') text(x, y + 0.32 * row, `верёвка ${number(TRIALS[Math.max(0, pebble.trial)].l, 2)} м`, { size: 0.24, share })
  if (pebble.shown !== null && l) text(x, y, `одно качание ${number(pebble.shown)} с`, { size: 0.24, color: SPEED, share })
}
// Before the cord only what is given, measured or set. How long one swing of tonight's rope takes is for the player to find.
function lens(o) {
  const { sim, row, text } = o, { clock, tasks: { clock: task } } = sim, { state, q, time } = clock
  trial(o, clock)
  if (state === 'measures') text(CLOCK.bell, deck + 3.5, 'паром идёт', { size: 0.24, color: SPEED })
  if (task.state === 'set') return
  if (task.state === 'runs' && clock.hook === null) text(nail.x, deck + nail.y + 0.72, `${clock.swings} из ${q.n}`, { size: 0.3 })
  if (task.state === 'runs') text(CLOCK.bell, deck + 3.5, `${number(Math.floor(time * 10) / 10)} с`, { size: 0.26, color: SPEED })
  if (time >= q.t && state !== 'struck') text(landing + 0.35, deck + 3.5 - 0.36 * row, `паром пришёл через ${number(q.t, 2)} с`, { size: 0.24, color: SPEED, align: 'left' })
}
// How the machine has ended, in words. It is seen without the lens too: whoever has missed has to see by how much.
function outcome({ sim, row, text }) {
  const { clock: { hook, state, q }, tasks: { clock: { outcome: result, state: now } } } = sim
  if (hook === null || (!result && state !== 'runs')) return
  const won = now === 'won', x = landing + 0.35, y = deck + 3.5
  text(x, y, `крюк упал через ${number(hook, 2)} с`, { size: 0.28, color: won ? undefined : PUSH, align: 'left' })
  if (now === 'missed') text(x, y + 0.36 * row, hook < q.t ? 'слишком рано' : 'слишком поздно', { size: 0.28, color: PUSH, align: 'left' })
}

export const look = {
  back: drawClock,
  casters: () => [[water, end], [over, bank]].map(([a, b]) => bar({ x: (a + b) / 2, y: deck - 0.08, angle: 0 }, (b - a) / 2, 0.16)),
  lens,
  outcome,
  grips: { pebble: pebbleGrip, ferrybell: bellGrip, length: lengthGrip, notch: lengthGrip, cord: cordGrip, pulled: cordGrip },
  loud: ['claps', 'nudges'],
}
