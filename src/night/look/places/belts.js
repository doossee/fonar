import { number } from '../../lessons.js'
import { AT } from '../../way.js'
import { BUTTON, CORRIDOR, GATE0, LOG, OPEN_TIME } from '../../world.js'
import { PUSH, beltSpeeds, inLantern, secondMarks } from '../lensparts.js'
import { drawLog } from '../log.js'
import { rect } from '../shapes.js'

function lens(o) {
  const { sim, p, view, row, text } = o, from = BUTTON.x + BUTTON.w / 2, above = (i) => p.y + 1.02 + 0.38 * i * row
  beltSpeeds(o, sim.belts.filter((b) => !b.top))
  if (p.x > AT.belts + 19) {
    o.strokes([[[from, -1.5], [GATE0.x, -1.5]], ...[from, GATE0.x].map((x) => [[x, -1.4], [x, -1.6]])])
    text(Math.max(from + 2, Math.min(GATE0.x - 2, view.left + (view.right - view.left) * 0.55)), -1.8, `до ворот ${number(CORRIDOR)} м`, { size: 0.26 })
  }
  secondMarks(o, sim.trail?.marks ?? [], -2.2)
  const over = sim.belt?.speed ?? 0, own = sim.player.linvel().x - over
  const total = Math.abs(own) > 0.3 && Math.abs(over) > 0.05
    ? `${number(own)} ${over > 0 ? '+' : '−'} ${number(Math.abs(over))} = ${number(own + over)} м/с`
    : `${number(Math.abs(own + over))} м/с`
  if (Math.abs(own + over) > 0.05) text(p.x, above(0), total, { size: 0.26 })
  if (sim.onButton) text(p.x, above(1), `ворота ждут ${OPEN_TIME} с`, { color: PUSH, size: 0.26 })
  else if (sim.timer) text(p.x, above(1), `ворота закроются через ${number(sim.timer)} с`, { color: PUSH, size: 0.26 })
  inLantern(o, above(2))
}

export const look = {
  over: (pen) => drawLog(pen),
  casters: () => [rect(LOG.x - LOG.w / 2, 0, LOG.x + LOG.w / 2, LOG.h), rect(BUTTON.x - BUTTON.w / 2, 0, BUTTON.x + BUTTON.w / 2, 0.06)],
  lens,
}
