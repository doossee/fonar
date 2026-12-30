import { STAR } from '../star.js'
import { drawDust } from './dust.js'
import { mix, smooth } from './ease.js'
import { drawHoopBack, drawHoopFront, drawHoopHolder } from './hoop.js'
import { drawMast } from './mast.js'
import { breathAt, drawMeteorite, leaksAt } from './meteorite.js'
import { drawPebble, pebbleAt } from './pebble.js'
import { POLE } from './rig.js'
import { mirror, rect, ring } from './shapes.js'
import { createStarlight, drawSwell, drawVeil, shadowOfChild } from './starlight.js'
import { drawWeight, drawWeightGlow, flareOf } from './weight.js'
import { drawWire } from './wire.js'

const onSide = (side, points) => (side > 0 ? points : mirror(points))
// The iron poles are so thin before the wide light that only a breath of shadow is left behind them.
const still = [-1, 1].flatMap((side) => [
  { outlines: [onSide(side, rect(POLE.x - POLE.half, 0, POLE.x + POLE.half, POLE.top + 0.8))], dark: 0.16 },
  { outlines: [onSide(side, rect(5.24, -0.4, 5.36, 4.6))], dark: 0.35 },
])
const shadowOfPebble = ({ x, y }) => ({ outlines: [ring(x, y, 0.075, 8).slice(0, -1)], dark: 0.6, from: STAR.pebble, ends: STAR.pebble + 1.3 })
let light = null

export function drawStar(pen, { sim, poses, time }) {
  if (!pen.sees(STAR.x - 6, STAR.x + 6)) return
  const { g } = pen, { x, y } = STAR, child = poses.get(sim.player)
  light ??= createStarlight(still)
  light.set(time, [shadowOfChild(child), shadowOfPebble(pebbleAt(time))], leaksAt(time))
  light.drawDusk(g)
  light.draw(g, mix(0.91, 1, breathAt(time)))
  pen.frame(x, y, 0, () => {
    drawDust(g, time, { x: child.x - x, y: child.y - y })
    drawPebble(pen, time)
    drawWire(pen)
  })
  if (pen.sees(x - 0.7, x + 0.7)) drawMeteorite(pen, time)
  if (sim.star.flare) drawSwell(g, STAR, 1.6 + 2.6 * smooth(sim.star.flare), smooth(sim.star.flare / 0.75))
  const power = sim.star.state === 'gone' ? 1 - smooth(sim.overTime / 0.8) : 1
  drawWeightGlow(pen, sim.star, power)
  for (const side of [-1, 1]) {
    drawHoopBack(pen, side, flareOf(sim.star, side))
    drawMast(pen, side)
    drawHoopHolder(pen, side)
  }
  drawWeight(pen, sim.star, power)
}
export function drawStarFront(pen, { sim, poses }) {
  if (!pen.sees(STAR.x - 6, STAR.x + 6)) return
  const { g } = pen, { flare } = sim.star
  for (const side of [-1, 1]) drawHoopFront(pen, side, flareOf(sim.star, side))
  light?.draw(g, 0.06)
  // Whoever falls into the star is dark before the light that swells behind them, and then it closes over them.
  if (flare) drawVeil(g, poses.get(sim.player), 1.9, smooth((flare - 0.45) / 0.55))
}
