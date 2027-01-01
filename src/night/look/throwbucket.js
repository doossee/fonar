import { HALF, THROW } from '../throw.js'
import { number } from '../lessons.js'
import { SHIELD } from '../tasks/throw.js'
import { GROUND } from './throwbelt.js'
import { drawPiece, join, nut, piece, strap, timber } from './joinery.js'
import { rect } from './shapes.js'
import { PAINT, drawSign } from './sign.js'
import { stone } from './tackle.js'

// The beam over the pit and the trolley that is wheeled along it from night to night, with the bucket and the shield behind it. Metres
// from the end of the belt, heights from its running surface.
const { bank, half, wall, tall, deep, below } = THROW
const BEAM = { low: 2.02, high: 2.16, from: -1.75, to: bank + 1.25 }, NEAR = -1.35, FAR = bank + 0.85, PEAK = 2.95
const foot = (x, seed) => ({ solids: [stone(x - 0.18, GROUND + 0.02, 0.2, 0.14, seed), stone(x + 0.17, GROUND + 0.02, 0.24, 0.17, seed + 2)] })
const GANTRY = piece(join(
  timber([NEAR, GROUND - 0.3], [NEAR, PEAK], 0.14, { seed: 101, end: 0.1, knots: 4, count: 3 }), timber([FAR, GROUND - 0.3], [FAR, PEAK], 0.14, { seed: 102, end: 0.1, knots: 4, count: 3 }),
  foot(NEAR, 3), foot(FAR, 6),
  timber([BEAM.from, (BEAM.low + BEAM.high) / 2], [BEAM.to, (BEAM.low + BEAM.high) / 2], BEAM.high - BEAM.low, { seed: 103, wear: 0.03, flat: 1, count: 3 }),
  timber([NEAR + 0.03, 1.35], [NEAR + 0.62, BEAM.low + 0.02], 0.07, { seed: 104 }), timber([FAR - 0.03, 1.35], [FAR - 0.62, BEAM.low + 0.02], 0.07, { seed: 105 }),
  ...[NEAR, FAR].flatMap((x) => [strap(x - 0.085, BEAM.low - 0.02, x + 0.085, BEAM.high + 0.02, [[x - 0.04, 2.09], [x + 0.04, 2.09]]), strap(x - 0.068, PEAK - 0.14, x + 0.068, PEAK - 0.05, [[x, PEAK - 0.095]]), strap(x - 0.088, GROUND + 0.03, x + 0.088, GROUND + 0.13, [[x, GROUND + 0.08]])]),
  ...[1.7, bank - 2.3].flatMap((x) => [strap(x - 0.05, BEAM.low - 0.012, x + 0.05, BEAM.high + 0.012, [[x, 2.09]]), nut(x, BEAM.high + 0.02)]),
))
const STAYS = [[[NEAR, PEAK - 0.1], [1.7, BEAM.high + 0.03]], [[FAR, PEAK - 0.1], [bank - 2.3, BEAM.high + 0.03]]]
export const drawGantry = (pen) => {
  for (const [a, b] of STAYS) {
    pen.line([a, b], 0.02)
    const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    pen.line([at(0.44), at(0.5)], 0.045)
  }
  drawPiece(pen, GANTRY)
}
// The way from the end of the belt to the bucket is painted on the beam; a plumb line shows where it begins.
export function drawWay(pen, x) {
  const y = (BEAM.low + BEAM.high) / 2, ends = [[0, 1], [x, -1]]
  pen.line([[0, y], [x, y]], 0.018, PAINT)
  for (const [at, way] of ends) {
    pen.line([[at, BEAM.low + 0.012], [at, BEAM.high - 0.012]], 0.022, PAINT)
    pen.line([[at + way * 0.11, y + 0.036], [at + way * 0.01, y], [at + way * 0.11, y - 0.036]], 0.018, PAINT)
  }
  pen.line([[0, BEAM.low], [0, 0.66]], 0.01)
  pen.shape([[-0.028, 0.66], [0.028, 0.66], [0.022, 0.58], [0, 0.5], [-0.022, 0.58]])
  // Out of the way of the flight, and clear of the other board.
  const middle = Math.max(0.95, x / 2 - 0.25)
  for (const dx of [-0.28, 0.28]) pen.chain([[middle + dx, BEAM.low], [middle + dx, BEAM.low - 0.12]], 0, 0.045)
  drawSign(pen, middle, BEAM.low - 0.09, ['до ковша', `${number(x)} м`], { seed: 7, size: 0.22 })
}

const wheelAt = [-0.2, 0.24, 1.18, SHIELD + HALF + 0.12]
const TROLLEY = piece(join(
  { solids: [rect(-0.32, BEAM.high + 0.05, SHIELD + HALF + 0.24, BEAM.high + 0.13)], lines: [[[-0.28, BEAM.high + 0.09], [SHIELD + HALF + 0.2, BEAM.high + 0.09]]], bolts: wheelAt.map((x) => [x, BEAM.high + 0.09, 0.02]) },
  strap(-0.05, BEAM.low - 0.1, 0.05, BEAM.high + 0.16, [[0, BEAM.low - 0.06], [0, BEAM.high + 0.12]]),
))
const lath = (x, top, low, seed) => timber([x, top], [x, low], 0.066, { seed, wear: 0.03, count: 1 })
const boards = (top, low) => {
  const count = Math.round((top - low) / 0.2), high = (top - low) / count
  return Array.from({ length: count }, (_, i) => timber([0.045, top - high * (i + 0.06)], [0.045, top - high * (i + 0.94)], 0.09, { seed: 120 + i, wear: 0.06, count: 1 }))
}
const built = new Map()
function partsFor(h) {
  if (!built.has(h)) {
    const rim = -h, floor = -h - tall, w = half + wall
    built.set(h, {
      // The bucket is seen cut open: walls, the floor and the iron rim that is open at the top. It hangs on a lath at its back.
      hanger: piece(join(lath(0, BEAM.low + 0.1, floor + 0.1, 110), strap(-0.044, -0.05, 0.044, 0.02), strap(-0.044, rim + 0.09, 0.044, rim + 0.16, [[0, rim + 0.125]]))),
      bucket: piece(join(
        ...[-1, 1].map((s) => ({ solids: [[[s * half, rim], [s * w, rim], [s * (w - 0.015), floor + 0.1], [s * (w - 0.12), floor], [s * (half - 0.1), floor], [s * half, floor + 0.12]]], lines: [[[s * (half + 0.03), rim - 0.07], [s * (half + 0.024), floor + 0.13]]] })),
        { solids: [[[-half - 0.02, rim - deep], [half + 0.02, rim - deep], [half - 0.02, floor], [-half + 0.02, floor]]], lines: [[[-half + 0.04, rim - deep - 0.045], [half - 0.04, rim - deep - 0.05]], [[-half + 0.1, rim - deep - 0.09], [half - 0.08, rim - deep - 0.09]]] },
        ...[-1, 1].map((s) => ({ solids: [rect(s * half - (s < 0 ? 0.075 : 0), rim - 0.05, s * half + (s > 0 ? 0.075 : 0), rim)], bolts: [[s * (half + 0.036), rim - 0.026, 0.018]] })),
        strap(-w - 0.004, rim - deep - 0.02, w + 0.004, rim - deep + 0.03, [[-half - 0.02, rim - deep + 0.005], [half + 0.02, rim - deep + 0.005]]),
      )),
      far: piece(join(
        ...[-0.2, 0, 0.2].map((x, i) => timber([x, rim - 0.03], [x, floor + 0.06], 0.035, { seed: 130 + i, count: 0 })), timber([-half, rim - 0.035], [half, rim - 0.035], 0.03, { seed: 134, count: 1 }),
      )),
      shield: piece(join(...boards(0.52, rim - below), lath(0.13, BEAM.low + 0.1, rim - below - 0.04, 111), ...[0.3, rim - below + 0.2].map((y) => strap(-0.008, y - 0.03, 0.17, y + 0.03, [[0.13, y]])))),
    })
  }
  return built.get(h)
}
// The height is painted on the lath: from the running surface down to the rim.
function drawMeasure(pen, h) {
  pen.line([[0, -0.02], [0, -h + 0.02]], 0.014, PAINT)
  for (const [y, way] of [[0, -1], [-h, 1]]) {
    pen.line([[-0.032, y], [0.032, y]], 0.022, PAINT)
    pen.line([[-0.03, y + way * 0.1], [0, y + way * 0.01], [0.03, y + way * 0.1]], 0.014, PAINT)
  }
}
const signSide = 0.78
export function drawTrolley(pen, { q: { h, x } }, dip) {
  const parts = partsFor(h)
  pen.frame(x, 0, 0, () => {
    for (const at of wheelAt) pen.wheel(at, BEAM.high + 0.055, 0.055, at * 3, { spokes: 4, rim: 0.3, hub: 0.3 })
    pen.frame(SHIELD + HALF, 0, 0, () => drawPiece(pen, parts.shield))
    // The spring over which the bucket hangs gives under the box.
    pen.coil(0, BEAM.high + 0.42 - dip, 0, BEAM.high + 0.13, 0.05, 5, 0.018)
    pen.frame(0, -dip, 0, () => {
      pen.line([[0, BEAM.low], [0, BEAM.high + 0.44]], 0.022)
      pen.rect(-0.07, BEAM.high + 0.41, 0.14, 0.04)
      drawPiece(pen, parts.hanger)
      drawMeasure(pen, h)
      drawPiece(pen, parts.far)
    })
    drawPiece(pen, TROLLEY)
    for (const dx of [-0.22, 0.22]) pen.chain([[signSide + dx, BEAM.high + 0.05], [signSide + dx, BEAM.low - 0.12]], 0, 0.045)
    drawSign(pen, signSide, BEAM.low - 0.09, ['высота', `${number(h)} м`], { seed: 9, size: 0.22 })
  })
}
// The near wall of the bucket is drawn over the box.
export const drawBucket = (pen, { q: { h, x } }, dip) => pen.frame(x, -dip, 0, () => drawPiece(pen, partsFor(h).bucket))
// The wire goes from the hanging lath along the beam and down the far post to the pin of the bridge.
export function drawWire(pen, { q: { x } }, dip, high, pin) {
  const y = BEAM.high + 0.47
  pen.line([[x, y - dip], [x + 0.12, y + 0.04], [pin, y + 0.04], [pin, high]], 0.011)
  for (const at of [x + 0.12, pin + 0.04]) pen.wheel(at, y, 0.045, dip * 14, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.line([[x + 0.12, BEAM.high + 0.1], [x + 0.12, y]], 0.02)
  pen.line([[FAR, y], [pin + 0.04, y]], 0.022)
}
