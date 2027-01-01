import { DRUM } from '../drum.js'
import { UPPER } from '../world.js'
import { AXIS, boughWith } from './bough.js'
import { DEEP, FINE } from './oakbark.js'
import { BOX } from './oakcrown.js'
import { drawGrowth, drawLoose } from './oakleaves.js'
import { CROWN, EDGES, GRASS, MOSS, WOOD } from './oakwood.js'
import { INK, rgba } from './parts.js'

function drawCrown({ g }) {
  g.save()
  g.scale(1, -1)
  g.drawImage(CROWN, BOX.left, -BOX.top, BOX.right - BOX.left, BOX.top - BOX.low)
  g.restore()
}
// Before the dark trunk nobody would see the child: there the lantern shines on the wood.
const SHINE = [[0, 0.4], [0.2, 0.31], [0.45, 0.16], [0.75, 0.045], [1, 0]], REACH = 1.45
function shineOnWood(pen) {
  const { g } = pen, { x, y, color } = pen.lamp()
  if (x < 161.8 - REACH || x > 165.2 + REACH) return
  const light = g.createRadialGradient(x, y, 0, x, y, REACH)
  for (const [share, alpha] of SHINE) light.addColorStop(share, rgba(color, alpha))
  g.fillStyle = light
  g.fill(WOOD)
}
// `load` is how far from the axis of the drum the hands are on the bough, `pull` how much of the weight hangs there, `shake` how much
// the leaves tremble; `shaken` seconds ago somebody has rushed past.
export function drawOak(pen, hold, time) {
  if (pen.sees(DRUM.x - 1.95, DRUM.x + 7.55)) pen.frame(DRUM.x - AXIS, 0, 0, () => drawTree(pen, hold, time))
}
function drawTree(pen, { load, pull, shake, shaken }, time) {
  const { g } = pen, bough = boughWith(AXIS + load, pull)
  drawCrown(pen)
  g.fillStyle = g.strokeStyle = INK
  g.fill(WOOD)
  g.fill(bough.body)
  shineOnWood(pen)
  g.fillStyle = INK
  g.fill(GRASS)
  g.lineWidth = 0.007
  g.stroke(bough.moss)
  g.stroke(MOSS)
  g.lineCap = 'round'
  pen.tracePath(FINE, 0.007, 0.6)
  pen.tracePath(DEEP, 0.013)
  pen.tracePath(bough.grain, 0.008, 0.9)
  g.lineCap = 'butt'
  pen.edge(EDGES, 0.013)
  pen.edge(bough.edge, 0.011)
  drawGrowth(pen, bough.put, shake, time)
  drawLoose(pen, shaken, UPPER)
}
