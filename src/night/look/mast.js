import { ICE, drawIce } from './ice.js'
import { ARM, COLLAR, CUTS, GROUND, MARKS, PIN, POLE } from './rig.js'
import { STAR } from '../star.js'
import { areaOf, pathOf, rect } from './shapes.js'
import { grain, hewn, part, stamp, stone } from './tackle.js'

// Two masts stand on the banks. The arm of each reaches over the pit and carries an iron pole on an insulator, and a pin for
// the wire. As in `rig.js`, x goes away from the star and y up from it.
// They stand so far from the pit that the child who comes back from the pole has room before them.
export const MAST = { x: 5.75, top: ARM.y + 0.6, band: ARM.y - 1.51 }, PEG = { x: 6.85, y: GROUND + 0.14 }

const bar = ([x0, y0], [x1, y1], w, w1 = w) => {
  const d = Math.hypot(x1 - x0, y1 - y0), nx = (y1 - y0) / d / 2, ny = (x0 - x1) / d / 2
  return [[x0 + nx * w, y0 + ny * w], [x1 + nx * w1, y1 + ny * w1], [x1 - nx * w1, y1 - ny * w1], [x0 - nx * w, y0 - ny * w]]
}
// The outline drawn in by `d`; every corner stays the corner of the same two sides.
function inset(points, d) {
  const count = points.length, normals = points.map(([x, y], i) => {
    const [x2, y2] = points[(i + 1) % count], long = Math.hypot(x2 - x, y2 - y) || 1
    return [(y - y2) / long, (x2 - x) / long]
  })
  return points.map(([x, y], i) => {
    const [ax, ay] = normals[(i + count - 1) % count], [bx, by] = normals[i], k = d / Math.max(0.35, 1 + ax * bx + ay * by)
    return [x + (ax + bx) * k, y + (ay + by) * k]
  })
}
// Like `part`, and it remembers the edges that face the star: they catch its light. The lines lie inside the outline, so that
// a dark edge is left where the mist behind is as bright as they are.
const RIM = 0.007
function shone(build) {
  const bright = new Path2D()
  const built = part((tools) => build({
    ...tools,
    shape(points) {
      tools.shape(points)
      const inner = inset(points, Math.sign(areaOf(points)) * RIM * 1.15)
      let last = -1
      points.forEach(([x, y], i) => {
        const to = (i + 1) % points.length, [x2, y2] = points[to], d = Math.hypot(x2 - x, y2 - y) || 1, mx = (x + x2) / 2, my = (y + y2) / 2
        if ((Math.sign(areaOf(points)) * ((x2 - x) * my - (y2 - y) * mx)) / d / Math.hypot(mx, my) <= 0.45) return
        if (last !== i) bright.moveTo(...inner[i])
        bright.lineTo(...inner[to])
        last = to
      })
    },
  }))
  return { ...built, bright }
}
// Porcelain skirts one under the other, each wide at its foot.
const skirts = (x, top, count, r) => Array.from({ length: count }, (_, i) => {
  const y = top - i * 0.05
  return [[x - r, y - 0.05], [x + r, y - 0.05], [x + r * 0.86, y - 0.022], [x + r * 0.42, y], [x - r * 0.42, y], [x - r * 0.86, y - 0.022]]
})
// A taut rope and the slanted lines between its strands.
function rope({ shape, line }, from, to, w) {
  shape(bar(from, to, w))
  const d = Math.hypot(to[0] - from[0], to[1] - from[1]), ux = (to[0] - from[0]) / d, uy = (to[1] - from[1]) / d
  for (let s = w; s < d; s += w * 1.15) {
    const at = (along, side) => [from[0] + ux * (s + along) - uy * side, from[1] + uy * (s + along) + ux * side]
    line([at(-w * 0.35, -w * 0.4), at(w * 0.35, w * 0.4)])
  }
}
const mast = (seed) => shone((tools) => {
  const { shape, line, ring, rivets } = tools, { x, top } = MAST, eye = [x, top - 0.06]
  shape(hewn([x, GROUND - 0.35], [x, top], 0.145, 0.1, seed))
  line(...grain([x, GROUND + 0.3], [x, ARM.y - 0.1], 0.11, seed + 1), ...grain([x, ARM.y + 0.1], [x, top - 0.12], 0.08, seed + 2, 1))
  // The arm lies in a notch of the mast; a strut under it and two iron ties over it take the load.
  shape(hewn([ARM.from, ARM.y], [ARM.to, ARM.y], 0.11, 0.085, seed + 3))
  line(...grain([ARM.from - 0.05, ARM.y], [ARM.to + 0.08, ARM.y], 0.08, seed + 4))
  const strut = [[x - 0.03, ARM.y - 0.91], [4.72, ARM.y - 0.03]]
  shape(hewn(...strut, 0.075, 0.065, seed + 5))
  line(...grain(...strut, 0.05, seed + 6))
  for (const end of [ARM.to + 0.14, ARM.from - 0.07]) shape(bar(eye, [end, ARM.y + 0.05], 0.02))
  // Iron: the cap with the eye for the ropes, the plate at the crossing, the bands, the shoe.
  shape(rect(x - 0.064, top - 0.14, x + 0.064, top + 0.018))
  shape(rect(x - 0.095, ARM.y - 0.08, x + 0.095, ARM.y + 0.078))
  for (const [at, half] of [[MAST.band, 0.069], [1.05, 0.076]]) {
    shape(rect(x - half, at - 0.022, x + half, at + 0.022))
    rivets([[x - 0.035, at], [x + 0.035, at]], 0.008)
  }
  shape(rect(x - 0.09, GROUND - 0.1, x + 0.09, GROUND + 0.19))
  line([[x - 0.09, GROUND + 0.165], [x + 0.09, GROUND + 0.165]])
  for (const at of [ARM.from - 0.08, ARM.to + 0.05]) shape(rect(at - 0.02, ARM.y - 0.066, at + 0.02, ARM.y + 0.066))
  rivets([[x - 0.062, ARM.y - 0.05], [x + 0.062, ARM.y - 0.05], [x - 0.062, ARM.y + 0.045], [x + 0.062, ARM.y + 0.045], eye], 0.012)
  rivets([[x - 0.055, GROUND + 0.09], [x + 0.055, GROUND + 0.09], [strut[0][0] - 0.03, strut[0][1] + 0.04], [4.78, ARM.y - 0.09]], 0.012)
  ring(x, ARM.y, 0.02)
  for (const [dx, w, h] of [[-0.17, 0.2, 0.14], [0.16, 0.25, 0.17], [0.33, 0.13, 0.08]]) shape(stone(x + dx, GROUND + 0.015, w, h, seed + dx * 9))
  // The ropes hold the mast against the pull of the wire. Both end at one peg, where the rest of the rope lies.
  rope(tools, [x + 0.05, top - 0.07], [PEG.x - 0.02, PEG.y], 0.024)
  rope(tools, [x + 0.06, MAST.band], [PEG.x - 0.03, PEG.y - 0.03], 0.02)
  shape(bar([PEG.x - 0.16, GROUND - 0.4], [PEG.x + 0.035, GROUND + 0.24], 0.05, 0.042))
  for (const up of [0.075, 0.105, 0.135]) shape(bar([PEG.x - 0.05, GROUND + up - 0.012], [PEG.x + 0.045, GROUND + up + 0.018], 0.024))
})
// What the pole hangs on, and the pin on the arm to which the wire is tied.
const INSULATORS = shone(({ shape, rod, line }) => {
  shape(rect(POLE.x - 0.045, ARM.y - 0.056, POLE.x + 0.045, ARM.y + 0.056))
  rod([[POLE.x, ARM.y], [POLE.x, POLE.top + 0.02]], 0.03)
  skirts(POLE.x, POLE.top + 0.2, 3, 0.062).forEach(shape)
  shape(rect(POLE.x - 0.034, POLE.top - 0.05, POLE.x + 0.034, POLE.top + 0.05))
  rod([[PIN.x, ARM.y], [PIN.x, PIN.y]], 0.028)
  skirts(PIN.x, PIN.y + 0.045, 3, 0.058).forEach(shape)
  shape([[PIN.x - 0.026, PIN.y + 0.04], [PIN.x + 0.026, PIN.y + 0.04], [PIN.x + 0.018, PIN.y + 0.066], [PIN.x - 0.018, PIN.y + 0.066]])
  for (const [x, top] of [[POLE.x, POLE.top + 0.2], [PIN.x, PIN.y + 0.045]]) for (let i = 0; i < 3; i++) line([[x - 0.05, top - 0.04 - i * 0.05], [x + 0.05, top - 0.04 - i * 0.05]])
})

const IRON = part(({ shape }) => {
  const { x, half, top } = POLE, right = CUTS.flatMap(({ y, high }) => [[half, y - high / 2 - 0.003], [half * 0.7, y - high / 2], [half * 0.7, y + high / 2], [half, y + high / 2 + 0.003]])
  const side = [[half, 0], ...right, [half, top]]
  shape([...side.map(([w, y]) => [x + w, y]), ...side.toReversed().map(([w, y]) => [x - w, y])])
})
const COLLARS = shone(({ shape }) => {
  for (const { y, whole } of MARKS) if (whole) shape(rect(POLE.x - COLLAR.half, y - COLLAR.high / 2, POLE.x + COLLAR.half, y + COLLAR.high / 2))
})
// The cuts are full of ice, so they shine and the marks can be counted.
const CUT = { from: POLE.x - POLE.half - 0.002, to: POLE.x + POLE.half + 0.002 }
const CUT_ICE = pathOf(CUTS.map(({ y, high }) => rect(CUT.from, y - high / 2, CUT.to, y + high / 2)), true)
const BANKS = { '-1': mast(61), 1: mast(74) }

// The light of the star on what stands round it, painted in the frame of the star.
let gleam = null
export function gleamOf(g) {
  if (gleam) return gleam
  gleam = g.createRadialGradient(0, 0, 0, 0, 0, 8)
  for (const [r, alpha] of [[0, 1], [3, 0.9], [4, 0.75], [5.3, 0.42], [6.5, 0.2], [8, 0]]) gleam.addColorStop(r / 8, `rgba(238,243,241,${alpha})`)
  return gleam
}
// A round band of ice: brightest towards the star, the iron in it shows in the middle.
let glass = null
function glassOf(g) {
  if (glass) return glass
  glass = g.createLinearGradient(CUT.from, 0, CUT.to, 0)
  for (const [t, alpha] of [[0, 0.8], [0.12, 0.84], [0.4, 0.5], [0.62, 0.36], [0.86, 0.46], [1, 0.58]]) glass.addColorStop(t, `rgba(232,239,237,${alpha})`)
  return glass
}
export function drawMast(pen, side) {
  const { g } = pen, built = BANKS[side]
  pen.flipped(STAR.x, STAR.y, side, () => {
    g.fillStyle = 'rgba(214,226,224,0.34)'
    g.fill(ICE[side].body)
    for (const one of [built, INSULATORS, IRON, COLLARS]) stamp(pen, one)
    g.fillStyle = g.strokeStyle = gleamOf(g)
    g.lineWidth = RIM
    for (const { bright } of [built, INSULATORS, COLLARS]) g.stroke(bright)
    g.fillStyle = glassOf(g)
    g.fill(CUT_ICE)
    drawIce(pen, side, gleamOf(g))
  })
}
// The cuts and the ice of a pole take the light of the weight that goes through it; `paint` is that light, seen from the star.
export function lightIce(pen, side, paint) {
  const { g } = pen
  pen.flipped(STAR.x, STAR.y, side, () => {
    g.fillStyle = paint
    g.fill(CUT_ICE)
    g.fill(ICE[side].bright)
  })
}
