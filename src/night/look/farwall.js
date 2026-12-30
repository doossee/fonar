import { STAR } from '../star.js'
import { shape } from './brush.js'
import { mix, smooth } from './ease.js'
import { canvas, soften, tapered } from './forest.js'
import { along, steps } from './lines.js'
import { random, rough } from './parts.js'

// The far side of the pit of the star, painted as one sees it from right before the star. The blow has bent the layers of rock up
// and broken them, so they go down to both sides. Metres to the side of the star; y goes down from the edge.
export const FAR = { r: STAR.wall + 0.28, above: 0.6, deep: 4.2, sharp: 84 }
const dark = (a) => `rgba(34,40,39,${a})`
const pale = (a) => `rgba(228,235,232,${a})`
// The mist lies thickest right behind the star and deep down: there hardly anything is left of the rock.
const seen = (x, y = 0) => mix(0.24, 1.3, smooth((Math.abs(x) - 1.4) / 3)) * (1 - smooth((y - 0.7) / 2.7))
// The way to the star along the wall.
const inwards = (x) => (x > 0 ? -1 : 1)

// How high the edge is: long slopes, and breaks where a slab has gone down.
const EDGE = [
  [-5.4, 0.03], [-4.98, 0.06], [-4.62, 0.02], [-4.4, -0.11], [-4.22, -0.05], [-3.75, 0.07], [-3.3, 0.05], [-3.02, -0.07],
  [-2.6, -0.02], [-1.95, 0.05], [-1.3, 0], [-0.4, -0.04], [0.6, -0.02], [1.5, 0.02], [2.25, 0.08], [2.62, 0.04],
  [2.86, -0.12], [3.12, -0.1], [3.7, 0.04], [4.2, 0.09], [4.5, -0.02], [4.8, -0.06], [5.4, 0.05],
]
export const edgeAt = (x) => along(EDGE, x)[0] + rough(x * 3.7, 4) * 0.012

const bed = (level, x) => level + 0.52 * (Math.abs(x) / FAR.r) ** 2.1 * (0.7 + level * 0.2) + rough(x * 0.8, level * 7) * 0.05 + rough(x * 3.3, level * 5) * 0.014
// Slabs that stand out of the wall: the level of the bed, from where to where, the tilt of the slab, how deep its shadow is and
// at which part of it the shadow is the deepest.
const SLABS = [
  [0.2, -5.1, -4.05, 0.05, 0.13, 0.7], [0.3, -3.9, -2.2, -0.03, 0.17, 0.25], [0.24, 1.9, 2.8, 0.06, 0.1, 0.6], [0.28, 3.1, 4.7, 0.02, 0.19, 0.72],
  [0.5, -4.6, -3.1, 0.06, 0.2, 0.3], [0.56, -1.9, -0.5, 0.02, 0.12, 0.6], [0.52, 0.7, 2.5, -0.02, 0.13, 0.35], [0.58, 3.9, 5.1, 0.07, 0.2, 0.4],
  [0.9, -5.1, -3.9, -0.05, 0.24, 0.6], [0.86, -3.3, -1.3, -0.02, 0.2, 0.7], [0.95, 1.7, 3.7, 0.04, 0.25, 0.3], [1.3, -4.4, -2.5, 0.05, 0.26, 0.35],
  [1.36, 2.9, 4.9, 0.03, 0.28, 0.66], [1.42, -0.9, 1, 0, 0.14, 0.5], [1.82, -5, -3.4, 0.02, 0.28, 0.5], [1.9, 1.6, 3.4, -0.03, 0.24, 0.6],
]
function slab(g, [level, from, to, tilt, deep, heavy]) {
  const middle = (from + to) / 2, count = Math.ceil((to - from) / 0.07), power = seen(middle, level)
  const line = steps(from, to, count).map((x) => [x, bed(level, x) + tilt * (x - middle)])
  const share = (k) => {
    const t = k / count
    return (t < heavy ? (t / heavy) ** 0.8 : ((1 - t) / (1 - heavy)) ** 1.2) * (0.86 + 0.14 * rough(line[k][0] * 5, level * 9))
  }
  // Soft shadows are painted as shapes that lie one in the other.
  for (const [part, alpha] of [[1, 0.13], [0.66, 0.16], [0.36, 0.2]]) {
    g.fillStyle = dark(alpha * power)
    shape(g, ...line, ...line.map(([x, y], k) => [x + inwards(x) * deep * 0.25 * part, y + deep * share(k) * part]).toReversed())
  }
  g.fillStyle = pale(0.09 * power)
  shape(g, ...line, ...line.map(([x, y], k) => [x, y - 0.11 * Math.sin((Math.PI * k) / count) ** 0.7]).toReversed())
  g.fillStyle = pale(0.36 * power)
  shape(g, ...line.map(([x, y], k) => [x, y - 0.005 - 0.022 * share(k)]), ...line.toReversed())
}
// Thin beds between the slabs.
function beds(g, next) {
  for (let i = 0; i < 34; i++) {
    const level = 0.12 + next() ** 1.3 * 2, long = 0.35 + next() ** 2 * 1.5, from = -5.2 + next() * (10.4 - long), power = seen(from + long / 2, level)
    g.fillStyle = dark((0.1 + next() * 0.16) * power)
    tapered(g, steps(from, from + long, 9).map((x) => [x, bed(level, x)]), 0.012 + next() * 0.022, 0.004)
  }
}
// Farther down the rock has run: broad lobes hang over each other.
function lobes(g, next) {
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1, x = side * (1.7 + next() * 3.2), y = 1.7 + (i / 18) * 1.7
    const half = 0.24 + next() * 0.5, drop = half * (0.3 + next() * 0.4), power = seen(x, y * 0.8) * 0.8
    const round = steps(-1, 1, 16), lip = round.map((u) => [x + u * half + drop * 0.2 * side * u * u, y + drop * (1 - Math.abs(u) ** 2.3)])
    for (const [part, alpha] of [[1, 0.09], [0.5, 0.13]]) {
      g.fillStyle = dark(alpha * power)
      shape(g, ...lip, ...lip.map(([px, py], k) => [px, py + drop * 0.7 * part * (1 - Math.abs(round[k]) ** 1.6)]).toReversed())
    }
    g.fillStyle = pale(0.16 * power)
    shape(g, ...lip, ...lip.map(([px, py], k) => [px, py - drop * 0.4 * (1 - Math.abs(round[k]) ** 1.6)]).toReversed())
  }
}
// Grass at the edge leans to the star, and a few roots reach out for it.
const TUFTS = [[-4.85, 0.24, 9], [-4.1, 0.14, 6], [-3.55, 0.2, 7], [-2.4, 0.11, 5], [2.15, 0.15, 6], [3.35, 0.12, 5], [3.95, 0.23, 8], [4.72, 0.16, 7]]
const ROOTS = [[-4.55, 0.42], [-3.2, 0.3], [-2.85, 0.5], [2.75, 0.44], [3.02, 0.26], [4.42, 0.5]]
function fringe(g, next) {
  for (const [at, size, count] of TUFTS)
    for (let i = 0; i < count; i++) {
      const x = at + (next() - 0.5) * size * 1.1, long = size * (0.45 + next() * 0.65), over = inwards(at) * long * (0.35 + next() * 0.7), y = -edgeAt(x) + 0.03
      g.fillStyle = dark(0.62 * seen(at))
      tapered(g, steps(0, 1, 5).map((t) => [x + over * t * t, y - long * t * (1.1 - 0.35 * t)]), 0.024, 0.006)
    }
  for (const [at, long] of ROOTS) {
    const turn = next() * 6
    g.fillStyle = dark(0.42 * seen(at))
    tapered(g, steps(0, 1, 10).map((t) => [at + inwards(at) * long * 0.7 * t ** 1.6 + Math.sin(t * 7 + turn) * 0.025, -edgeAt(at) + 0.04 + long * t]), 0.03, 0.006)
  }
}
export function paintFarWall() {
  const image = canvas(FAR.r * 2 * FAR.sharp, (FAR.above + FAR.deep) * FAR.sharp), g = image.getContext('2d'), next = random(4021)
  g.setTransform(FAR.sharp, 0, 0, FAR.sharp, FAR.r * FAR.sharp, FAR.above * FAR.sharp)
  const crest = steps(-FAR.r - 0.1, FAR.r + 0.1, 150).map((x) => [x, -edgeAt(x)])
  g.save()
  g.beginPath()
  for (const [x, y] of [...crest, [FAR.r + 1, FAR.deep], [-FAR.r - 1, FAR.deep]]) g.lineTo(x, y)
  g.clip()
  // The wall gets darker where it comes round to the banks, and the soil under its edge is the darkest.
  const across = (...stops) => {
    const fill = g.createLinearGradient(-FAR.r, 0, FAR.r, 0)
    for (const [stop, a] of stops) for (const at of [stop, 1 - stop]) fill.addColorStop(at, dark(a))
    return fill
  }
  g.fillStyle = across([0, 0.46], [0.1, 0.26], [0.32, 0.05], [0.5, 0])
  g.fillRect(-FAR.r, -FAR.above, FAR.r * 2, FAR.above + FAR.deep)
  for (const [deep, ...alphas] of [[0.62, 0.14, 0.12, 0.08, 0.05], [0.26, 0.2, 0.18, 0.08, 0.05], [0.09, 0.3, 0.26, 0.1, 0.05]]) {
    g.fillStyle = across(...[0, 0.16, 0.36, 0.5].map((stop, i) => [stop, alphas[i]]))
    shape(g, ...crest, ...crest.map(([x, y]) => [x, y + deep * (1 + 0.4 * rough(x * 1.3, deep * 20))]).toReversed())
  }
  lobes(g, next)
  beds(g, next)
  for (const each of SLABS.toReversed()) slab(g, each)
  g.restore()
  fringe(g, next)
  // On a tall screen one sees farther down than the picture goes, so it ends in the mist.
  const fade = g.createLinearGradient(0, FAR.deep - 1.9, 0, FAR.deep - 0.1)
  fade.addColorStop(0, dark(1))
  fade.addColorStop(1, dark(0))
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = fade
  g.fillRect(-FAR.r, -FAR.above, FAR.r * 2, FAR.above + FAR.deep)
  return soften(image, 1.5)
}
