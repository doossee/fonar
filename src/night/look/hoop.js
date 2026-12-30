import { TAU } from '../units.js'
import { STAR } from '../star.js'
import { gleamOf } from './mast.js'
import { INK, LIGHT, rgba } from './parts.js'
import { HOOP, POLE } from './rig.js'
import { follow, pathOf, rect } from './shapes.js'

// The ring at the lower end of each pole takes the weight of whoever slides out of it: an iron hoop wound with wire that glows
// in the colour of weight. It is seen a little from above. As in `rig.js`, x goes away from the star and y up from it.
const BLUE = LIGHT.weight, WHITE = [214, 234, 255]

const at = (angle, up = 0) => [HOOP.x + Math.cos(angle) * HOOP.a, Math.sin(angle) * HOOP.b + up]
const line = (from, to, up) => Array.from({ length: 33 }, (_, i) => at(from + ((to - from) * i) / 32, up))
// Clamps hold the winding, which has gaps there, and the three on the side of the star hold the rods.
const CLAMPS = Array.from({ length: 8 }, (_, i) => (i / 8) * TAU), FIXED = CLAMPS.slice(3, 6)
// The half of the hoop from the angle `from` on.
function half(from) {
  const winding = new Path2D(), sheen = new Path2D(), count = 56
  for (let i = 0; i < count; i++) {
    const angle = from + ((i + 0.5) / count) * Math.PI
    if (CLAMPS.some((clamp) => Math.abs(((angle - clamp + Math.PI * 3) % TAU) - Math.PI) < 0.07)) continue
    follow(winding, [at(angle - 0.012, -HOOP.tube), at(angle + 0.03, HOOP.tube)])
    follow(sheen, [at(angle + 0.004, -HOOP.tube * 0.2), at(angle + 0.022, HOOP.tube * 0.6)])
  }
  const clamps = CLAMPS.filter((angle) => {
    const inside = (angle - from + TAU) % TAU
    return inside > 0.01 && inside < Math.PI - 0.01
  }).map((angle) => [at(angle, -HOOP.tube * 1.75), at(angle, HOOP.tube * 1.75)])
  return { core: pathOf([line(from, from + Math.PI)]), winding, sheen, clamps: pathOf(clamps), rim: pathOf([line(from + 0.06, from + Math.PI - 0.06, HOOP.tube + 0.005)]) }
}
const BACK = half(0), FRONT = half(Math.PI)
// Thin rods carry the hoop. None is on the side of the bank, where whoever comes down the pole goes through.
const HOLDER = rect(POLE.x - 0.037, HOOP.holder - 0.026, POLE.x + 0.037, HOOP.holder + 0.026)
const [BACK_ROD, SIDE_ROD, FRONT_ROD] = FIXED.map((angle) => pathOf([[[POLE.x - 0.012, HOOP.holder - 0.022], at(angle, HOOP.tube)]]))

// The light of the hoop in the mist. On so few dots its edges get soft by themselves when it is drawn in its true size.
const MIST = { half: 0.8, high: 0.42, dots: 40 }
function shineOfHoop() {
  const canvas = Object.assign(document.createElement('canvas'), { width: MIST.half * 2 * MIST.dots, height: MIST.high * 2 * MIST.dots }), g = canvas.getContext('2d')
  g.setTransform(MIST.dots, 0, 0, MIST.dots, MIST.half * MIST.dots, MIST.high * MIST.dots)
  for (const [width, alpha] of [[0.5, 0.014], [0.38, 0.02], [0.28, 0.03], [0.2, 0.045], [0.13, 0.07], [0.08, 0.1]]) {
    g.strokeStyle = rgba(BLUE, alpha)
    g.lineWidth = width
    g.beginPath()
    g.ellipse(0, 0, HOOP.a, HOOP.b, 0, 0, TAU)
    g.stroke()
  }
  return canvas
}
const SHINE = shineOfHoop()

function drawHalf({ g }, { core, winding, sheen, clamps, rim }, flare, near) {
  const stroke = (path, width, color) => {
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke(path)
  }
  stroke(core, HOOP.tube * 2 + 0.014, INK)
  stroke(core, HOOP.tube * 1.6, rgba(BLUE, 0.28 + 0.4 * flare))
  stroke(winding, 0.011, rgba(BLUE, near + (1 - near) * flare))
  stroke(sheen, 0.005, rgba(WHITE, near * 0.8 + (1 - near * 0.8) * flare))
  if (flare > 0.02) stroke(core, 0.028, rgba(WHITE, flare * 0.85))
  stroke(clamps, 0.036, INK)
  stroke(rim, 0.005, gleamOf(g))
}
function drawRod({ g }, path) {
  g.strokeStyle = INK
  g.lineWidth = 0.018
  g.stroke(path)
  g.strokeStyle = gleamOf(g)
  g.lineWidth = 0.0045
  g.stroke(path)
}
// The pole hangs down into the hoop. So first comes the light in the mist and the far half, then, when the pole is there, what
// holds the hoop to it, and in front of the hero the near half.
export function drawHoopBack(pen, side, flare) {
  const { g } = pen
  pen.flipped(STAR.x, STAR.y, side, () => {
    const size = 1 + flare * 0.35
    for (let left = 1 + flare * 2.6; left > 0; left--) {
      g.globalAlpha = Math.min(1, left)
      g.drawImage(SHINE, HOOP.x - MIST.half * size, -MIST.high * size, MIST.half * 2 * size, MIST.high * 2 * size)
    }
    g.globalAlpha = 1
    drawRod(pen, BACK_ROD)
    drawHalf(pen, BACK, flare, 0.6)
  })
}
export function drawHoopHolder(pen, side) {
  pen.flipped(STAR.x, STAR.y, side, () => {
    drawRod(pen, SIDE_ROD)
    pen.shape(HOLDER)
    pen.line([[POLE.x - 0.028, HOOP.holder + 0.019], [POLE.x - 0.028, HOOP.holder - 0.018], [POLE.x + 0.03, HOOP.holder - 0.018]], 0.007, gleamOf(pen.g))
  })
}
export function drawHoopFront(pen, side, flare) {
  pen.flipped(STAR.x, STAR.y, side, () => {
    drawRod(pen, FRONT_ROD)
    drawHalf(pen, FRONT, flare, 0.95)
  })
}
