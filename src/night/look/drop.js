import { DROP } from '../drop.js'
import { UPPER } from '../world.js'
import { clamp, near } from './ease.js'
import { cordGrip as cordAt, drawCordPost, drawDropMast, drawDropWeight, drawStoneMast } from './dropmast.js'
import { drawPeg, drawPegCrank, drawRuler } from './droppeg.js'
import { drawDropTrack, drawDropWagon } from './droptrack.js'

// The place where a weight has to fall into a wagon that rolls past behind the hero.
// What the moving parts remember between two pictures: how far the cord is drawn, and the finger of the peg let down.
const records = new WeakMap()
function recall(sim, time) {
  const pulled = sim.tasks.drop.state === 'set' ? 0 : 1, armed = ['armed', 'falls'].includes(sim.drop.state) ? 1 : 0
  if (!records.has(sim)) records.set(sim, { time, cord: pulled, armed })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  return Object.assign(m, { time, cord: near(m.cord, pulled, 14, dt), armed: near(m.armed, armed, 11, dt) })
}
export const cordGrip = (sim) => cordAt(records.get(sim)?.cord ?? 0)

export function drawDrop(pen, { sim, time }) {
  if (!pen.sees(DROP.x + DROP.stone - 2, DROP.x + DROP.end + 1.5)) return
  const { drop } = sim, m = recall(sim, time), since = drop.freed === null ? -1 : drop.time - drop.freed
  // The wagon strikes the finger in passing.
  const swing = since > 0 ? 1.1 * Math.exp(-since * 2.6) * Math.sin(since * 11 + 0.2) : 0
  drawStoneMast(pen, drop)
  drawDropTrack(pen, sim, drop.wagon.x)
  drawDropMast(pen, drop, since > 0 ? clamp(since / 0.06) : 0)
  pen.frame(DROP.x, UPPER, 0, () => drawRuler(pen, drop.peg))
  drawDropWeight(pen, drop)
  drawDropWagon(pen, drop.wagon.x)
  pen.frame(DROP.x, UPPER, 0, () => {
    drawPeg(pen, drop.peg, m.armed, swing)
    drawPegCrank(pen, drop.peg, sim.tasks.drop.set)
  })
  drawCordPost(pen, m.cord, time)
}
