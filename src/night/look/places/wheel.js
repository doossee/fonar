import { number } from '../../lessons.js'
import { tangentAt } from '../../pages/wheel.js'
import { CIRCLE, RIDER, endOf, turnsOf } from '../../tasks/wheel.js'
import { WHEEL, hookAngle, pressOf, riderOf } from '../../wheel.js'
import { TRIAL } from '../../wheeltrial.js'
import { UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { FLIGHT_SCALE, PUSH, SPEED } from '../lensparts.js'
import { cordGrip, drawWheel, drawWheelFront, forceGrip, hourGrip } from '../wheel.js'
import { MAST } from '../wheelmast.js'
import { HORIZON } from '../hollow.js'
import { DIAL } from '../wheelstand.js'
import { speedPlateFrom, trialGrip } from '../wheeltrial.js'

const { x: X, y: Y } = WHEEL, ZERO = Y + WHEEL.grip
const newtons = (v) => `${number(Math.round(v / 10) * 10, 0)} Н`
function trialLens({ sim: { trial }, row, text, strokes, arrow, seen, view, wide }) {
  const { x, y: h, r } = TRIAL, y = UPPER + h
  // Nothing is written on a little wheel that the edge of the picture cuts.
  if (!seen(x) || x - r < view.left) return
  strokes([[[x, y], [x + Math.sin(trial.angle) * r, y - Math.cos(trial.angle) * r]]], CHALK, 0.014)
  // Under the rim, clear of the plates on the post and of the child at the handle.
  const radius = `${number(r)} м`
  text(x + Math.min(0.05, speedPlateFrom(view.scale) - 0.06 - wide(radius, 0.22) / 2), y - r - 0.26, radius, { size: 0.22 })
  text(x, UPPER - 0.3, `камень ${number(TRIAL.mass)} кг`, { size: 0.22 })
  for (const { x: dx, y: dy, way } of trial.marks) arrow(x + dx, y + dy, way[0] * 0.55, way[1] * 0.55, SPEED)
  if (trial.marks.length) text(x, UPPER - 0.3 - 0.36 * row, 'капли летят по касательной', { size: 0.22, color: SPEED })
}
// Every third hour is painted on the dial itself; of the others only the one that has been chosen is written beside its knob.
function hourLens({ sim: { tasks: { wheel: { second: hour } } }, text }) {
  const a = hookAngle(hour), far = DIAL + 0.26
  if (hour % 3) text(X + Math.sin(a) * far, Y - Math.cos(a) * far, `${hour}`, { size: 0.3, color: PUSH, still: true })
}
function lens(o) {
  const { sim, p, row, text, strokes, arrow, seen } = o, { wheel, tasks: { wheel: task } } = sim, { q, state } = wheel
  trialLens(o)
  if (!seen(X - 1)) return
  hourLens(o)
  const low = UPPER - 0.2 - 0.32 * row, rides = state === 'runs' && wheel.speed !== 0, { p: seat, v } = riderOf(wheel)
  if (state === 'ready' || state === 'pulls' || state === 'boards' || state === 'runs') {
    strokes([[[X, Y], [seat.x, seat.y]]], CHALK, 0.018)
    // The number stands beside the bucket, clear of the dial, and is gone when everything turns.
    if (!rides) text(X - 0.14, seat.y + 0.46, `${number(CIRCLE)} м`, { size: 0.26, align: 'right' })
  }
  if (!task.outcome && !rides) text(X, low, `ты ${RIDER} кг, ковш ${q.bucket} кг`, { size: 0.26 })
  if (rides) {
    text(X, low, `ковш ${number(Math.abs(wheel.speed) * CIRCLE)} м/с, на защёлку ${newtons(Math.max(0, pressOf(wheel)))}`, { size: 0.26, color: SPEED })
    arrow(seat.x, seat.y, v.x * FLIGHT_SCALE, v.y * FLIGHT_SCALE, SPEED)
    const k = (wheel.speed ** 2 * 0.035) / CIRCLE
    if (k > 0.05) arrow(seat.x, seat.y, (X - seat.x) * k, (Y - seat.y) * k, PUSH)
  }
  if (!wheel.flight || state === 'hangs') return
  // The straight way that begins where the bucket has opened.
  const { from, v0 } = wheel.flight, speed = Math.hypot(v0.x, v0.y) || 1
  if (!wheel.flight.up) strokes([[[from.x, from.y], [from.x + (v0.x / speed) * 2.3, from.y + (v0.y / speed) * 2.3]]], SPEED, 0.016)
  if (state === 'flies' && !wheel.flight.caught) arrow(p.x, p.y, wheel.flight.v.x * FLIGHT_SCALE, wheel.flight.v.y * FLIGHT_SCALE, SPEED)
}

// How the ride has ended, in words. It is seen without the lens too: whoever has missed has to see by how much.
function outcome(o) {
  const { sim, row, text, strokes, view } = o, { q, outcome: result, state } = sim.tasks.wheel
  if (!result) return
  const end = endOf(q, result), low = UPPER - 0.2 - 0.32 * row, tell = (words) => text(X, low, words, { size: 0.28, color: PUSH })
  const near = Math.abs(result.top - q.H) < 0.1, high = `${number(result.top, near ? 2 : 1)} м`
  if (state === 'won') return text(X, low, `руки на перекладине: ${number(q.H)} м`, { size: 0.26 })
  if (end === 'early') return tell(`стоя ковш давит ${newtons((q.bucket + RIDER) * 9.8)}, а поставлено ${newtons(sim.tasks.wheel.set)}`)
  if (end === 'aside') return tell(`крюк у цифры ${result.hour}: полёт ушёл ${tangentAt(q, result.hour)}`)
  // The highest place of the hands, or the arrow up to it where the picture ends before.
  const top = ZERO + result.top, edge = view.y + ((view.y - view.bottom) * HORIZON) / (1 - HORIZON) - 0.35, y = Math.min(top, edge), right = turnsOf(q) > 0, x = X + turnsOf(q) * CIRCLE
  strokes([[[x - 0.55, y], [right ? X + MAST.x + 0.1 : x + 0.55, y]]], PUSH, 0.024)
  if (top > edge) o.arrow(x - 0.75, y - 0.3, 0, 0.45, PUSH)
  text(x - 0.65, y - (top > edge ? 0.3 : 0), high, { size: 0.32, color: PUSH, align: 'right' })
  tell(end === 'low' ? `руки поднялись на ${high}, перекладина на ${number(q.H)} м` : `скорости хватает на ${high}, а нужно ${number(q.H)} м`)
}

export const look = {
  back: drawWheel,
  front: drawWheelFront,
  lens,
  outcome,
  grips: { trial: trialGrip, force: forceGrip, hour: hourGrip, notch: (sim) => (sim.hold?.part === 'second' ? hourGrip(sim) : forceGrip(sim)), pulled: cordGrip },
}
