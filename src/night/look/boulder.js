import { TAU } from '../units.js'
import { random } from './parts.js'
import { assemble, axed } from './carpentry.js'
import { pathOf } from './shapes.js'

const next = random(29)
const atDegrees = (degrees, r) => [Math.cos((degrees * Math.PI) / 180) * r, Math.sin((degrees * Math.PI) / 180) * r]

// Corners of the facets, degrees and metres. The middle of a long facet dips under the circle of 0.6 m,
// so its ends stand a little outside of it. Between 98 and 131 degrees lies the flat scar.
const CORNERS = [[0, 0.609], [9, 0.604], [31, 0.612], [38, 0.6], [44, 0.606], [58, 0.611], [66, 0.605], [85, 0.609], [98, 0.612], [131, 0.612], [140, 0.606],
  [144, 0.602], [146, 0.589], [148, 0.602], [160, 0.611], [183, 0.607], [188, 0.598], [193, 0.604], [214, 0.611], [222, 0.606], [246, 0.611], [255, 0.603],
  [277, 0.61], [284, 0.604], [301, 0.611], [314, 0.605], [317, 0.591], [320, 0.604], [336, 0.611], [348, 0.604]]

// A line that breaks like stone does: its halves are pushed aside again and again, each time less.
function shatter(points, amount, depth = 3) {
  let list = points
  for (let i = 0; i < depth; i++, amount *= 0.7)
    list = list.flatMap(([ax, ay], k) => {
      if (k === list.length - 1) return [[ax, ay]]
      const [bx, by] = list[k + 1], t = 0.35 + next() * 0.3, off = (next() - 0.5) * 2 * amount
      return [[ax, ay], [ax + (bx - ax) * t - (by - ay) * off, ay + (by - ay) * t + (bx - ax) * off]]
    })
  return list
}
// The outline of a crack together with the cracks that leave it. `width(t, side)` is measured from its middle line.
function fissure({ line, width, branches = [] }) {
  const last = line.length - 1
  const edge = (side) => line.flatMap(([x, y], i) => {
    const [ax, ay] = line[Math.max(0, i - 2)], [bx, by] = line[Math.min(last, i + 2)], d = Math.hypot(bx - ax, by - ay)
    const w = width(i / last, side) * (0.65 + next() * 0.7), here = [x + (side * (by - ay) * w) / d, y - (side * (bx - ax) * w) / d]
    const branch = branches.find((b) => b.side === side && Math.round(b.at * last) === i)
    if (!branch) return [here]
    // Without its first two points the branch opens like a funnel between the neighbours of `here` and never crosses the crack.
    const outline = fissure({ ...branch, line: [here, ...branch.line.slice(1)] }).slice(1, -1)
    return side > 0 ? outline : outline.reverse()
  })
  return [...edge(1), ...edge(-1).reverse()]
}
const hump = (t, at, wide) => Math.exp(-(((t - at) / wide) ** 2))
const thin = (from) => (t) => from * (1 - t) ** 0.8 + 0.0015
const CRACK = fissure({
  line: shatter([[-0.476, 0.322], [-0.3, 0.17], [-0.06, 0.1], [0.07, -0.06], [0.16, -0.24], [0.36, -0.31], [0.425, -0.392]], 0.2),
  width: (t, side) => 0.0045 + 0.012 * hump(t, 0.2, 0.09) + 0.05 * hump(t, 0.44 + side * 0.03, 0.08) + 0.011 * hump(t, 0.72, 0.1),
  branches: [
    { side: -1, at: 0.31, line: shatter([[-0.09, 0.12], [0.04, 0.26], [0.03, 0.4], [0.12, 0.5]], 0.2), width: thin(0.011) },
    { side: 1, at: 0.58, line: shatter([[0.1, -0.15], [-0.05, -0.24], [-0.1, -0.37], [-0.21, -0.46]], 0.2), width: thin(0.012) },
    { side: -1, at: 0.6, line: shatter([[0.14, -0.12], [0.27, -0.07], [0.38, -0.12]], 0.2), width: thin(0.008) },
    { side: 1, at: 0.17, line: shatter([[-0.36, 0.2], [-0.42, 0.06], [-0.4, -0.05]], 0.2), width: thin(0.006) },
  ],
})
// Ridges between the facets; broken off here and there, as an edge that has rolled a lot.
const RIDGES = [
  [atDegrees(62, 0.6), [0.27, 0.41], [0.2, 0.3]], [atDegrees(8, 0.6), [0.44, 0.1], [0.32, 0.15], [0.24, 0.27]],
  [[0.43, 0.08], [0.4, -0.04]], [[0.41, -0.07], [0.46, -0.2], atDegrees(334, 0.605)],
  [atDegrees(187, 0.598), [-0.47, -0.1], [-0.3, -0.05], [-0.24, 0.02]], [[-0.45, -0.12], [-0.4, -0.26], [-0.31, -0.34]],
  [[-0.13, -0.47], atDegrees(258, 0.6)], [[0.12, -0.32], [0.07, -0.43], [0.13, -0.5], atDegrees(283, 0.6)],
  [atDegrees(94, 0.6), [-0.08, 0.5], [-0.16, 0.42], [-0.3, 0.38]],
]
// A crust of lichen: grains that crowd towards its ragged border.
const lichen = (degrees, far, r) => Array.from({ length: Math.round(r * 1500) }, () => {
  const a = next() * TAU, ragged = 1 + 0.22 * Math.sin(a * 3 + degrees) + 0.13 * Math.sin(a * 7 + 1)
  const d = r * Math.sqrt(0.25 + 0.75 * next()) * ragged, long = 0.0025 + next() * 0.003
  const [x, y] = atDegrees(degrees, far), [px, py] = [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8]
  return [[px - Math.sin(a) * long, py + Math.cos(a) * long], [px + Math.sin(a) * long, py - Math.cos(a) * long]]
})
const speckle = () => {
  const [x, y] = atDegrees(next() * 360, 0.1 + Math.sqrt(next()) * 0.46), a = next() * TAU, long = 0.002 + next() * 0.004
  return [[x - Math.cos(a) * long, y - Math.sin(a) * long], [x + Math.cos(a) * long, y + Math.sin(a) * long]]
}
// Marks of the break run across the scar.
const marks = Array.from({ length: 11 }, (_, i) => {
  const t = 0.08 + i * 0.084, [ax, ay] = atDegrees(98, 0.606), [bx, by] = atDegrees(131, 0.606), x = ax + (bx - ax) * t, y = ay + (by - ay) * t
  return [[x + 0.004, y - 0.012], [x + 0.022, y - 0.036 - next() * 0.022]]
})

export const BOULDER = assemble([{
  shapes: [axed(CORNERS.map(([a, r]) => atDegrees(a, r)), 0.002, 4, 0.04)], holes: [CRACK],
  lines: [
    ...RIDGES.map((ridge) => shatter(ridge, 0.1, 2)),
    shatter([atDegrees(96, 0.603), [-0.075, 0.545], [-0.17, 0.51], [-0.29, 0.455], [-0.36, 0.42], atDegrees(133, 0.604)], 0.06, 2),
  ],
  fibres: [
    ...marks, ...lichen(47, 0.45, 0.07), ...lichen(56, 0.36, 0.035), ...lichen(204, 0.47, 0.055), ...lichen(296, 0.45, 0.045),
    ...Array.from({ length: 60 }, speckle),
  ],
}], { seams: pathOf([CRACK], true), glowing: 0.5, open: true })
