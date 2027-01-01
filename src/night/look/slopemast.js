import { number } from '../lessons.js'
import { SLOPE } from '../slope.js'
import { SOFT } from '../tasks/slope.js'
import { clamp, smooth } from './ease.js'
import { PAINT, drawSign } from './sign.js'
import { rect } from './shapes.js'
import { grain, hewn, part, stamp, stone } from './tackle.js'

// The mast on which the slope hangs, the gallows over the way of the cabin and the stop at its top.
const { topX, floor, liftX, rise } = SLOPE
export const BEAM = floor + rise + 3.5
// The shoes of the cabin slide on a rod beside the mast and on a post at the edge of the upper bank.
const GUIDE = topX + 0.2, POLE = topX + 2.085
const TIMBERS = [hewn([topX - 0.105, 1.5], [topX - 0.105, BEAM + 0.02], 0.08, 0.072, 2), hewn([topX + 0.115, 1.5], [topX + 0.115, BEAM + 0.02], 0.072, 0.068, 8)]
const MAST = part(({ shape, rod, line }) => {
  TIMBERS.forEach(shape)
  line(...grain([topX - 0.105, 1.95], [topX - 0.105, BEAM], 0.07, 3), ...grain([topX + 0.115, 1.95], [topX + 0.115, BEAM], 0.06, 9))
  rod([[topX + 0.12, BEAM - 0.95], [topX + 0.75, BEAM + 0.02]], 0.06)
  shape(stone(topX + 0.02, floor + 0.01, 0.3, 0.14, 3))
})
const STOP = { y: floor + rise + 2.09, w: 0.09, reach: 0.38, springs: [liftX - 0.52, liftX + 0.52], ends: [topX + 0.115, POLE] }
// The irons that hold the two timbers together.
const BANDS = part(({ shape, rod, line, rivets }) => {
  for (const y of [floor + 0.25, floor + 1.7, floor + 5.75]) {
    shape(rect(topX - 0.155, y - 0.045, topX + 0.16, y + 0.045))
    line([[topX - 0.15, y - 0.045], [topX + 0.155, y - 0.045]], [[topX - 0.15, y + 0.045], [topX + 0.155, y + 0.045]])
    rivets([[topX - 0.105, y], [topX + 0.115, y]], 0.012)
    if (y < STOP.y) shape(rect(topX + 0.15, y - 0.014, GUIDE + 0.009, y + 0.014))
  }
  rod([[GUIDE, floor], [GUIDE, STOP.y]], 0.018)
})
const BAR = hewn([topX - 0.62, BEAM + 0.085], [POLE + 0.36, BEAM + 0.085], 0.17, 0.155, 5)
const GALLOWS = part(({ shape, rod, line, rivets }) => {
  shape(BAR)
  // The gap between the post and the worn wall behind it is packed with earth.
  shape(rect(POLE, floor - 0.12, POLE + 0.08, floor + rise - 0.05))
  line(...grain([topX - 0.6, BEAM + 0.085], [POLE + 0.3, BEAM + 0.085], 0.15, 4))
  shape(hewn([POLE, 1.7], [POLE, BEAM + 0.02], 0.084, 0.07, 6))
  rod([[POLE, BEAM - 0.6], [POLE - 0.4, BEAM + 0.02]], 0.045)
  for (const x of [topX, POLE]) {
    shape(rect(x - 0.05, BEAM - 0.05, x + 0.05, BEAM + 0.19))
    rivets([[x, BEAM + 0.04], [x, BEAM + 0.13]], 0.012)
  }
  for (const x of [topX + 0.17, liftX - 0.16]) {
    const y = BEAM - 0.3
    shape([[x - 0.03, y - 0.03], [x + 0.03, y - 0.03], [x + 0.045, BEAM + 0.01], [x - 0.045, BEAM + 0.01]])
    rivets([[x, y]], 0.014)
  }
  // Pads on which the cabin stands.
  for (const x of [liftX - 0.65, liftX + 0.65]) shape(rect(x - 0.1, floor - 0.2, x + 0.1, floor - SLOPE.h))
})
export function drawMast(pen) {
  stamp(pen, GALLOWS)
  pen.edge([[topX - 0.6, BEAM + 0.17], [POLE + 0.35, BEAM + 0.165]], 0.012)
  stamp(pen, MAST)
  TIMBERS.forEach((points) => pen.rim(points, 0.012))
}
// The bracket is moved up and down the mast from night to night and wedged tight. In its fork the slope hangs on a pin.
const BRACKET = part(({ shape, line, rivets, disc, rod }) => {
  shape(rect(-0.165, -0.13, 0.17, 0.12))
  line([[-0.16, -0.12], [0.165, -0.12]], [[-0.16, 0.11], [0.165, 0.11]])
  rivets([[-0.13, 0.085], [-0.13, -0.095], [0.14, 0.085], [0.14, -0.095]], 0.012)
  shape([[-0.1, 0.1], [-0.075, 0.1], [-0.082, 0.2], [-0.106, 0.2]])
  // The arm for the board with the height.
  rod([[-0.12, 0.4], [-1.66, 0.4]], 0.03)
  rod([[-0.12, 0.17], [-0.62, 0.39]], 0.02)
  shape(rect(-0.15, 0.36, -0.06, 0.44))
  disc(0, 0.25, 0.03)
})
const SIGN = { x: -1.12, top: 0.4 }
// The height is painted on the mast from the floor up to the pin.
function drawMeasure(pen, high) {
  const x = topX - 0.105, w = 0.026
  for (const y of [floor + 0.02, high]) pen.line([[x - 0.055, y], [x + 0.055, y]], 0.02, PAINT)
  pen.line([[x, floor + 0.04], [x, high - 0.02]], 0.014, PAINT)
  for (const [y, way] of [[floor + 0.03, 1], [high - 0.012, -1]]) pen.line([[x - w, y + way * 0.09], [x, y], [x + w, y + way * 0.09]], 0.014, PAINT)
}
export function drawBracket(pen, { H }) {
  stamp(pen, BANDS)
  drawMeasure(pen, floor + H)
  pen.frame(topX, floor + H, 0, () => {
    stamp(pen, BRACKET)
    // The board stands on the arm, so on a small screen it grows upwards, away from the cart.
    const size = Math.max(0.24, 12 / pen.scale()), high = 2.31 * size
    drawSign(pen, SIGN.x, SIGN.top + high, ['высота', `${number(H)} м`], { seed: 12, size: 0.24 })
  })
}

// The bar of the stop in two halves, each drawn from the bolt that holds it; whole, they meet along the tear.
const TEAR = [[0.04, 0.5], [-0.05, 0.24], [0.03, 0.08], [-0.03, -0.14], [0.05, -0.3], [-0.01, -0.5]]
const HALVES = STOP.ends.map((end, i) => part(({ shape, line, rivets }) => {
  const outer = i ? 0.045 : -0.045, h = STOP.w / 2, middle = liftX - 0.1 - end
  shape([[outer, h], ...TEAR.map(([dx, k]) => [middle + dx - i * 0.01, k * STOP.w]), [outer, -h]])
  line(...grain([Math.min(outer, middle), 0], [Math.max(outer, middle), 0], 0.08, 5 + i))
  rivets([[0, 0]], 0.014)
}))
const CHIPS = [[-1.1, 1.6, 9], [-0.4, 2.3, -14], [0.5, 1.9, 11], [1.2, 1.2, -8], [0.1, 0.6, 16]]
// The springs give way under the cabin; a blow they cannot bear breaks the bar above them. `stopped` counts the seconds since.
export function drawStop(pen, { hit }, stopped, roof, shake) {
  const broken = stopped < Infinity && hit > SOFT, natural = STOP.y - STOP.w / 2 - STOP.reach, deep = 0.1 + Math.min(0.14, (hit ?? 0) * 0.04)
  const bent = broken ? deep * (1 - Math.exp(-11 * stopped) * Math.cos(17 * stopped)) : shake * 0.01
  const top = -STOP.w / 2, low = top - STOP.reach + (broken ? 0.05 : Math.max(0, roof - natural)), nut = low + STOP.reach + STOP.w + 0.03
  STOP.ends.forEach((end, i) => pen.frame(end, STOP.y, i ? -bent : bent, () => {
    const x = STOP.springs[i] - end
    stamp(pen, HALVES[i])
    pen.coil(x, top, x, low + 0.03, 0.06, 6, 0.018)
    pen.rect(x - 0.1, low, 0.2, 0.03)
    // The spindle of the spring comes out above the bar as far as the spring is pressed.
    pen.line([[x, low], [x, nut + 0.02]], 0.02)
    pen.rect(x - 0.035, nut, 0.07, 0.03)
  }))
  if (!broken) return
  for (const [vx, vy, spin] of CHIPS) {
    const x = liftX - 0.1 + vx * stopped, y = STOP.y + 0.1 + vy * stopped - 4.9 * stopped ** 2, c = Math.cos(spin * stopped) * 0.045, s = Math.sin(spin * stopped) * 0.045
    pen.line([[x - c, y - s], [x + c, y + s]], 0.014)
  }
}
// Two dogs spring out under the floor of the cabin once it has come to the top: whatever breaks above, it cannot fall back.
const DOG = part(({ shape, disc, ring }) => {
  shape([[0, -0.024], [0.17, 0.004], [0.185, 0.03], [0.15, 0.04], [0, 0.026]])
  disc(0, 0, 0.034)
  ring(0, 0, 0.012)
})
export function drawDogs(pen, out) {
  const y = floor + rise - SLOPE.h - 0.045
  for (const [x, side] of [[GUIDE - 0.045, 1], [POLE - 0.0, -1]]) pen.flipped(x, y, side, () => {
    pen.frame(0, 0, -1.25 * (1 - smooth(clamp(out))), () => stamp(pen, DOG))
  })
}
