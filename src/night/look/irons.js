import { GAP, RACK, ironAt } from '../irons.js'
import { IRONS } from '../tasks/irons.js'
import { drawLayer, reliefOf } from './carpentry.js'
import { mix, smooth } from './ease.js'
import { casting } from './ironweights.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { paintText } from './sign.js'

// The six irons of `irons.js`: a rack of timber where they hang in a row under their painted numbers, over the head of whoever stands at them, and a bar with hooks for a machine.

// An iron eight times as heavy is twice as big, as it is with one metal.
const CASTINGS = new Map(IRONS.map((kg, i) => [kg, { cast: casting(101 + i * 13), size: 1.15 * (kg / 64) ** (1 / 3) }]))
export const ironSize = (kg) => ({ half: 0.142 * CASTINGS.get(kg).size, high: 0.35 * CASTINGS.get(kg).size })
// `x, y` is the hook on which its ring lies.
export function drawIron(pen, kg, x, y, swing = 0) {
  const { cast, size } = CASTINGS.get(kg)
  pen.frame(x, y, swing, () => {
    const { g } = pen, relief = reliefOf(pen, 0)
    g.save()
    g.scale(size, size)
    for (const layer of cast.layers) drawLayer(pen, layer, relief)
    g.restore()
    if (kg > 4) pen.engrave(String(kg), 0, -0.216 * size, 0.105 * size)
  })
}

const BEAM = 1.36, HOOK = BEAM - 0.12, BOARD = { low: 1.37, high: 1.71 }
const STAND = piece(join(
  ...[-1, 1].map((side) => timber([side * (RACK.half - 0.06), -0.3], [side * (RACK.half - 0.06), BOARD.high + 0.04], 0.085, { seed: 61 + side, end: 0.07, knots: 1, wear: 0.05 })),
  timber([-RACK.half - 0.05, BEAM], [RACK.half + 0.05, BEAM], 0.1, { seed: 64, wear: 0.05, flat: 1 }),
  timber([-RACK.half, (BOARD.low + BOARD.high) / 2], [RACK.half, (BOARD.low + BOARD.high) / 2], BOARD.high - BOARD.low, { seed: 65, wear: 0.04, count: 3 }),
  ...[-1, 1].map((side) => strap(side * (RACK.half - 0.06) - 0.055, BEAM - 0.07, side * (RACK.half - 0.06) + 0.055, BEAM + 0.07, [[side * (RACK.half - 0.06), BEAM]])),
))
const hook = (pen, x, y) => pen.line([[x, y + 0.075], [x, y + 0.02], [x + 0.018, y], [x + 0.038, y + 0.022]], 0.016)

// On a machine each iron has a hook of its own, so that none moves when another one comes.
const SLOTS = (() => {
  const order = [4, 16, 64, 32, 8, 2], gap = 0.05, wide = order.reduce((sum, kg) => sum + 2 * ironSize(kg).half + gap, -gap)
  let at = -wide / 2
  return new Map(order.map((kg) => {
    const { half } = ironSize(kg), x = at + half
    at += 2 * half + gap
    return [kg, x]
  }))
})()
export const HANGER = { half: Math.max(...[...SLOTS].map(([kg, x]) => Math.abs(x) + ironSize(kg).half)) }
// The place of an iron on the bar whose middle is at (x, y).
export const slotOf = (kg, { x, y }) => ({ x: x + SLOTS.get(kg), y: y - 0.1 })
export function drawHanger(pen, x, y) {
  for (const at of SLOTS.values()) hook(pen, x + at, y - 0.1)
  pen.rect(x - HANGER.half - 0.02, y - 0.028, HANGER.half * 2 + 0.04, 0.056)
  pen.edge([[x - HANGER.half, y + 0.026], [x + HANGER.half, y + 0.026]], 0.008)
}
const OVER = (on, from, to) => ({ x: mix(from.x, to.x, on), y: mix(from.y, to.y, on) + Math.sin(on * Math.PI) * 0.45 })
// The rack with its numbers. `faint` lets it go back into the mist, 0 to 1, where the machine passes before it.
export function drawRack(pen, row, faint = 0) {
  const { x, y } = row
  if (!pen.sees(x - RACK.half - 0.2, x + RACK.half + 0.2)) return
  pen.faded(paleOf(faint), () => {
    pen.frame(x, y, 0, () => drawPiece(pen, STAND))
    IRONS.forEach((kg, i) => {
      hook(pen, ironAt(row, i), y + HOOK)
      paintText(pen, String(kg), ironAt(row, i), y + (BOARD.low + BOARD.high) / 2, Math.min(GAP * 0.62, Math.max(0.24, 13 / pen.scale())))
    })
  })
}
const paleOf = (faint) => 1 - 0.72 * faint
// The rack and all irons, wherever they are. `placeOf(kg)` is the hook of an iron on the machine, such as `(kg) => slotOf(kg, bar)`;
// `chosen` is the number of the iron before which the hero stands, it is lifted a little; `way(on, from, to)` is how one goes over.
export function drawIrons(pen, row, placeOf, options) {
  drawRack(pen, row)
  drawOnlyIrons(pen, row, placeOf, options)
}
// For a machine that stands between its rack and its irons.
export function drawOnlyIrons(pen, row, placeOf, { chosen = -1, swing = 0, way = OVER, faint = 0 } = {}) {
  const { x, y } = row, first = placeOf(IRONS[0])
  if (!pen.sees(Math.min(x - RACK.half, first.x - 1.5), Math.max(x + RACK.half, first.x + 1.5))) return
  IRONS.forEach((kg, i) => {
    const on = smooth(row.on[i]), to = placeOf(kg), from = { x: ironAt(row, i), y: y + HOOK + (i === chosen && !row.on[i] ? 0.05 : 0) }
    const at = way(on, from, to)
    pen.faded(on ? 1 : paleOf(faint), () => drawIron(pen, kg, at.x, at.y, on === 1 ? swing : 0))
  })
}
