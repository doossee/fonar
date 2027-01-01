import { drawPiece, piece, placed } from './joinery.js'
import { pathOf, rect } from './shapes.js'

// The toothed rail of a dial with the tool 'rail': one tooth for every notch, a peg at every fifth and a high one at every tenth.
const LONGER = 0.3
const rails = new Map()
// The teeth from `from` to `to` as a path, and the edge on which they stand.
export function railOf(from, to, step) {
  const key = `${from} ${to} ${step}`
  if (rails.has(key)) return rails.get(key)
  const a = from - LONGER, b = to + LONGER, shapes = [rect(a, -0.05, b, 0.022)], wide = step / 0.1
  for (let i = Math.ceil(a / step); i <= Math.floor(b / step); i++) {
    const x = i * step, high = i % 10 ? (i % 5 ? 0.045 : 0.07) : 0.1, half = (i % 5 ? 0.026 : 0.018) * Math.min(1, wide)
    shapes.push([[x - half, 0.015], [x + half, 0.015], [x + half * 0.4, high], [x - half * 0.4, high]])
  }
  const rail = { path: pathOf(shapes, true), edge: [[a, 0.02], [b, 0.02]] }
  rails.set(key, rail)
  return rail
}
// An iron pin driven into the earth at either end of the rail, against which the shoe comes to rest.
const PIN = {
  solids: [[[-0.03, -0.12], [0.02, -0.12], [0.034, 0.13], [0.05, 0.135], [0.052, 0.17], [-0.026, 0.176], [-0.028, 0.14], [-0.012, 0.134]]],
  lines: [[[0.006, 0], [0.016, 0.12]]],
}
const FAR_PIN = piece(placed(PIN, 0, -1)), NEAR_PIN = piece(PIN)
// `x, y` is where the number of the dial is 0, on the ground; the rail goes from `from` to `to`, to the right.
// `seen` is for a rail in the frame of something that moves, where x is no place of the world.
export function drawToothRail(pen, x, y, { from, to, step, seen = pen.sees(x + from - 1, x + to + 1) }) {
  if (!seen) return
  const { g } = pen, { path, edge } = railOf(from, to, step)
  pen.frame(x, y, 0, () => {
    pen.shape(rect(edge[0][0], -0.05, edge[1][0], 0))
    g.fill(path)
    pen.edge(edge, 0.007)
  })
  pen.frame(x + from - LONGER - 0.01, y, 0, () => drawPiece(pen, NEAR_PIN))
  pen.frame(x + to + LONGER + 0.01, y, 0, () => drawPiece(pen, FAR_PIN))
}
