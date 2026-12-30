import { heel } from './bough.js'
import { mix } from './ease.js'
import { along, curve, steps } from './lines.js'
import { cushion, tufts } from './moss.js'
import { crownWith, limb, twigsOf } from './oakcrown.js'
import { tube } from './outline.js'
import { random, rough } from './parts.js'
import { pathOf } from './shapes.js'

// All of the old oak that stands still: it stands on the cliff behind the path, and one bough of it hangs over the shaft.
const GROUND = 4.9
// The left and the right side of the trunk at every height; burls stand out of it.
const TRUNK = [
  [4.6, 162.84, 164.42], [4.95, 162.9, 164.34], [5.2, 162.96, 164.26], [5.5, 163.03, 164.17], [6, 163.07, 164.1], [6.5, 163.03, 164.08],
  [7, 163.02, 164.14], [7.6, 163.05, 164.18], [8.4, 162.96, 164.25], [9.2, 163, 164.15], [10, 163.12, 164.03], [10.7, 163.2, 163.95],
]
const BURLS = [
  { y: 5.62, side: 0, out: 0.055, long: 0.12 }, { y: 5.98, side: 1, out: 0.1, long: 0.17 }, { y: 6.22, side: 1, out: 0.05, long: 0.1 },
  { y: 8.1, side: 0, out: 0.05, long: 0.14 },
]
export const sideAt = (at, side) => {
  const burl = BURLS.reduce((sum, { y, side: of, out, long }) => sum + (of === side ? out * Math.exp(-(((at - y) / long) ** 2)) : 0), 0)
  return along(TRUNK, at)[side] + (side ? burl : -burl) + rough(at * 1.9 + side * 7, 3) * 0.02
}
const [LEFT, RIGHT] = [0, 1].map((side) => steps(4.6, 10.7, 180).map((y) => [sideAt(y, side), y]))
const FORK = [163.58, 10.5], BOLE = [...LEFT, FORK, ...[...RIGHT].reverse()]

// The land in front hides what is under the ground. Under the first root the rain has washed out a gap, the second one goes over
// the edge of the cliff.
export const ROOTS = [
  [[163.3, 5.75, 0.2], [162.98, 5.42, 0.15], [162.72, 5.24, 0.105], [162.47, 5.14, 0.075], [162.22, 5.02, 0.06], [162.02, 4.9, 0.05], [161.86, 4.76, 0.04]],
  [
    [163.9, 5.65, 0.19], [164.2, 5.32, 0.14], [164.42, 5.14, 0.1], [164.66, 5.04, 0.075], [164.86, 4.98, 0.06], [164.99, 4.9, 0.05],
    [165.05, 4.72, 0.04], [165.05, 4.5, 0.032], [165.08, 4.3, 0.022], [165.06, 4.12, 0.006],
  ],
  [[163.25, 5.5, 0.18], [163.03, 5.2, 0.14], [162.88, 4.98, 0.11], [162.78, 4.76, 0.09]],
  [[163.95, 5.45, 0.17], [164.17, 5.12, 0.13], [164.3, 4.93, 0.1], [164.4, 4.74, 0.08]],
].map(limb)
const BRANCH = limb([
  [163.75, 6.75, 0.2], [164.2, 7.25, 0.19], [164.62, 7.5, 0.15], [165.1, 7.62, 0.125], [165.55, 7.9, 0.1], [165.95, 8.4, 0.07], [166.5, 8.8, 0.04],
  [167.1, 9.4, 0.012],
])

// Where the bough leaves the trunk, wood fills the corners over and under it. Four points give the curve of a corner, from the trunk
// outwards; `CORES` are the curves up to which the trunk turns into the bough inside.
const TURN = 26
const CORNERS = [
  [[sideAt(7.85, 0), 7.85], [162.99, 7.3], [162.86, 7.04], heel.over],
  [[sideAt(5.95, 0), 5.95], [163.05, 6.42], [162.92, 6.64], heel.under],
].map((points) => curve(points, TURN))
const CORES = [
  [[163.46, 8.15], [163.44, 7.3], [163.2, 7.02], [162.66, 6.76]],
  [[163.5, 5.8], [163.48, 6.55], [163.2, 6.83], [162.64, 6.68]],
].map((points) => curve(points, TURN))
// A line from the trunk into the bough. `deep` tells how far inside of the corner it is on its way from 0 to 1: 0 is the edge of the
// wood, 1 is the core.
export const runAt = (corner, deep) => CORNERS[corner].map(([x, y], i) => {
  const [cx, cy] = CORES[corner][i], share = deep(i / TURN)
  return [mix(x, cx, share), mix(y, cy, share)]
})
const [OVER, UNDER] = CORNERS, INSIDE = [[162.68, 6.7], [163.5, 6.9]]

export const WOOD = pathOf([
  BOLE.filter(([, y]) => y < 8.6), [...OVER, ...INSIDE], [...UNDER, ...INSIDE], ...ROOTS.map(tube), tube(BRANCH), ...twigsOf(BRANCH),
], true)
export const CROWN = crownWith(BOLE)

// The upper side of a limb.
const back = (line) => line.slice(1).map(([x, y, r], i) => {
  const [ax, ay] = line[i], d = Math.hypot(x - ax, y - ay) || 1, up = ((x < ax ? -1 : 1) * (r - 0.006)) / d
  return [x - (y - ay) * up, y + (x - ax) * up]
})
const TOPS = ROOTS.map(back), next = random(52)
// Cushions of moss on the roots: [root, place, half of the length].
export const MOSS = pathOf([[0, 13, 2.6], [0, 19.5, 1.8], [0, 26, 1.6], [1, 16, 2.4]].flatMap(([root, at, half]) =>
  tufts(cushion(at, half, 26, next), (place) => along(TOPS[root].map((point, i) => [i, ...point]), place))))
// Blades of grass between the roots: [x, height, how far it leans].
export const GRASS = pathOf([
  [161.97, 0.13, -0.05], [162, 0.2, 0.03], [162.06, 0.11, 0.06], [162.62, 0.12, -0.07], [162.66, 0.17, -0.03], [162.71, 0.09, 0.02],
  [164.52, 0.16, 0.05], [164.56, 0.1, -0.03], [164.6, 0.2, 0.08],
].map(([x, high, lean]) => {
  const bent = x + lean * 0.3, low = GROUND - 0.1
  return [[x - 0.008, low], [bent - 0.006, GROUND + high * 0.6], [x + lean, GROUND + high], [bent + 0.005, GROUND + high * 0.55], [x + 0.009, low]]
}), true)

// The light on the edges comes up a root, goes on along the trunk where the root leaves it, and round the corners on to the bough.
const upRoot = (side, last) => {
  const line = TOPS[side], out = line.findIndex(([x, y]) => (side ? x > sideAt(y, 1) : x < sideAt(y, 0)))
  return line.slice(out - 1, last).reverse()
}
const UP = [upRoot(0, 34), upRoot(1, 30)], [LEFT_FOOT, RIGHT_FOOT] = UP.map((line) => line.at(-1)[1])
const between = (line, low, high, by) => line.filter(([, y]) => y > low && y < high).map(([x, y]) => [x + by, y])
export const EDGES = pathOf([
  [...UP[0], ...between(LEFT, LEFT_FOOT, 5.95, 0.007), ...UNDER.slice(0, 16).map(([x, y]) => [x + 0.007, y])],
  [...between(LEFT, 7.85, 9.4, 0.007).reverse(), ...OVER.map(([x, y], i) => [x + 0.007 * (1 - i / TURN), y - (0.006 * i) / TURN])],
  [...UP[1], ...between(RIGHT, RIGHT_FOOT, 6.9, -0.007)], between(RIGHT, 7.55, 9.2, -0.007), back(BRANCH).slice(10, 40),
])
