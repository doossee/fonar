import { newtons, number } from '../../lessons.js'
import { G } from '../../units.js'
import { CRATE_BANK, LEDGE } from '../../world.js'
import { FORCE_SCALE, FRICTION, PUSH, at, thing } from '../lensparts.js'

function lens(o) {
  const { sim, row, text, strokes, arrow } = o, { face } = sim, box = thing(sim, 'crate'), c = at(o, box)
  const v = box.body.linvel().x, moves = Math.abs(v) > 0.06, edge = CRATE_BANK.x1, low = { color: FRICTION, size: 0.17 }
  strokes([0.5, 1, 1.5, 2].map((d) => [[edge - d, -0.06], [edge - d, d % 1 ? -0.14 : -0.2]]))
  for (const d of [1, 2]) text(edge - d, -0.34, `${d} м`, { size: 0.17, still: true })
  strokes([[[LEDGE.x0 + 0.14, 0], [LEDGE.x0 + 0.14, LEDGE.top - 0.05]]])
  text(LEDGE.x0 + 0.24, 0.95, 'уступ 1,9 м', { align: 'left', size: 0.17 })
  text(c.x, c.y + 0.76, `${box.mass} кг`)
  if (moves) text(c.x, c.y + 0.76 + 0.26 * row, `${number(Math.abs(v))} м/с`)
  const limit = box.grip * box.weight * G, push = sim.pushed === box ? Math.round(sim.push / 10) * 10 : 0
  const side = c.x - face * box.size / 2, behind = { size: 0.17, align: face > 0 ? 'right' : 'left' }
  if (push > 15) {
    arrow(side - face * push * FORCE_SCALE, c.y - 0.05, face * push * FORCE_SCALE, 0, PUSH)
    text(side - face * 0.75, c.y + 0.16, `толчок ${newtons(push)}`, { ...behind, color: PUSH })
  } else if (moves && sim.pushed === box) text(side - face * 0.75, c.y + 0.16, 'едет сам, толкать не нужно', behind)
  const friction = moves ? limit : Math.min(limit, push)
  if (friction > 15) {
    arrow(c.x, c.y - 0.62, -(moves ? Math.sign(v) : face) * friction * FORCE_SCALE, 0, FRICTION)
    text(c.x, c.y - 1.15, moves ? `сила трения ${newtons(limit)}` : `сила трения держит, предел ${newtons(limit)}`, low)
  } else if (!box.grip) text(c.x, c.y - 1.15, 'трения нет', low)
}

export const look = {
  lens,
}
