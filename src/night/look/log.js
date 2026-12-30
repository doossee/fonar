import { TAU } from '../units.js'
import { LOG } from '../world.js'
import { INK, random } from './parts.js'
import { flowing } from './craft.js'
import { pathOf } from './shapes.js'

// A trunk that a storm broke off on the right and people sawed through on the left. Its top is flat enough to stand on.
const HALF = LOG.w / 2
const FACE = { x: -HALF + 0.058, y: 0.192, rx: 0.062, ry: 0.186 }
const KNOTS = [[-0.24, 0.165, 0.052], [0.27, 0.262, 0.036]]
const oval = (x, y, rx, ry, from = 0, to = TAU, steps = 22) =>
  Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps).map((a) => [x + Math.cos(a) * rx, y + Math.sin(a) * ry])

// Cushions of moss make the upper edge soft: middle, half width, height.
const CUSHIONS = [[-0.42, 0.12, 0.011], [-0.2, 0.07, 0.007], [0.12, 0.15, 0.012], [0.36, 0.06, 0.006]]
const topAt = (x) => 0.396 + 0.003 * Math.sin(x * 17) + CUSHIONS.reduce((sum, [at, half, high]) => sum + high * Math.max(0, 1 - ((x - at) / half) ** 2), 0)
const TOP = [[-HALF + 0.062, 0.376], [-HALF + 0.105, 0.38], [-HALF + 0.118, 0.394], ...Array.from({ length: 41 }, (_, i) => -0.61 + i * 0.03).map((x) => [x, topAt(x)])]
// Wood breaks across the grain in short steps and tears along it into long blades.
const TORN = [
  [0.7, 0.397], [0.775, 0.391], [0.815, 0.383], [0.79, 0.377], [0.852, 0.363], [0.77, 0.358], [0.735, 0.353], [0.731, 0.34], [0.701, 0.337], [0.697, 0.321],
  [0.72, 0.317], [0.688, 0.309], [0.66, 0.306], [0.654, 0.283], [0.692, 0.278], [0.65, 0.268], [0.633, 0.262], [0.629, 0.243], [0.7, 0.237], [0.81, 0.222],
  [0.905, 0.2], [0.82, 0.199], [0.765, 0.193], [0.8, 0.183], [0.735, 0.178], [0.703, 0.173], [0.699, 0.15], [0.668, 0.147], [0.663, 0.131], [0.707, 0.124],
  [0.66, 0.117], [0.645, 0.11], [0.65, 0.09], [0.71, 0.084], [0.79, 0.07], [0.845, 0.05], [0.765, 0.052], [0.72, 0.046], [0.727, 0.02], [0.74, -0.03],
]
const FRAYS = [
  [[0.69, 0.33], [0.735, 0.334], [0.772, 0.327], [0.79, 0.312]], [[0.64, 0.296], [0.69, 0.291], [0.728, 0.297]],
  [[0.62, 0.252], [0.672, 0.257], [0.71, 0.25], [0.732, 0.236]], [[0.76, 0.19], [0.83, 0.18], [0.872, 0.183]],
  [[0.69, 0.16], [0.742, 0.158], [0.776, 0.146], [0.788, 0.13]], [[0.64, 0.1], [0.69, 0.104], [0.722, 0.099]],
]
const TRUNK = [...oval(FACE.x, FACE.y, FACE.rx, FACE.ry, Math.PI * 1.5, Math.PI * 0.55, 14), ...TOP, ...TORN]
// A branch that broke off with the trunk, and what grows on the wood.
const STUB = [
  [0.46, 0.38], [0.5, 0.412], [0.545, 0.465], [0.585, 0.532], [0.594, 0.578], [0.61, 0.55],
  [0.632, 0.571], [0.634, 0.527], [0.606, 0.462], [0.588, 0.418], [0.62, 0.38],
]
const SHELVES = [[0.258, 0.074, 0.036], [0.208, 0.05, 0.027], [0.09, 0.062, 0.032]].map(([y, w, t]) =>
  [[-HALF + 0.03, y - 0.012], [-HALF - w * 0.55, y - 0.004], ...oval(-HALF + 0.012, y, w + 0.012, t, Math.PI, Math.PI / 2, 8), [-HALF + 0.03, y + t]])
const mushroom = ([x, h, w, lean]) => {
  const head = x + lean, bend = x + lean * 0.4, high = 0.4 + h
  return [
    [[x - 0.007, 0.39], [x + 0.008, 0.39], [bend + 0.005, 0.4 + h * 0.5], [head + 0.005, high + 0.002], [head - 0.005, high + 0.002], [bend - 0.005, 0.4 + h * 0.5]],
    [...oval(head, high, w, w * 0.78, 0, Math.PI, 10), [head - w * 0.5, high - w * 0.14], [head + w * 0.5, high - w * 0.14]],
  ]
}
const MUSHROOMS = [[0.335, 0.046, 0.024, -0.008], [0.372, 0.074, 0.031, 0.007], [0.414, 0.032, 0.018, 0.009]]

// The bark runs along the trunk, closer together towards its edges, and flows round the knots.
const aside = (x, row) => KNOTS.reduce((sum, [kx, ky, r]) => {
  const far = Math.max(0, r * 1.45 - Math.abs(row - ky) * 0.8)
  return sum + Math.exp(-(((x - kx) / (r * 1.7)) ** 2)) * Math.sign(row - ky) * far
}, 0)
const BARK = (() => {
  const next = random(23), lines = []
  for (const turn of [-1.22, -0.9, -0.58, -0.27, 0.05, 0.36, 0.68, 0.98, 1.24])
    for (let x = -0.58 + next() * 0.12; x < 0.6;) {
      const row = 0.198 + 0.188 * Math.sin(turn), to = Math.min(0.66, x + 0.14 + next() * 0.5), line = [], bow = (next() - 0.5) * 0.02
      for (const from = x; x < to; x += 0.04) {
        line.push([x, row + aside(x, row) + bow * Math.sin(((x - from) / (to - from)) * Math.PI) + (next() - 0.5) * 0.006])
      }
      if (line.length > 2) lines.push(line)
      x += 0.04 + next() * 0.1
    }
  return lines
})()
const RINGS = [0.88, 0.7, 0.53, 0.35, 0.17].map((k, i) => oval(FACE.x + i * 0.0015, FACE.y - i * 0.004, FACE.rx * k, FACE.ry * k * (1 - (i % 2) * 0.03)))
const KNOT_RINGS = KNOTS.flatMap(([x, y, r]) => [1, 0.62, 0.25].map((k) => oval(x, y, r * k * 1.3, r * k, 0.4, 0.4 + TAU, 14)))
const CRACKS = [[[-0.69, 0.176], [-0.678, 0.25], [-0.672, 0.33]], [[-0.69, 0.176], [-0.705, 0.12], [-0.71, 0.07]]]
const BARK_EDGE = oval(FACE.x + 0.012, FACE.y, FACE.rx, FACE.ry, -1.35, 1.35, 12)
const FIBRES = [
  [0.6, 0.383, 0.8, 0.369], [0.59, 0.345, 0.72, 0.346], [0.58, 0.295, 0.65, 0.294], [0.6, 0.224, 0.85, 0.207],
  [0.62, 0.206, 0.75, 0.2], [0.6, 0.161, 0.69, 0.161], [0.59, 0.072, 0.8, 0.059],
].map(([x, y, x2, y2]) => [[x, y], [(x + x2) / 2, (y + y2) / 2 + 0.004], [x2, y2]])
// Hair-thin things: frayed fibres, the fringe of the moss, and stalks with capsules that stand on it.
const HAIR = (() => {
  const next = random(41), fringe = [], capsules = []
  for (const [at, half, high] of CUSHIONS)
    for (let x = at - half * 0.9, i = 0; x < at + half * 0.9; x += 0.005 + next() * 0.004, i++) {
      const y = topAt(x), lean = (next() - 0.5) * 0.012
      if (i % 9 !== 4) fringe.push([[x, y - 0.006], [x + lean * 0.5, y + 0.002 + high * 0.4 * next()]])
      else {
        const long = 0.018 + next() * 0.014
        fringe.push([[x, y - 0.006], [x + lean * 0.4, y + long * 0.7], [x + lean * 1.4, y + long]])
        capsules.push([[x + lean * 1.4, y + long], [x + lean * 2.2, y + long + 0.003]])
      }
    }
  return { fringe: pathOf([...fringe, ...FRAYS]), capsules: pathOf(capsules) }
})()
const SOLID = pathOf([TRUNK, STUB, ...SHELVES, ...MUSHROOMS.flatMap(mushroom)], true)
const LINES = flowing([...BARK, ...RINGS, ...KNOT_RINGS, ...CRACKS, BARK_EDGE, ...FIBRES, [[0.53, 0.42], [0.575, 0.48], [0.603, 0.54]]])

export function drawLog(pen) {
  if (!pen.sees(LOG.x - HALF, LOG.x + HALF)) return
  pen.frame(LOG.x, 0, 0, () => {
    const { g } = pen
    g.fillStyle = g.strokeStyle = INK
    g.fill(SOLID)
    g.lineWidth = 0.003
    g.stroke(HAIR.fringe)
    g.lineCap = 'round'
    g.lineWidth = 0.007
    g.stroke(HAIR.capsules)
    g.lineCap = 'butt'
    pen.tracePath(LINES, 0.007)
    pen.rim(TRUNK, 0.013)
    pen.rim(STUB, 0.01)
    pen.edge(TOP, 0.009)
  })
}
