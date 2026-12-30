import { DRUM } from '../drum.js'
import { cloud } from './air.js'
import { clamp } from './ease.js'
import { LIGHT } from './parts.js'

const GREY = [84, 91, 88], LASTS = 1.9
const both = (seed, wide, spots) => [GREY, LIGHT.empty].map((color) => cloud(seed, wide, color, spots))
const SHEETS = [{ dust: both(41, 6, 130), high: 0.3 }, { dust: both(46, 3, 90), high: 0.55 }]
const PUFFS = [57, 58].map((seed) => both(seed, 1, 30))
// The second picture of each cloud shines as much as the lantern reaches it.
function drawCloud(pen, [dull, bright], x, y, w, h, alpha, cut) {
  const { g } = pen, from = dull.height * cut, lit = pen.glow(x + w / 2, y + h / 2)
  g.globalAlpha = alpha
  g.drawImage(dull, 0, from, dull.width, dull.height - from, x, y, w, h)
  g.globalAlpha = alpha * lit * 0.6
  if (lit > 0.03) g.drawImage(bright, 0, from, dull.width, dull.height - from, x, y, w, h)
  g.globalAlpha = 1
}
// The dust of the hide rises in a low cloud; its flat lower end is hidden behind the drum. More of it comes up at both sides: there
// the drum pushes the air out of the shaft.
export function drawDust(pen, t, hard) {
  if (t < 0 || t > LASTS) return
  const alpha = hard * clamp(t / 0.05) * (1 - t / LASTS) ** 1.7, spread = 1 - Math.exp(-3.2 * t)
  SHEETS.forEach(({ dust, high }, i) => {
    const half = i ? 0.45 + 0.2 * spread : 0.8
    drawCloud(pen, dust, -half, -0.03, half * 2, 0.09 + high * spread, alpha * (i ? 0.3 : 0.55), 0.45)
  })
  if (hard < 1) return
  PUFFS.forEach((puff, i) => {
    const r = 0.07 + 0.15 * spread, x = (i ? 1 : -1) * (DRUM.shaft - 0.1), y = -0.62 + 0.8 * spread
    drawCloud(pen, puff, x - r, y - r, r * 2, r * 2, alpha * 0.8, 0)
  })
}
