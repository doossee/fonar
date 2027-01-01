import { HAUL, seatOf, showsPull, sideMass } from '../../haul.js'
import { ironAt, nearestIron } from '../../irons.js'
import { number } from '../../lessons.js'
import { LOADED } from '../../tasks/haul.js'
import { UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { clamp, near } from '../ease.js'
import { drawSiding, SCALE_AT, sidingGrip } from '../haulsiding.js'
import { EYE, drawBuffer, drawGateWire, drawHook, drawTrackAndBeam } from '../haultrack.js'
import { TASSEL, drawWagon, placeOnWagon } from '../haulwagon.js'
import { drawRope, drawWinch } from '../haulwinch.js'
import { drawIrons } from '../irons.js'
import { drawPiece, join, piece, timber } from '../joinery.js'
import { FRICTION, PUSH, SPEED } from '../lensparts.js'
import { bar } from '../light.js'
import { wind } from '../parts.js'
import { drawSign } from '../sign.js'
import { TUG, tasselGrip } from '../tassel.js'

const at = (x) => HAUL.x + x
const records = new WeakMap()
function recall(sim, time) {
  const pulled = sim.haul.state === 'ready' ? 0 : 1
  if (!records.has(sim)) records.set(sim, { time, cord: pulled })
  const m = records.get(sim)
  return Object.assign(m, { cord: near(m.cord, pulled, 14, clamp(time - m.time, 0, 0.1)), time })
}
const cordGrip = (sim) => ({ x: seatOf(sim.haul).x + HAUL.cord, y: UPPER + tasselGrip(TASSEL.bar, TASSEL.long, TUG * (records.get(sim)?.cord ?? 0)) })

// The board with the coefficient hangs beside the rails where the wagon has just started, so high that the wagon passes under it.
const SIGN = { x: 3.25, y: 3 }
const SIGNPOST = piece(join(timber([SIGN.x, -0.3], [SIGN.x, SIGN.y + 0.1], 0.08, { seed: 251, wear: 0.06, end: 0.07, knots: 2 })))
function back(pen, { sim, poses, time }) {
  const { haul, haulIrons, player } = sim, m = recall(sim, time)
  if (!pen.sees(at(-10.4), at(HAUL.gate + 1))) return
  // Between two steps the wagon is where its body is drawn.
  const shown = { ...haul, s: poses.get(sim.haulBody).x - HAUL.x }
  pen.frame(HAUL.x, UPPER, 0, () => {
    drawSiding(pen, haul)
    drawPiece(pen, SIGNPOST)
    drawSign(pen, SIGN.x, 0, ['коэффициент трения', number(haul.q.mu, 2)], { size: 0.3, seed: 29, middle: SIGN.y })
    drawGateWire(pen, shown)
    drawTrackAndBeam(pen)
    drawWinch(pen, shown)
    drawBuffer(pen, shown)
    drawRope(pen, shown)
    drawWagon(pen, shown, m.cord, wind(time, HAUL.x + shown.s) * 0.012 - clamp(haul.v * 0.006, 0, 0.05))
    drawHook(pen, shown)
  })
  drawIrons(pen, haulIrons, (kg) => placeOnWagon(kg, shown.s), { chosen: sim.beside === 'haul' ? nearestIron(haulIrons, player.translation().x) : -1 })
}

function experiment({ text, row, arrow, seen }, { q, side }) {
  const x = at(SCALE_AT.x), y = UPPER - 0.5
  if (!seen(x)) return
  const say = (i, words, color) => text(x + 0.1, y - i * 0.38 * row, words, { color, size: 0.26, align: 'right' }), even = side.v > 0
  const told = ({ kg, pull }) => `${kg} кг: сила трения ${number(pull, 1)} Н`
  if (side.state !== 'draws') return side.seen.toSorted((a, b) => a.kg - b.kg).forEach((one, i) => say(i, told(one), FRICTION))
  say(0, even ? told({ kg: sideMass(side), pull: showsPull(q, side) }) : `верёвка тянет ${number(side.pull, 1)} Н`, FRICTION)
  if (!even) return
  const wagon = at(HAUL.siding.x + side.s)
  say(1, 'скорость не меняется', SPEED)
  arrow(wagon + HAUL.siding.half + 0.08, UPPER + 0.72, 0.55, 0, PUSH)
  arrow(wagon - HAUL.siding.half - 0.02, UPPER + 0.2, -0.55, 0, FRICTION)
}
// Before the cord only what is painted: no result of a law.
function lens(o) {
  const { sim, p, row, text, strokes, view, wide, thumbs } = o, { haul } = sim, { q, state, s, v, time, struck } = haul
  experiment(o, haul)
  if (p.x < at(HAUL.siding.post + 0.5)) return
  const metres = [...Array.from({ length: Math.ceil(q.d) }, (_, m) => m), q.d], named = (m) => m === q.d || (m % 2 === 0 && q.d - m > 0.9)
  strokes(metres.map((m) => [[at(m), UPPER - 0.06], [at(m), UPPER - (named(m) ? 0.26 : 0.16)]]))
  for (const m of metres) if (named(m)) text(at(m), UPPER - 0.46, number(m), { size: 0.3, color: m === q.d ? PUSH : CHALK, still: true })
  if (state === 'ready') {
    const own = `вагонетка с тобой ${LOADED} кг`, y = UPPER - 0.46 - 0.44 * row
    text(Math.max(at(s), view.left + thumbs(y) + wide(own, 0.3) / 2 + 0.1), y, own, { size: 0.3 })
  }
  if (state === 'runs' && !struck) text(at(s), UPPER - 0.46 - 0.46 * row, `${number(time)} с: ${number(v)} м/с`, { size: 0.36 })
}
// How the machine has ended, in words. It is seen without the lens too: whoever has missed has to see by how much.
function outcome({ sim, row, text, strokes, wide, view, thumbs }) {
  const { haul, tasks: { haul: { state, outcome: found } } } = sim, { d } = haul.q
  if (!found || state === 'runs' || at(found.at) < view.left || at(found.at) > view.right) return
  const won = state === 'won', place = `вагонетка на ${number(found.at, won ? 2 : 1)} м`
  const words = !found.a ? 'не тронулась: трение не слабее тяги' : found.buffer ? 'проехала крюк, остановил упор' : won ? `${place}, крюк поймал` : `${place}, крюк на ${number(d)} м`
  const y = UPPER - 0.46 - 0.46 * row, half = wide(words, 0.36) / 2 + 0.15 + thumbs(y), x = clamp(at(found.at), view.left + half, view.right - half)
  if (!won) strokes([[[at(found.at), UPPER - 0.04], [at(found.at), UPPER - 0.62 - 0.1 * row]]], PUSH, 0.036)
  text(x, y, words, { size: 0.36, color: won ? CHALK : PUSH })
}

export const look = {
  back, lens, outcome,
  casters: ({ poses, sim }) => [bar(poses.get(sim.haulBody), HAUL.half, HAUL.h)],
  grips: { siding: sidingGrip, iron: ({ haulIrons: row }) => ({ x: ironAt(row, row.last), y: UPPER + 1.15 }), pulled: cordGrip },
  answers: {
    strokes: ({ haul }, _, fx) => haul.hooked && fx.glints(at(haul.s), UPPER + EYE, 7, 1.2, 0.6),
    bumps: ({ haul }, _, fx) => fx.crumbs(at(haul.q.d + 3.8), UPPER + 0.6, 12, 0.3),
  },
  loud: ['strokes', 'bumps'],
}
