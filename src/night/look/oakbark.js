import { TAU } from '../units.js'
import { flowing } from './craft.js'
import { mix } from './ease.js'
import { broken, passing, steps } from './lines.js'
import { ROOTS, runAt, sideAt } from './oakwood.js'
import { random, rough } from './parts.js'
import { arc } from './shapes.js'

// The bark of the oak: furrows run up the trunk, split and join again, and part round the knots.
const next = random(163)
const KNOTS = [{ x: 163.42, y: 5.86, r: 0.075 }, { x: 163.82, y: 6.62, r: 0.095 }]
// A furrow goes round a knot on the side where it comes.
const around = (line) => KNOTS.reduce((points, { x, y, r }) => {
  const [level] = points.reduce((best, point) => (Math.abs(point[1] - y) < Math.abs(best[1] - y) ? point : best)), side = level < x ? -1 : 1
  return points.map(([px, py]) => [px + side * r * 1.1 * Math.exp((((px - x) / r) ** 2 + ((py - y) / (r * 2.1)) ** 2) * -0.5), py])
}, line)
const inKnot = ([x, y]) => KNOTS.some((knot) => ((x - knot.x) / knot.r) ** 2 + ((y - knot.y) / (knot.r * 1.6)) ** 2 < 1)
// There the trunk turns into the bough. The furrows end unevenly before it.
const atJoint = ([x, y]) => x < 163.47 + rough(y * 4, 3) * 0.08 && y > 5.8 + rough(x * 25, 2) * 0.13 && y < 7.8 + (x - 163) * 0.5 + rough(x * 25, 9) * 0.13
// `wide` is how far a furrow swings to its neighbours, `high` how many times in a metre. All of them end at different heights, and
// nearer to the roots there are none: there it is dark.
const furrows = (count, wide, high, long, gap) => steps(wide - 1.36, 1.36 - wide, count).flatMap((turn, k) => {
  const low = 5.12 + 0.3 * (turn / 1.34) ** 2 + next() * 0.25, top = 8.6 + next() * 1.1
  const line = around(steps(low, top, 110).map((y) => {
    const a = turn + wide * Math.sin(y * high * TAU + k * Math.PI + rough(y * 0.8, k) * 1.6) + rough(y * 3.1, k * 1.7) * 0.03
    return [mix(sideAt(y, 0), sideAt(y, 1), 0.5 + 0.5 * Math.sin(a)), y]
  }))
  return passing(line, (point) => !atJoint(point) && !inKnot(point)).flatMap((piece) => broken(piece, long, gap, next))
})
// In the corners over and under the bough the furrows turn from the trunk into it.
const turns = (shares) => [0, 1].flatMap((corner) => shares.flatMap((share) => {
  const line = runAt(corner, (t) => share + rough(t * 5, share * 40) * 0.05 + 0.03 * Math.sin(t * 11 + share * 9))
  return passing(line.slice(Math.floor(next() * 4), 27 - Math.floor(next() * 6)), (point) => !inKnot(point))
}))
const rings = ({ x, y, r }) => [0.42, 0.74, 1.04].map((k, i) => arc(0, 0, 1, i * 2.1, i * 2.1 + 4.6 + next(), 16).map(([a, b]) => {
  const wide = r * k * (1 + rough(a * 1.3 + b, i + x) * 0.09)
  return [x + a * wide, y + b * wide * 1.55]
}))
// A few lines go down along the roots.
const VEINS = ROOTS.slice(0, 2).flatMap((root) => [-0.4, 0.3].map((side, k) => root.slice(6 - k, 20 + k * 5).map(([x, y, r], i, line) => {
  const [bx, by] = line[Math.min(line.length - 1, i + 1)], [ax, ay] = line[Math.max(0, i - 1)], d = Math.hypot(bx - ax, by - ay)
  return [x - ((by - ay) / d) * r * side, y + ((bx - ax) / d) * r * side]
})))
export const FINE = flowing([...furrows(25, 0.02, 1.1, 7, 8), ...turns([0.2, 0.38, 0.57, 0.78]).flatMap((line) => broken(line, 5, 4, next))])
export const DEEP = flowing([...furrows(11, 0.11, 1.25, 15, 3), ...turns([0.1, 0.29, 0.48, 0.7, 0.92]), ...VEINS, ...KNOTS.flatMap(rings)])
