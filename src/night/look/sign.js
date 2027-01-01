import { random } from './parts.js'
import { axed } from './carpentry.js'

// Boards with painted letters. What is written there belongs to the place and is seen without the lens too.
export const PAINT = 'rgba(222,224,212,0.86)'
const FACE = '800 100px Piazzolla, Georgia, serif'
// The lowest letters that can still be read, in pixels: on a small screen the boards are larger.
const READABLE = 12
// The letters of the upper row are smaller than those of the number under it.
const ROWS = [0.8, 1], LEAD = 1.12, PAD = 0.42

const widths = new Map()
function widthOf(g, value) {
  if (!widths.has(value)) {
    g.save()
    g.font = FACE
    widths.set(value, g.measureText(value).width / 100)
    g.restore()
  }
  return widths.get(value)
}
document.fonts?.addEventListener('loadingdone', () => widths.clear())

export function paintText(pen, value, x, y, size, color = PAINT) {
  const { g } = pen
  g.save()
  g.translate(x, y)
  g.scale(size / 100, -size / 100)
  g.font = FACE
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.fillText(value, 0, 6)
  g.restore()
}
export const lettersOf = (pen, wanted) => Math.max(wanted, READABLE / pen.scale())
// How much of a board is shown: one that the edge of the picture cuts fades out, for a piece of a number tells nothing.
function shownOf(g, x0, x1) {
  const { a, e } = g.getTransform(), cut = Math.max(-(a * x0 + e), a * x1 + e - g.canvas.width, 0)
  return Math.max(0, 1 - (5 * cut) / (a * (x1 - x0)))
}
// The board hangs with its upper edge at `top`, its middle at `x`; `rows` are one or two lines. Returns its lower edge.
export function drawSign(pen, x, top, rows, { size: wanted = 0.24, seed = 1, middle } = {}) {
  const size = lettersOf(pen, wanted), scales = rows.length > 1 ? ROWS : [1], next = random(seed * 97)
  const half = Math.max(...rows.map((value, i) => widthOf(pen.g, value) * scales[i])) * size / 2 + size * PAD
  const high = scales.reduce((sum, k) => sum + k * LEAD, 0) * size + size * PAD * 0.7, y1 = middle === undefined ? top : middle + high / 2, y0 = y1 - high
  const shown = shownOf(pen.g, x - half, x + half)
  if (!shown) return y0
  pen.g.save()
  pen.g.globalAlpha *= shown
  const skew = () => (next() - 0.5) * 0.03
  const board = axed([[x - half, y0 + skew()], [x + half, y0 + skew()], [x + half + skew(), y1], [x - half + skew(), y1]], 0.004, seed, 0.12)
  pen.shape(board)
  const nail = Math.min(0.07, size * 0.24), seam = y1 - high * (rows.length > 1 ? 0.46 : 0.5)
  pen.trace([[[x - half + 0.03, y1 - 0.02], [x + half - 0.03, y1 - 0.024]], [[x - half + 0.03, y0 + 0.024], [x + half - 0.03, y0 + 0.02]],
    [[x - half + 0.01, seam], [x - half + nail * 1.6, seam + 0.004]], [[x + half - nail * 1.6, seam], [x + half - 0.01, seam + 0.004]]], 0.008)
  pen.bolts([-1, 1].flatMap((side) => [[x + side * (half - nail), y1 - nail], [x + side * (half - nail), y0 + nail]]), 0.012)
  pen.rim(board, 0.013)
  let y = y1 - size * PAD * 0.35
  rows.forEach((value, i) => {
    paintText(pen, value, x, y - (scales[i] * LEAD * size) / 2, size * scales[i])
    y -= scales[i] * LEAD * size
  })
  pen.g.restore()
  return y0
}
