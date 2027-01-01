import { number } from '../lessons.js'
import { SLOPE, slopeLength } from '../slope.js'
import { slope as TASK } from '../tasks/slope.js'
import { drawPlate } from './plate.js'
import { rect } from './shapes.js'
import { grain, hewn, part, stamp, stone } from './tackle.js'
import { drawToothRail } from './toothrail.js'

// The slope and what moves on it. It is drawn along itself: the running surface is y = 0, the pin on the post x = 0, and it goes down to
// the left. Three beams slide in one another, so that it is as long as the night and the shoe want it.
const { topX, floor } = SLOPE
const LONG = 3.42
const beam = (low, seed, collar) => part(({ shape, line, rivets }) => {
  shape([[-LONG, 0], [-LONG, -low * 0.72], [-LONG + 0.3, -low], [-0.36, -low], [0, -low * 0.8], [0, 0]])
  line([[-LONG + 0.08, -0.024], [-0.1, -0.024]], ...grain([-LONG + 0.2, -low * 0.6], [-0.3, -low * 0.6], low * 0.6, seed))
  // The iron collar at the lower end holds the next beam.
  shape(rect(-LONG + 0.02, -low - 0.028, -LONG + 0.09, 0))
  line([[-LONG + 0.026, -low - 0.02], [-LONG + 0.026, -0.01]], [[-LONG + 0.084, -low - 0.02], [-LONG + 0.084, -0.01]])
  rivets([[-LONG + 0.055, -low], [-LONG + 0.055, -0.045]], collar)
})
const UPPER = beam(0.16, 7, 0.009), MIDDLE = beam(0.125, 9, 0.008), LOWER = beam(0.09, 11, 0.007)
// The iron strap that hangs the slope on its pin.
const EYE = part(({ rod, disc, ring, rivets }) => {
  rod([[-0.62, -0.07], [-0.14, -0.05], [0, 0]], 0.056)
  disc(0, 0, 0.07)
  ring(0, 0, 0.03)
  ring(0, 0, 0.056)
  rivets([[-0.55, -0.07], [-0.4, -0.063], [-0.25, -0.056]])
})
// A cup at the lower end takes the last beam; it turns on the pin of the shoe.
const CUP = part(({ shape, line, rivets }) => {
  shape([[-0.02, -0.03], [0.08, -0.115], [0.3, -0.115], [0.3, 0.012], [0.09, 0.012], [0.01, 0.002]])
  line([[0.1, 0.002], [0.29, 0.002]], [[0.1, -0.102], [0.29, -0.102]])
  rivets([[0.14, -0.05], [0.25, -0.05]])
})
export function drawBoom(pen, lift, angle) {
  const long = slopeLength(lift), head = floor + lift.q.H
  pen.frame(topX, head, angle, () => {
    pen.frame(-long + LONG, 0, 0, () => stamp(pen, LOWER))
    pen.frame(-(long - LONG) / 2, 0, 0, () => stamp(pen, MIDDLE))
    stamp(pen, UPPER)
    stamp(pen, EYE)
    pen.edge([[-long + 0.3, -0.004], [-0.1, -0.004]], 0.014)
    pen.frame(-long, 0, 0, () => stamp(pen, CUP))
  })
}

// The shoe is a sledge with a heavy block on its outer end, clear of the cart, and a bar to hold it by.
const SLEDGE = part(({ shape, rod, line, disc, ring, rivets }) => {
  shape([[-0.88, 0.02], [-0.85, 0], [0.09, 0], [0.13, 0.03], [0.09, 0.05], [-0.84, 0.066]])
  const low = hewn([-0.82, 0.145], [-0.39, 0.145], 0.165, 0.16, 21), top = hewn([-0.785, 0.3], [-0.42, 0.3], 0.15, 0.145, 23)
  shape(low)
  shape(top)
  line(...grain([-0.8, 0.145], [-0.4, 0.145], 0.12, 22), ...grain([-0.77, 0.3], [-0.43, 0.3], 0.1, 24), [[-0.8, 0.225], [-0.42, 0.226]])
  for (const x of [-0.72, -0.49]) {
    shape(rect(x - 0.022, 0.04, x + 0.022, 0.386))
    rivets([[x, 0.09], [x, 0.36]], 0.008)
  }
  // The cheeks of the pin on which the slope turns, and the strut that holds them against the block.
  shape([[-0.17, 0.05], [-0.17, 0.1], [-0.06, 0.1], [0.05, 0.05]])
  rod([[-0.38, 0.2], [-0.14, 0.07]], 0.026)
  disc(0, 0.035, 0.05)
  ring(0, 0.035, 0.036)
  rod([[-0.8, 0.12], [-0.885, 0.3], [-0.885, 0.52]], 0.026)
  rod([[-0.91, 0.515], [-0.82, 0.515]], 0.034)
  // The dog that drops between the teeth of the rail.
  shape([[-0.22, 0.03], [-0.18, 0.03], [-0.192, -0.03], [-0.208, -0.03]])
})
export const footGrip = ({ lift }) => ({ x: topX - lift.foot - 0.885, y: floor + 0.45 })
export function drawFoot(pen, lift) {
  const { from, to, step } = TASK.dial
  drawToothRail(pen, topX, floor, { from: -to(lift.q), to: -from, step })
  pen.frame(topX - lift.foot, floor, 0, () => {
    stamp(pen, SLEDGE)
    pen.edge([[-0.78, 0.374], [-0.42, 0.372]], 0.012)
  })
}

const WHEEL = 0.09, AXLES = [-0.17, 0.17]
// The more kilograms are painted on it, the more stones lie in the cart.
const CARGO = [
  stone(-0.17, 0.47, 0.25, 0.22, 1), stone(0.09, 0.45, 0.25, 0.2, 2), stone(-0.03, 0.55, 0.21, 0.17, 6), stone(0.23, 0.43, 0.16, 0.15, 3),
  stone(-0.28, 0.5, 0.16, 0.15, 5), stone(0.12, 0.58, 0.2, 0.16, 4), stone(-0.17, 0.61, 0.2, 0.16, 8), stone(-0.02, 0.68, 0.22, 0.15, 9),
]
const stonesOf = ({ M }) => 2 + Math.round((M - 60) / 20)
const HULL = [[-0.29, 0.16], [0.26, 0.16], [0.33, 0.41], [0.3, 0.42], [-0.35, 0.45], [-0.37, 0.44]]
const LOADS = CARGO.map((_, i) => part(({ shape, line }) => {
  CARGO.slice(0, i + 1).forEach(shape)
  line(...[[[-0.24, 0.55], [-0.18, 0.49]], [[0.04, 0.52], [0.1, 0.48]], [[-0.08, 0.6], [-0.03, 0.55]]].slice(0, i + 1))
}))
const BODY = part(({ shape, line, rivets }) => {
  shape(HULL)
  shape([[-0.35, 0.11], [0.33, 0.11], [0.33, 0.165], [-0.35, 0.165]])
  line([[-0.33, 0.385], [0.3, 0.36]], [[-0.31, 0.26], [0.27, 0.25]], [[-0.31, 0.165], [0.3, 0.165]])
  for (const [x, lean] of [[-0.26, -0.05], [0.22, 0.045]]) {
    line([[x - 0.02, 0.18], [x - 0.02 + lean, 0.43]], [[x + 0.02, 0.18], [x + 0.02 + lean, 0.42]])
    rivets([[x + lean * 0.2, 0.21], [x + lean * 0.85, 0.385]])
  }
})
// How high the letters on the cart are, in metres.
const PAINT = 0.17
// Where the rope of the cabin and that of the windlass hold the cart, behind its boards.
export const HITCH = [0, 0.13], BACK = [-0.08, 0.4]
// `travel` is how far the cart has rolled from where it waits.
export function drawCart(pen, { q }, [x, y], angle, travel) {
  pen.frame(x, y, angle, () => {
    for (const at of AXLES) pen.wheel(at, WHEEL, WHEEL + 0.018, travel / WHEEL, { spokes: 4, rim: 0.3 })
    const count = Math.max(1, Math.min(CARGO.length, stonesOf(q)))
    stamp(pen, LOADS[count - 1])
    stamp(pen, BODY)
    for (const points of [...CARGO.slice(0, count), HULL]) pen.rim(points, 0.012)
    // The plate hangs on a nail, so it can be read on any slope.
    pen.frame(0, 0.38, -angle, () => {
      const size = Math.max(PAINT, 11 / pen.scale())
      pen.line([[-0.12, -0.05], [0, 0], [0.12, -0.05]], 0.01)
      drawPlate(pen, 0, -0.15, `${number(q.M)} кг`, { half: size * 1.95, high: size * 1.3, size })
      pen.bolts([[0, 0]], 0.013)
    })
  })
}
