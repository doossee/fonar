import { GATE2, LEVER, UPPER } from '../world.js'
import { rough } from './parts.js'
import { grain, part, stamp } from './tackle.js'
import { polar, rect } from './shapes.js'

const { x: X, y: Y, half: HALF, h: H, stone: MASS, stoneAt, stoneSize: SIDE, stakes } = LEVER
const TOP = H / 2
const EYE = HALF - 0.1
const LINK = 0.09
// Here the chain passes to the drum over the gate.
const DRUM_Y = GATE2.bottom + 6.4

// The upper side is true, because one walks on it; below the beam is stout in the middle and lighter towards its ends.
const underside = (x) => -TOP - 0.03 * Math.max(0, 1 - (x / 1.1) ** 2) + 0.012 * (x / HALF) ** 4 + rough(x * 1.3, 4) * 0.005
const BEAM = (() => {
  const xs = Array.from({ length: 41 }, (_, i) => -HALF + 0.02 + ((HALF * 2 - 0.04) * i) / 40)
  return [
    [-HALF, 0.05], [-HALF + 0.006, -0.03], ...xs.map((x) => [x, underside(x)]),
    [HALF, -0.035], [HALF - 0.008, 0.02], [HALF, 0.056], [HALF - 0.02, TOP], [-HALF + 0.024, TOP],
  ]
})()
const LEVER_ARM = part(({ shape, line, ring, disc, bore, rod, rivets }) => {
  shape(BEAM)
  line(...grain([-HALF + 0.1, 0], [HALF - 0.1, 0], 0.15, 6))
  // The ends of the beam have split as it dried.
  line(
    [[-HALF + 0.01, 0.012], [-HALF + 0.24, 0.02], [-HALF + 0.52, 0.006]], [[-HALF + 0.01, -0.03], [-HALF + 0.18, -0.026]],
    [[HALF - 0.01, -0.008], [HALF - 0.3, 0.004], [HALF - 0.44, -0.004]],
  )
  // A cut at every metre, as on the beam of a pair of scales.
  for (const m of [-4, -3, -2, 2, 3, 4]) line([[m, TOP - 0.006], [m, TOP - 0.058]])
  for (const x of [-HALF + 0.16, -2.5, -0.36, 0.36, 2.5]) {
    shape(rect(x - 0.028, underside(x) - 0.008, x + 0.028, TOP + 0.003))
    line([[x - 0.028, underside(x)], [x - 0.028, TOP]], [[x + 0.028, underside(x)], [x + 0.028, TOP]])
    rivets([[x, 0.03], [x, -0.03]])
  }
  // An eye bolt through the end holds the chain.
  shape(rect(EYE - 0.05, TOP - 0.004, EYE + 0.05, TOP + 0.012))
  rod([[EYE, underside(EYE) - 0.05], [EYE, TOP + 0.03]], 0.026)
  shape(rect(EYE - 0.034, underside(EYE) - 0.036, EYE + 0.034, underside(EYE) + 0.004))
  disc(EYE, TOP + 0.058, 0.044)
  bore(EYE, TOP + 0.058, 0.022)
  ring(0, 0, 0.034)
  ring(0, 0, 0.014)
})
const onStone = (points) => points.map(([a, b]) => [stoneAt + a * SIDE, TOP + b * SIDE])
const STONE = onStone([
  [-0.5, 0], [0.5, 0], [0.485, 0.07], [0.5, 0.3], [0.49, 0.66], [0.43, 0.82], [0.31, 0.95], [0.12, 1],
  [-0.16, 0.985], [-0.27, 1], [-0.4, 0.92], [-0.42, 0.85], [-0.485, 0.8], [-0.5, 0.42], [-0.49, 0.36],
])
const WEIGHT = part(({ shape, line, disc, bore }) => {
  shape(STONE)
  // The faces left by the chisel.
  line(...[
    [[-0.42, 0.85], [-0.3, 0.8], [-0.27, 0.99]], [[0.31, 0.94], [0.27, 0.8], [0.47, 0.68]], [[-0.3, 0.8], [0.02, 0.84], [0.27, 0.8]],
    [[-0.48, 0.4], [-0.38, 0.36], [-0.41, 0.14]], [[0.49, 0.32], [0.4, 0.26], [0.42, 0.1]], [[-0.1, 0.14], [0.02, 0.1]], [[0.1, 0.2], [0.2, 0.17]],
  ].map(onStone))
  for (const side of [-1, 1]) shape(onStone([[side * 0.5, 0], [side * 0.6, 0], [side * 0.6, 0.02], [side * 0.5, 0.09]]))
  const [[x, y]] = onStone([[0, 1]])
  shape(rect(x - 0.032, y - 0.03, x + 0.032, y + 0.018))
  disc(x, y + 0.052, 0.05)
  bore(x, y + 0.052, 0.03)
})
// Ropes go round the stone and the beam.
const LASHINGS = part(({ rod, line }) => {
  for (const a of [-0.3, 0.3]) {
    const [[x]] = onStone([[a, 0]]), low = underside(x) - 0.014, high = TOP + SIDE * 0.985
    rod([[x, low], [x, high]], 0.034)
    line([[x - 0.015, low], [x - 0.015, high]], [[x + 0.015, low], [x + 0.015, high]])
    for (let y = low; y < high - 0.03; y += 0.042) line([[x - 0.013, y], [x + 0.013, y + 0.026]])
  }
})
// Two stakes in iron shoes at the sides of the plank keep the load; a child gets through between them.
const STAKES = part(({ shape, line, rivets }) => {
  for (const [x, w, h] of [[stakes - 0.1, 0.04, 0.25], [stakes - 0.028, 0.056, 0.3]]) {
    const l = x - w / 2, r = x + w / 2, top = TOP + h
    shape([[l, -0.04], [r, -0.04], [r, top - 0.016], [r - 0.012, top], [l + 0.01, top - 0.005], [l, top - 0.022]])
    line([[x + 0.004, TOP + 0.05], [x + 0.001, TOP + h * 0.5], [x + 0.006, top - 0.04]])
  }
  shape(rect(stakes - 0.066, -0.05, stakes + 0.01, 0.035))
  line([[stakes - 0.064, 0.035], [stakes + 0.008, 0.035]])
  rivets([[stakes - 0.044, -0.008], [stakes - 0.012, -0.008]])
})
const PIER = part(({ shape, line, rod, rivets }) => {
  const courses = [[1.6, 2.07, 0.43, [-0.12, 0.2]], [2.07, 2.23, 0.32, [0.03]], [2.23, 2.355, 0.21, []]]
  for (const [y0, y1, w, joints] of courses) {
    shape([
      [X - w, y0], [X + w - 0.012, y0], [X + w, y0 + 0.05], [X + w - 0.006, y1 - 0.02],
      [X + w - 0.024, y1], [X - w + 0.02, y1], [X - w + 0.004, y1 - 0.026],
    ])
    line([[X - w + 0.03, y1 - 0.006], [X + w - 0.03, y1 - 0.006]])
    for (const at of joints) line([[X + at, Math.max(y0, UPPER) + 0.01], [X + at + 0.008, y1 - 0.01]])
  }
  line([[X - 0.3, 2.0], [X - 0.24, 1.97]], [[X + 0.3, 2.02], [X + 0.35, 1.98], [X + 0.33, 1.94]], [[X - 0.2, 2.18], [X - 0.13, 2.15]])
  rod([[X - 0.16, 2.365], [X + 0.16, 2.365]], 0.03)
  rivets([[X - 0.13, 2.366], [X + 0.13, 2.366]])
})
// Two iron cheeks on the pier carry the axle; the nearer one is seen in front of the beam.
const CHEEK = part(({ shape, ring, line, rivets }) => {
  shape([[X - 0.115, 2.36], [X + 0.115, 2.36], [X + 0.075, Y + 0.03], [X + 0.045, Y + 0.066], [X - 0.045, Y + 0.066], [X - 0.075, Y + 0.03]])
  line([[X - 0.1, 2.375], [X - 0.064, Y + 0.026], [X - 0.04, Y + 0.056], [X + 0.04, Y + 0.056], [X + 0.064, Y + 0.026], [X + 0.1, 2.375]])
  ring(X, Y, 0.036)
  rivets([[X, Y]], 0.014)
})

export function drawLever(pen, { sim, poses }) {
  const { x, y, angle } = poses.get(sim.lever)
  if (!pen.sees(x - HALF - 1, x + HALF + 1)) return
  const [dx, dy] = polar(Math.hypot(EYE, TOP + 0.09), angle + Math.atan2(TOP + 0.09, EYE)), end = [x + dx, y + dy]
  // The links keep their distance from the eye, so the chain goes with the end of the beam.
  pen.chain([[X + EYE, DRUM_Y], end], DRUM_Y - end[1], LINK)
  stamp(pen, PIER)
  pen.frame(x, y, angle, () => {
    stamp(pen, WEIGHT)
    pen.engrave(`${MASS}`, stoneAt, TOP + SIDE * 0.46, 0.17)
    stamp(pen, LEVER_ARM)
    stamp(pen, LASHINGS, 0.008)
    stamp(pen, STAKES, 0.009)
    pen.rim(STONE, 0.014)
    pen.edge([[-HALF + 0.03, TOP - 0.006], [HALF - 0.03, TOP - 0.006]], 0.012)
  })
  stamp(pen, CHEEK)
}
