import { random } from './parts.js'
import { drawPiece, join, piece } from './joinery.js'
import { rect, ring } from './shapes.js'

// The irons that hang on the beams. In its own frame an iron hangs from 0, 0, where its ring lies on a hook.
const LUG = 0.1
// The heavier the wider and, above all, the higher.
export const ironSize = (kg) => ({ w: 0.53 + kg * 0.0009, h: 0.25 + kg * 0.005 })
const irons = new Map()
function castingOf(w, h, seed) {
  const key = `${w} ${h} ${seed}`
  if (irons.has(key)) return irons.get(key)
  const next = random(seed * 53 + 3), half = w / 2, top = -LUG, low = top - h, cut = Math.min(0.06, w * 0.16), rim = Math.min(0.05, h * 0.2), nick = () => next() * 0.008
  const body = [[-half, low + 0.012], [-half + 0.012, low], [half - 0.012, low], [half, low + 0.012], [half - nick(), low + rim], [half - 0.018, low + rim + 0.012],
    [half - 0.018 - nick(), top - cut], [half - 0.018 - cut, top], [-half + 0.018 + cut, top], [-half + 0.018 + nick(), top - cut], [-half + 0.018, low + rim + 0.012], [-half + nick(), low + rim]]
  const lug = Math.min(0.05, w * 0.2)
  const iron = piece(join(
    { solids: [ring(0, -0.03, 0.04, 16)], lines: [ring(0, -0.03, 0.02, 12)] },
    { solids: [[[-lug, top - 0.01], [lug, top - 0.01], [lug * 0.55, -0.055], [-lug * 0.55, -0.055]]] },
    { solids: [body], lines: [[[-half + 0.012, low + rim], [half - 0.012, low + rim]], [[-half + 0.03, top - cut - 0.004], [half - 0.03, top - cut - 0.004]]] },
  ))
  irons.set(key, iron)
  return iron
}
export const drawIron = (pen, w, h, seed) => drawPiece(pen, castingOf(w, h, seed))
// Where the middle and the lower edge of an iron `h` high are, under the hook.
export const middleOf = (h) => -LUG - h / 2 - 0.004
export const lowOf = (h) => -LUG - h
export const drawEye = (pen, x, y) => {
  pen.shape(rect(x - 0.03, y - 0.004, x + 0.03, y + 0.02))
  pen.line(ring(x, y - 0.022, 0.026, 12), 0.013)
}
