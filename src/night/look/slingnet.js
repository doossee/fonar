import { number } from '../lessons.js'
import { GROUND, SLING } from '../sling.js'
import { PAINT, drawSign } from './sign.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { rect, ring } from './shapes.js'
import { stone } from './tackle.js'

// The pole with the net. It is set up elsewhere every night, so it stands on a sledge. Metres from its middle, heights from the opening
// of the net, which is level with the upper end of the gutter.
const { half, deep, r } = SLING, TOP = 0.78
const POLE = piece(join(
  timber([0, GROUND + 0.05], [0, TOP], 0.1, { seed: 191, end: 0.07, knots: 3, wear: 0.05 }),
  timber([-0.62, GROUND + 0.05], [0.62, GROUND + 0.05], 0.1, { seed: 192, flat: 1, count: 2 }),
  ...[-1, 1].map((s) => timber([s * 0.46, GROUND + 0.09], [s * 0.03, GROUND + 0.62], 0.055, { seed: 193 + s, count: 1 })),
  { solids: [stone(-0.36, GROUND + 0.17, 0.26, 0.18, 6), stone(0.33, GROUND + 0.18, 0.3, 0.2, 12)] },
  strap(-0.062, GROUND + 0.56, 0.062, GROUND + 0.64, [[0, GROUND + 0.6]]), strap(-0.05, TOP - 0.1, 0.05, TOP - 0.03, [[0, TOP - 0.065]]),
))
const COLLAR = piece({ solids: [rect(-0.066, -0.05, 0.066, 0.06), rect(-0.045, 0.06, 0.045, 0.085)], lines: [[[-0.06, 0.04], [0.06, 0.04]], [[-0.06, -0.03], [0.06, -0.03]]], bolts: [[0, 0.005]] })
// The outline of the bag at a depth from 0 to 1. A bundle draws it long and narrow.
const wideAt = (t, full) => half * (1 - 0.1 * t - (0.62 + 0.08 * full) * t ** 3)
function mesh(pen, full, front) {
  const { g } = pen, low = deep + 0.02 + 0.05 * full, rows = 6, lines = []
  const at = (u, t) => [u * wideAt(t, full), -low * t]
  for (let i = -4; i <= 4; i++) for (const way of [-1, 1]) {
    const line = []
    for (let k = 0; k <= rows; k++) {
      const u = i / 4 + (way * k) / 8
      if (Math.abs(u) <= 1) line.push(at(u, k / rows))
    }
    if (line.length > 1) lines.push(line)
  }
  g.globalAlpha = front ? 1 : 0.55
  for (const line of lines) pen.line(line, 0.009)
  g.globalAlpha = 1
  const side = (s) => Array.from({ length: 9 }, (_, k) => at(s, k / 8))
  pen.line([...side(-1), ...side(1).reverse()], 0.016)
  if (front) pen.trace([side(-1), side(1)], 0.006)
}
export function drawNetBack(pen, { q: { R } }, sinks, full) {
  pen.frame(R, 0, 0, () => {
    drawPiece(pen, POLE)
    pen.wheel(0, TOP + 0.05, 0.06, sinks * 12, { spokes: 3, rim: 0.3, hub: 0.4 })
    pen.frame(0, -sinks, 0, () => {
      pen.line([[0, 0.08], [0, TOP + sinks + 0.02]], 0.012)
      drawPiece(pen, COLLAR)
      mesh(pen, full, false)
    })
  })
}
export function drawNetFront(pen, { q: { R } }, sinks, full) {
  pen.frame(R, -sinks, 0, () => {
    mesh(pen, full, true)
    pen.shape(ring(0, 0, 1, 20).map(([x, y]) => [x * (half + 0.02), y * 0.034]))
    pen.trace([ring(0, 0, 1, 20).map(([x, y]) => [x * (half - 0.03), y * 0.016])], 0.008)
    pen.bolts([[-half + 0.03, 0], [half - 0.03, 0]], 0.012)
  })
}
// A cord from the end of the gutter to the pole shows that both are level, and carries the way that is painted on it.
export function drawLevelCord(pen, { q: { R } }) {
  pen.line([[0.21, 0], [R, 0]], 0.02)
  pen.line([[0, 0], [R, 0]], 0.012, PAINT)
  for (const [x, way] of [[0, 1], [R, -1]]) {
    pen.line([[x, -0.05], [x, 0.05]], 0.022, PAINT)
    pen.line([[x + way * 0.12, 0.034], [x + way * 0.01, 0], [x + way * 0.12, -0.034]], 0.016, PAINT)
  }
  const x = Math.max(2.35, R / 2)
  for (const dx of [-0.28, 0.28]) pen.chain([[x + dx, 0], [x + dx, -0.14]], 0, 0.045)
  drawSign(pen, x, -0.11, ['до сетки', `${number(R)} м`], { seed: 21, size: 0.22 })
}
// The wire goes from the net over the top of its pole to the catch of the bridge.
export const drawNetWire = (pen, { q: { R } }, [x, y]) => pen.line([[R, TOP + 0.11], [x, y]], 0.011)

const CLOTH = piece({
  solids: [
    [[-0.092, -0.02], [-0.082, -0.066], [-0.045, -0.096], [0.01, -0.102], [0.06, -0.088], [0.094, -0.045], [0.094, 0.008], [0.066, 0.05], [0.024, 0.074], [-0.026, 0.074], [-0.07, 0.044]],
    // The knot and the ears of the cloth.
    [[-0.03, 0.066], [0.03, 0.066], [0.034, 0.1], [-0.034, 0.1]],
    [[-0.012, 0.085], [-0.06, 0.13], [-0.115, 0.135], [-0.095, 0.105], [-0.05, 0.075]],
    [[0.012, 0.085], [0.05, 0.142], [0.102, 0.158], [0.092, 0.12], [0.05, 0.075]],
  ],
  lines: [[[-0.02, 0.068], [-0.05, 0.02], [-0.056, -0.04]], [[0.004, 0.064], [0.004, 0.0], [-0.01, -0.06]], [[0.024, 0.066], [0.054, 0.018], [0.05, -0.03]], [[-0.026, 0.082], [0.026, 0.084]], [[-0.03, 0.1], [-0.08, 0.124]], [[0.03, 0.104], [0.075, 0.138]]],
})
export const drawBundle = (pen, { x, y, angle }) => pen.frame(x, y, angle, () => pen.frame(0, 0.004 * (r / 0.1), 0, () => drawPiece(pen, CLOTH, 0.008)))
