import { number } from '../lessons.js'
import { MEET } from '../meet.js'
import { near } from './ease.js'
import { cordGrip as cordAt, drawClock, drawHatch, drawPan, drawStraw, drawTable, WIRE_END } from './meethatch.js'
import { drawBoards, drawMeetBelts } from './meetbelts.js'
import { LIFTED, brushedBy, drawBasket, drawBox, drawBoxRail, drawBrush, drawCarriage, drawChips, drawLetGo } from './meetrail.js'

// The place where a box has to come to a hatch in the moment in which it opens.
// What the moving parts remember between two pictures: how far the cord is drawn, the claws and the lid are open, and the brush is up.
const records = new WeakMap()
function recall(sim, time) {
  const { meet } = sim, pulled = sim.tasks.meet.state === 'set' ? 0 : 1, brushed = brushedBy(meet.box.x + meet.q.L)
  if (!records.has(sim)) records.set(sim, { time, cord: pulled, open: pulled, lid: meet.lid, brush: brushed, rolled: 0 })
  const m = records.get(sim), dt = Math.max(0, Math.min(0.1, time - m.time))
  return Object.assign(m, {
    time, cord: near(m.cord, pulled, 14, dt), open: near(m.open, pulled, 22, dt), lid: near(m.lid, meet.lid, meet.lid ? 34 : 26, dt),
    brush: Math.max(brushed, near(m.brush, 0, 7, dt)), rolled: Math.max(m.rolled, meet.box.x),
  })
}
export const cordGrip = (sim) => cordAt(records.get(sim)?.cord ?? 0)

export function drawMeet(pen, { sim, time, late }) {
  if (!pen.sees(MEET.x + MEET.basket - 0.5, MEET.x + MEET.gate)) return
  const { meet } = sim, { q, box, place } = meet, m = recall(sim, time), seam = -q.L
  const x = box.state === 'held' ? seam - place : box.x - (box.state === 'rides' ? meet.v * late : 0), y = MEET.top + box.y + (box.state === 'held' ? LIFTED : 0)
  pen.frame(MEET.x, 0, 0, () => {
    drawBoards(pen, { L: q.L, first: ['первая лента'], second: ['вторая лента', `${number(q.L)} м · ${number(q.u)} м/с`] })
    pen.frame(seam, 0, 0, () => drawBoxRail(pen))
    drawPan(pen, meet.pan)
    drawMeetBelts(pen, meet, late)
    drawTable(pen, m.rolled)
    drawStraw(pen, box.x > 0 && !box.y ? box.x + MEET.half : null)
    drawHatch(pen, m.lid)
    drawLetGo(pen, seam, WIRE_END, seam - place, m.cord)
    drawBasket(pen)
    drawChips(pen, meet, late)
    drawBox(pen, x, y)
    drawCarriage(pen, seam - place, place, m.open)
    drawBrush(pen, seam, m.brush)
    drawClock(pen, meet, m.cord, time)
  })
}
