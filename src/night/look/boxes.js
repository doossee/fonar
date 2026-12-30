import { TAU } from '../units.js'
import { random, rough } from './parts.js'
import { assemble, bar, both, fibresOf, axed, pair } from './carpentry.js'
import { mirror, pathOf, rect, ring } from './shapes.js'

const middle = ([[, y0], , [, y1]]) => (y0 + y1) / 2

// Every thing is assembled from the back to the front. `seams` are the joints through which a glow from inside gets out,
// `hollow` is the room inside a thing one can look through.

// A band of width `w` along a bent line.
function ribbon(points, w) {
  const at = (side) => points.map(([x, y], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)], [bx, by] = points[Math.min(points.length - 1, i + 1)], d = Math.hypot(bx - ax, by - ay)
    return [x + (side * (by - ay) * w) / 2 / d, y - (side * (bx - ax) * w) / 2 / d]
  })
  return [...at(1), ...at(-1).reverse()]
}
// The rope of a handle goes through two holes, one above the other, and stands off the wall.
function handle(x, top, long) {
  const bend = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8, off = Math.sin(t * Math.PI)
    return [x - 0.012 + off ** 0.7 * 0.05, top - t * long - off * 0.012]
  })
  const twist = bend.slice(1, -1).map(([a, b]) => [[a - 0.009, b + 0.011], [a + 0.009, b - 0.003]])
  return { rope: ribbon(bend, 0.028), twist }
}

// A freight crate of thick planks on a runner, like a sledge. The claws of its brake hang on the bolts of the sill.
function crate() {
  const lid = [[-0.55, 0.505], [0.55, 0.505], [0.549, 0.55], [0.33, 0.55], [0.3, 0.542], [0.25, 0.544], [0.225, 0.55], [-0.4, 0.55], [-0.43, 0.546], [-0.549, 0.55]]
  const runner = [[-0.533, -0.55], [0.533, -0.55], [0.546, -0.544], [0.55, -0.514], [-0.55, -0.514], [-0.546, -0.544]]
  const iron = [[0.482, 0.29], [0.555, 0.29], [0.555, 0.488], [0.37, 0.488], [0.37, 0.424], [0.482, 0.424]]
  const brace = [[-0.42, -0.345], [-0.327, -0.345], [0.42, 0.295], [0.42, 0.375], [0.327, 0.375], [-0.42, -0.265]]
  const boards = [-0.42, -0.256, -0.084, 0.09, 0.254, 0.42], gaps = boards.slice(1, -1).map((x) => [[x, -0.345], [x + 0.004, 0.02], [x, 0.375]])
  const along = (t, off) => [-0.37 + 0.74 * t - 0.65 * off, -0.303 + 0.636 * t + 0.76 * off]
  const { rope, twist } = handle(0.55, 0.262, 0.19)
  return assemble([
    {
      shapes: [rect(-0.53, -0.42, 0.53, 0.51)], lines: gaps,
      fibres: boards.slice(1).flatMap((x, i) => fibresOf([boards[i] + 0.012, -0.335, x - 0.012, 0.365], 3, i + 3)),
    },
    {
      shapes: [brace], bolts: [along(0.03, 0), along(0.97, 0)],
      fibres: [-0.022, 0, 0.02].map((off, i) => Array.from({ length: 24 }, (_, k) => along(0.05 + i * 0.03 + k * 0.036, off + rough(k * 0.3 + i, 4) * 0.005))),
    },
    {
      shapes: [
        ...both(axed(rect(0.42, -0.35, 0.55, 0.49), 0.003, 5)), rect(-0.42, 0.375, 0.42, 0.488), axed(rect(-0.55, -0.47, 0.55, -0.345), 0.003, 2),
        rope, mirror(rope),
      ],
      lines: [...twist, ...twist.map(mirror)],
      fibres: [
        ...fibresOf([-0.36, 0.385, 0.36, 0.478], 3, 4), ...fibresOf([-0.4, -0.462, 0.4, -0.353], 3, 6),
        ...fibresOf([0.43, -0.33, 0.54, 0.28], 3, 8), ...fibresOf([-0.54, -0.33, -0.43, 0.28], 3, 1),
      ],
      nails: boards.slice(1).flatMap((x, i) => [[(boards[i] + x) / 2 - 0.03, 0.405], [(boards[i] + x) / 2 + 0.03, 0.455]]),
    },
    {
      shapes: [
        lid, runner, ...both(iron), ...both(rect(0.45, -0.47, 0.555, -0.349)), ...both(rect(0.44, -0.53, 0.55, -0.455)),
        rect(-0.055, -0.53, 0.055, -0.455), rect(-0.4, -0.409, 0.4, -0.391),
      ],
      fibres: fibresOf([-0.5, 0.512, 0.5, 0.542], 2, 12),
      bolts: [[0.519, 0.318], [0.519, 0.38], [0.519, 0.455], [0.458, 0.455], [0.397, 0.455], [0.52, -0.38], [0.52, -0.44]].flatMap(pair),
    },
  ], {
    seams: pathOf(gaps), glowing: 0.5,
    claws: [0.13, 0.31].flatMap((x) => [{ x, y: -0.4, side: 1 }, { x: -x, y: -0.4, side: -1 }]),
  })
}

// A light box of thin laths. Its far side is seen through the slits, a little smaller.
function lathBox() {
  const levels = [[-0.3, -0.238], [-0.171, -0.11], [-0.047, 0.014], [0.084, 0.146], [0.234, 0.3]]
  const lean = [0, 0.004, -0.016, 0.003, 0], short = [0, 0.007, 0.002, 0.01, 0]
  const laths = levels.map(([y0, y1], i) => {
    const left = -0.3 + short[i], right = 0.3 - short[4 - i]
    return axed([[left, y0], [right, y0 + lean[i]], [right, y1 + lean[i]], [left, y1]], 0.0025, i + 2)
  })
  return assemble([
    { shapes: [...levels.map(([y0, y1]) => rect(-0.26, y0 * 0.87, 0.26, y1 * 0.87)), ...both(rect(0.215, -0.26, 0.24, 0.26))] },
    { shapes: both(rect(0.258, -0.299, 0.297, 0.299)) },
    {
      shapes: laths, fibres: levels.flatMap(([y0, y1], i) => fibresOf([-0.24, y0 + 0.006, 0.24, y1 - 0.006], 2, i + 20)),
      nails: levels.flatMap(([y0, y1], i) => pair([0.278, (y0 + y1) / 2 + lean[i] / 2])),
    },
    { shapes: [axed(bar([-0.285, -0.268], [0.285, 0.268], 0.036), 0.002, 9)], nails: [-0.95, -0.42, 0.03, 0.45, 0.95].map((t) => [t * 0.272, t * 0.256]) },
  ], { hollow: rect(-0.27, -0.27, 0.27, 0.27) })
}

// The same trade, but a field stone sits in it and lets no light through.
function stoneCrate() {
  const stone = [[-0.25, -0.22], [0.25, -0.22], [0.25, -0.062], [0.206, 0.02], [0.112, 0.052], [0.046, 0.128],
    [-0.052, 0.15], [-0.142, 0.112], [-0.222, 0.012], [-0.25, -0.1]]
  const rails = [axed(rect(-0.3, 0.243, 0.3, 0.3), 0.003, 4), axed(rect(-0.3, -0.3, 0.3, -0.21), 0.003, 7)]
  const slats = [rect(-0.122, -0.24, -0.064, 0.26), rect(0.068, -0.24, 0.126, 0.26)].map((points, i) => axed(points, 0.003, i + 5))
  const posts = both(axed(rect(0.24, -0.3, 0.3, 0.3), 0.002, 3))
  const cracks = [
    [[-0.052, 0.15], [-0.03, 0.06], [0.046, 0.128]], [[-0.03, 0.06], [-0.045, -0.05], [-0.16, -0.09], [-0.222, 0.012]],
    [[-0.045, -0.05], [0.06, -0.11], [0.05, -0.2]], [[0.06, -0.11], [0.17, -0.07], [0.206, 0.02]],
  ]
  return assemble([
    { shapes: [stone], lines: cracks },
    { shapes: slats, fibres: [...fibresOf([-0.117, -0.2, -0.069, 0.24], 2, 35), ...fibresOf([0.073, -0.2, 0.121, 0.24], 2, 36)] },
    {
      shapes: [...posts, ...rails],
      fibres: [
        ...fibresOf([-0.23, 0.25, 0.23, 0.294], 2, 31), ...fibresOf([-0.23, -0.292, 0.23, -0.218], 3, 32),
        ...fibresOf([0.246, -0.2, 0.294, 0.23], 2, 33), ...fibresOf([-0.294, -0.2, -0.246, 0.23], 2, 34),
      ],
      bolts: [...pair([0.27, 0.272]), ...pair([0.27, -0.255])], nails: [-0.093, 0.097].flatMap((x) => [[x, 0.262], [x, 0.283], [x, -0.24], [x, -0.27]]),
    },
  ], { seams: pathOf(cracks), glowing: 0.32 })
}

// A cast iron weight: the eye for the hook stands in a notch, so that nothing sticks out of the top.
function weight(seed) {
  const next = random(seed), chip = 0.004 + next() * 0.01, side = next() < 0.5 ? 1 : -1
  const half = [[0, -0.21], [0.194, -0.21], [0.206, -0.204], [0.21, -0.192], [0.21, -0.152], [0.198, -0.138], [0.196, 0.066], [0.21, 0.084],
    [0.21, 0.192], [0.204, 0.206], [0.192, 0.21], [0.104, 0.21], [0.094, 0.202], [0.086, 0.108], [0.034, 0.104], [0.022, 0.118], [0, 0.12]]
  // Each was dropped on an upper corner once, so the castings are not all alike.
  const outline = [...half, ...mirror(half).slice(1, -1)].map(([x, y]) => (x === 0.204 * side && y > 0 ? [x - chip * side, y - chip * 0.4] : [x, y]))
  const panel = [[-0.14, -0.115], [0.14, -0.115], [0.15, -0.105], [0.15, 0.033], [0.14, 0.043], [-0.14, 0.043], [-0.15, 0.033], [-0.15, -0.105], [-0.14, -0.115]]
  const pits = Array.from({ length: 30 }, () => [(next() - 0.5) * 0.37, -0.2 + next() * 0.38])
    .filter(([x, y]) => (Math.abs(x) > 0.158 && y < 0.18) || y < -0.125 || (Math.abs(x) > 0.11 && y > 0.055 && y < 0.19))
  const crack = [[-0.07, 0.106], [-0.108, 0.056], [-0.102, 0.004], [-0.134, -0.058], [-0.122, -0.13], [-0.152, -0.21]]
  return assemble([{
    shapes: [outline, ring(0, 0.156, 0.055, 24)], holes: [ring(0, 0.156, 0.032, 18)],
    lines: [...both([[0, -0.138], [0.198, -0.138]]), ...both([[0, 0.066], [0.196, 0.066]]), panel], nails: pits,
  }], { seams: pathOf([crack, [[-0.086, 0.108], [0.086, 0.108]]]), glowing: 0.5, mark: { text: '50', y: -0.034, size: 0.15 } })
}

// A small box held together by straps that stand a little proud of it; a loose end hangs from one of them.
function parcel() {
  const body = [[-0.187, -0.21], [0.187, -0.21], [0.2, -0.205], [0.205, -0.19], [0.203, 0.19], [0.198, 0.205],
    [0.185, 0.21], [-0.185, 0.21], [-0.198, 0.205], [-0.203, 0.19], [-0.205, -0.19], [-0.2, -0.205]]
  const boards = [[-0.19, -0.2, 0.19, -0.095], [-0.19, -0.076, 0.19, 0.084], [-0.19, 0.103, 0.19, 0.2]]
  const joints = [[[-0.2, 0.094], [0.2, 0.092]], [[-0.2, -0.084], [0.2, -0.087]]]
  const straps = both(rect(0.086, -0.211, 0.128, 0.219)), belt = rect(-0.213, -0.012, 0.213, 0.03)
  return assemble([
    { shapes: [body], lines: joints, fibres: boards.flatMap((board, i) => fibresOf(board, 2, i + 41)) },
    { shapes: [belt], bolts: pair([0.17, 0.009]) },
    { shapes: straps, bolts: [...pair([0.107, 0.185]), ...pair([0.107, -0.18])] },
    { shapes: both(rect(0.074, -0.022, 0.14, 0.04)), lines: both([[0.09, -0.006], [0.124, -0.006], [0.124, 0.024], [0.09, 0.024], [0.09, -0.006]]) },
  ], { seams: pathOf(joints), glowing: 0.5, tail: { x: -0.107, y: 0.212 } })
}

// An iron shoe for the lower end of the slope, seen along the slope: the running surface is y = 0, the beam lies 0.09 m below it.
const slopeShoe = () => assemble([
  { shapes: [[[0.1, -0.05], [0.21, -0.104], [0.42, -0.104], [0.42, 0.014], [0.19, 0.014], [0.1, -0.02]]],
    lines: [[[0.18, 0.002], [0.4, 0.002]], [[0.2, -0.091], [0.4, -0.091]]], bolts: [[0.24, -0.045], [0.34, -0.045]] },
  { shapes: [rect(0.4, -0.122, 0.45, 0.032)], bolts: [[0.425, -0.1], [0.425, 0.01]] },
])
// A block sawn off a squared trunk, seen on its end, with iron bands against splitting. The pin of the shoe goes through the lower one.
function trunkBlock() {
  const h = 0.25, body = [[-0.236, -h], [0.236, -h], [h, -0.24], [0.247, 0.04], [h, 0.238], [0.24, h],
    [-0.054, h], [-0.068, 0.205], [-0.084, h], [-0.238, h], [-h, 0.24], [-0.246, -0.02], [-h, -0.24]]
  const bands = [rect(-0.256, 0.142, 0.256, 0.186), rect(-0.256, -0.204, 0.256, -0.16)], heart = [-0.075, 0.0], next = random(17), rings = []
  for (let r = 0.02; r < 0.38; r += 0.019 + next() * 0.017) {
    let arc = null
    for (let k = 0; k <= 80; k++) {
      const a = (k / 80) * TAU, d = r * (1 + rough(Math.cos(a) * 1.1 + Math.sin(a) * 0.8, 2) * 0.09 + 0.12 * Math.cos(a))
      const x = heart[0] + Math.cos(a) * d, y = heart[1] + Math.sin(a) * d
      if (Math.abs(x) > 0.234 || Math.abs(y) > 0.238) arc = null
      else if (arc) arc.push([x, y])
      else rings.push((arc = [[x, y]]))
    }
  }
  const cracks = [
    [heart, [-0.066, 0.07], [-0.08, 0.13], [-0.068, 0.205]], [heart, [-0.14, -0.02], [-0.2, -0.012]],
    [heart, [-0.05, -0.07], [-0.062, -0.14], [-0.055, -0.21]], [heart, [0.02, 0.014], [0.07, 0.008], [0.12, 0.022]],
  ]
  return assemble([
    { shapes: [body], lines: cracks, fibres: rings },
    { shapes: bands, bolts: bands.flatMap((band) => [-0.215, -0.14, 0.215].map((x) => [x, middle(band)])) },
  ], { seams: pathOf(cracks), glowing: 0.45, joint: { shoe: slopeShoe(), pin: [0.13, -0.195] } })
}

// A brake block between an iron head and a runner; the rod that trips the gondola stands in its collar.
function brakeShoe() {
  const runner = [[-0.236, -0.25], [0.236, -0.25], [0.248, -0.242], [0.25, -0.205], [0.238, -0.19], [-0.238, -0.19], [-0.25, -0.205], [-0.248, -0.242]]
  const head = [[-0.25, 0.085], [0.25, 0.085], [0.25, 0.238], [0.24, 0.25], [-0.24, 0.25], [-0.25, 0.238]]
  const collar = [[-0.066, 0.085], [0.066, 0.085], [0.05, 0.205], [0.058, 0.215], [0.058, 0.26], [-0.058, 0.26], [-0.058, 0.215], [-0.05, 0.205]]
  const waist = [[-0.205, -0.163], [0.205, -0.163], [0.178, -0.06], [0.176, 0.02], [0.2, 0.09], [-0.2, 0.09], [-0.176, 0.02], [-0.178, -0.06]]
  return assemble([
    { shapes: [waist], fibres: fibresOf([-0.17, -0.15, 0.17, 0.08], 6, 51) },
    { shapes: [runner, head, ...both(rect(0.105, -0.2, 0.185, -0.155))], bolts: [[0.212, 0.212], [0.212, 0.122], [0.13, 0.167], [0.145, -0.178]].flatMap(pair) },
    { shapes: [collar], lines: [[[-0.05, 0.208], [0.05, 0.208]]] },
  ], { seams: pathOf([[[-0.2, 0.085], [0.2, 0.085]], [[-0.18, -0.05], [0.18, -0.045]]]), glowing: 0.4 })
}

export const BOXES = {
  shoe: brakeShoe(), crate: crate(), box: lathBox(), load: stoneCrate(), cargo: parcel(), foot: trunkBlock(),
  ballast0: weight(300), ballast1: weight(1000), ballast2: weight(4177),
}
