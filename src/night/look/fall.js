import { DRUM } from '../drum.js'
import { STAR } from '../star.js'
import { UPPER } from '../world.js'
import { beam, shape } from './brush.js'
import { mix, smooth } from './ease.js'
import { canvas, drop, soften, tapered } from './forest.js'
import { HORIZON } from './hollow.js'
import { random, rough } from './parts.js'

// The forest that the star laid down long ago. Bare trunks still stand where the blow came from above; all the others lie or
// lean, and every one points away from the star.

// Between the wheel and the lever the usual forest gives way to the fallen one, as in mist that gets thicker: the farthest of its
// layers goes first and comes back last. Every tree fades as a whole, so that none is cut. Places of the camera, metres.
const GOES = { from: STAR.x - 18.3, long: 7, later: 1 }, COMES = { from: DRUM.x + 3.45, long: 8.6, sooner: 0.8 }
// How much of the usual forest is still there; `row` counts its layers from the farthest to the nearest.
export const forestLeft = (x, row) =>
  1 - smooth((x - GOES.from - row * GOES.later) / GOES.long) + smooth((x - COMES.from + row * COMES.sooner) / COMES.long)

// A dead trunk from its foot along `angle`. Where it broke off there are long splinters, and the stubs of its branches point to
// where the crown was. The side `lit` looks to the star. Metres, y goes down.
function bole(g, next, { x, y, angle, long, wide, thin = 0.55, stubs = 5, reach = 2, bow = 0, lit = -1 }) {
  const ux = Math.cos(angle), uy = Math.sin(angle), seed = next() * 90
  const at = (t, v = 0) => {
    const off = v + Math.sin(t * Math.PI) * bow * long + rough(t * 3.4, seed) * wide * 0.16
    return [x + ux * long * t - uy * off, y + uy * long * t + ux * off]
  }
  const half = (t) => (wide / 2) * mix(1, thin, t) * (1 + 0.55 * Math.max(0, 1 - t * 9) ** 2), left = [], right = []
  for (let i = 0; i <= 18; i++) {
    left.push(at(i / 18, -half(i / 18) * (0.94 + next() * 0.12)))
    right.push(at(i / 18, half(i / 18) * (0.94 + next() * 0.12)))
  }
  const teeth = Array.from({ length: 7 }, (_, i) => {
    const k = (i + 0.5) / 7, high = (i % 2 ? 0.6 + next() * 1.5 : 0.05 + next() * 0.25) * (1.25 - k)
    return at(1 + (high * wide * thin) / long, mix(-half(1), half(1), k))
  })
  shape(g, ...left, ...teeth, ...right.reverse())
  for (let i = 0; i < stubs; i++) {
    const t = 0.3 + ((i + next()) / stubs) * 0.66, side = i % 2 ? 1 : -1, turn = angle + side * (0.75 + next() * 0.5), out = wide * (0.6 + next() ** 2 * reach)
    const from = at(t, side * half(t) * 0.6), bend = turn - side * (0.1 + next() * 0.35)
    const mid = [from[0] + Math.cos(turn) * out * 0.55, from[1] + Math.sin(turn) * out * 0.55]
    tapered(g, [from, mid, [mid[0] + Math.cos(bend) * out * 0.45, mid[1] + Math.sin(bend) * out * 0.45]], wide * 0.24, wide * 0.05)
  }
  g.strokeStyle = 'rgba(232,239,236,0.3)'
  beam(g, wide * 0.16, ...Array.from({ length: 13 }, (_, i) => at(0.02 + (i / 12) * 0.95, lit * half(i / 12) * 0.8)))
}
// The roots of a tree that was torn out: a flat clod of earth that stands on its edge. Most of the broken roots run along it,
// a few stand out of its face. `r` is half of its height.
function plate(g, next, x, y, angle, r) {
  const at = (u, v) => [x - (Math.cos(angle) * u + Math.sin(angle) * v) * r, y - (Math.sin(angle) * u - Math.cos(angle) * v) * r]
  const lens = (thick) => (_, i) => [thick * (1 - ((i - 6) / 6) ** 2) ** 0.7 * (0.75 + next() * 0.45), (i - 6) / 6]
  const face = Array.from({ length: 13 }, lens(0.4)), back = Array.from({ length: 13 }, lens(-0.2)).reverse()
  shape(g, ...[...face, ...back].map(([u, v]) => at(u, v)))
  for (let i = 0; i < 16; i++) {
    const along = i < 11, side = i % 2 ? 1 : -1, path = [], long = along ? 0.35 + next() * 0.7 : 0.2 + next() * 0.4
    let [u, v] = along ? [next() * 0.18, side * (0.5 + next() * 0.35)] : [0.26, (next() - 0.5) * 1.1]
    let turn = along ? side * (1.05 + next() * 0.55) : (next() - 0.5) * 1.2
    for (let k = 0; k < 6; k++) {
      path.push(at(u, v))
      u += (Math.cos(turn) * long) / 5
      v += (Math.sin(turn) * long) / 5
      turn += (next() - 0.45) * 0.7 * side
    }
    tapered(g, path, r * (0.1 + next() * 0.08), r * 0.02)
  }
}
const INK = 'rgb(36,43,41)'
// Things of one row are painted together and laid on the picture with one strength, so that none shines through another.
function together(g, strength, draw) {
  const image = canvas(g.canvas.width, g.canvas.height), own = image.getContext('2d')
  own.setTransform(g.getTransform())
  own.lineCap = 'round'
  own.fillStyle = INK
  draw(own)
  g.save()
  g.resetTransform()
  g.globalAlpha = strength
  g.drawImage(image, 0, 0)
  g.restore()
  drop(image)
}
function fade(g, color, top, low, ...stops) {
  const fill = g.createLinearGradient(0, top, 0, low)
  for (const [stop, a] of stops) fill.addColorStop(stop, `rgba(${color},${a})`)
  return fill
}
function earth(g, from, to, ground, strength) {
  const line = []
  for (let x = from; x <= to; x += 0.06) line.push([x, -ground(x)])
  g.fillStyle = fade(g, '36,43,41', -2.4, 1.2, [0, strength], [0.6, strength], [1, 0])
  shape(g, [from, 1.2], ...line, [to, 1.2])
}
function mist(g, from, to, top, low, strength) {
  g.fillStyle = fade(g, '190,199,195', top, low, [0, 0], [0.65, strength], [1, 0])
  g.fillRect(from, top, to - from, low - top)
}

const UP = -Math.PI / 2
// What became of a tree. `side` is where it fell to, `rise` the slope of the ground on that side.
const KINDS = {
  // Broken off at the height of a man; the upper part has come down away from the star and still hangs on the stump.
  snapped(g, next, { x, y, side, size, rise }) {
    const tall = size * (0.3 + next() * 0.14), wide = size * 0.095, lean = UP + side * 0.09, lit = -side
    const down = Math.asin(Math.min(0.9, (tall + wide) / size)) - rise
    bole(g, next, { x, y: y + 0.06, angle: lean, long: tall + 0.06, wide, thin: 0.84, stubs: 1, lit })
    bole(g, next, {
      x: x + Math.cos(lean) * tall - side * wide * 0.3, y: y + Math.sin(lean) * tall + wide * 0.35, angle: side > 0 ? down : Math.PI - down,
      long: size, wide: wide * 0.78, thin: 0.42, stubs: 8, bow: side * 0.025, lit,
    })
  },
  // Torn out with its roots.
  torn(g, next, { x, y, side, size, rise }) {
    const tilt = rise + 0.03 + next() * 0.05, angle = side > 0 ? -tilt : Math.PI + tilt, wide = size * 0.085
    bole(g, next, { x, y: y - wide * 0.6, angle, long: size, wide, thin: 0.42, stubs: 9, reach: 2.6, lit: -side })
    plate(g, next, x, y - wide * 1.1, angle, size * 0.17)
  },
  stump(g, next, { x, y, side, size }) {
    bole(g, next, { x, y: y + 0.06, angle: UP + side * (0.05 + next() * 0.12), long: size * (0.25 + next() * 0.3), wide: size * 0.1, thin: 0.8, stubs: 2, lit: -side })
  },
}
// A misty ridge and the trees on it: place, kind and size.
function ridge(g, next, crest, tone, trees, from = -11, to = 11) {
  earth(g, from, to, crest, tone * 0.5)
  together(g, tone, (own) => {
    for (const [x, side, kind, size] of trees)
      KINDS[kind](own, next, { x, y: -crest(x), side, size, rise: Math.atan2(crest(x + side * size * 0.8) - crest(x), size * 0.8) })
  })
  mist(g, from, to, -2.6, 1, 0.26)
}
// Trees at about equal distances. `way` tells to which side they fell, 0 where there is none.
function strew(next, from, to, gap, size, way) {
  const list = []
  for (let x = from + next() * gap; x < to; x += gap * (0.6 + next() * 0.8))
    if (way(x)) list.push([x, way(x), ['torn', 'snapped', 'torn', 'stump'][Math.floor(next() * 4)], size * (0.75 + next() * 0.5)])
  return list
}
const bowl = (low, high) => (x) => low + high * smooth((Math.abs(x) - 1) / 7) + rough(x * 0.75, low * 9) * 0.07 + rough(x * 2.9, low * 5) * 0.025
// All round the star the ridges go up, and everything on them points outwards.
function ridges(g, next) {
  const outwards = (x) => (Math.abs(x) < 1.8 ? 0 : Math.sign(x))
  for (const [low, high, size, tone, gap] of [[0.75, 1.5, 1.25, 0.22, 1.15], [0.5, 1.3, 1.5, 0.31, 1.5], [0.22, 1.1, 1.8, 0.4, 2]])
    ridge(g, next, bowl(low, high), tone, strew(next, -11, 11, gap, size, outwards))
}
// Behind the drum one is farther to the right of the star, and everything lies in one direction.
function beyond(g, next) {
  for (const [low, size, tone, gap] of [[0.42, 1.2, 0.17, 1.5], [0.16, 1.5, 0.24, 2], [-0.12, 1.8, 0.31, 2.6]])
    ridge(g, next, (x) => low + rough(x * 0.45, low * 9) * 0.2 + rough(x * 2.3, low * 5) * 0.03, tone, strew(next, -10, 10, gap, size, () => 1))
}
// Right behind the star the blow came from above: there the trunks still stand, without crowns. Their places and heights: on every
// screen the star and the irons of the masts have to stand in the gaps between them.
const POLES = [[-3.62, 2.4], [-3.2, 3.6], [-1.66, 2.3], [-0.72, 3.7], [3.02, 3.4], [3.9, 2.2], [4.5, 3]]
function poles(g, next) {
  together(g, 0.4, (own) => {
    for (const [x, long] of POLES)
      bole(own, next, {
        x, y: 0.2, angle: UP + x * 0.035 + (next() - 0.5) * 0.03, long, wide: 0.085 + next() * 0.045,
        thin: 0.5, stubs: 5, reach: 1.5, lit: x > 0 ? -1 : 1,
      })
  })
  // Their feet stand in the mist.
  g.globalCompositeOperation = 'destination-out'
  g.fillStyle = fade(g, '0,0,0', -1.5, 0, [0, 0], [1, 1])
  g.fillRect(-6, -1.5, 12, 3)
  g.globalCompositeOperation = 'source-over'
}
// The nearest wrecks frame the clearing on both sides.
function wrecks(g, next) {
  ridge(g, next, bowl(0.5, 2.1), 0.4, [
    [-4.9, -1, 'stump', 2.2], [-6.4, -1, 'torn', 2.4], [-7.9, -1, 'snapped', 2.4], [-9.4, -1, 'torn', 2.6],
    [4.75, 1, 'torn', 2.2], [6.6, 1, 'stump', 2.4], [7.6, 1, 'snapped', 2.4], [9.4, 1, 'torn', 2.6],
  ])
  ridge(g, next, bowl(0.05, 2), 0.64, [
    [-5.5, -1, 'snapped', 2.8], [-7.4, -1, 'torn', 3], [-9.6, -1, 'snapped', 3], [5.5, 1, 'torn', 3], [7.7, 1, 'snapped', 2.9], [9, 1, 'torn', 3],
  ])
}

// Each picture stands as far behind the star as its `p` tells: 1 would be the plane of the path. `from` and `to` are the
// distances of the camera from the star between which the mist takes it.
// Between the star and the drum it lies on, as long as the way there is.
const HALF = (DRUM.x - STAR.x) / 2
const PICTURES = {
  ridges: { at: STAR.x, p: 0.14, left: 11, right: 11, high: 4, low: 1.2, sharp: 92, blur: 1.2, from: 6, to: 11, draw: ridges },
  beyond: { at: DRUM.x, p: 0.14, left: 10, right: 10, high: 4, low: 1.2, sharp: 92, blur: 1.4, from: 4, to: 8, draw: beyond },
  poles: { at: STAR.x, p: 0.17, left: 5, right: 5.5, high: 5, low: 0.8, sharp: 92, blur: 1.2, from: 6, to: 11, draw: poles },
  wrecks: { at: STAR.x, p: 0.3, left: 11, right: 11, high: 5.4, low: 1, sharp: 96, blur: 1.1, from: 6, to: 11, draw: wrecks },
  between: { at: STAR.x + HALF, p: 0.14, left: 11, right: 11, high: 4, low: 1.2, sharp: 92, blur: 1.4, from: HALF - 10, to: HALF - 5, draw: beyond },
}
// On a very wide screen the ends of a picture come into view: there it is lost in the mist.
function fadeSides(g, left, right, high, low) {
  const fill = g.createLinearGradient(-left, 0, right, 0), soft = 2.4 / (left + right)
  for (const [stop, a] of [[0, 0], [soft, 1], [1 - soft, 1], [1, 0]]) fill.addColorStop(stop, `rgba(0,0,0,${a})`)
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = fill
  g.fillRect(-left, -high, left + right, high + low)
}
export function createFall() {
  const images = Object.fromEntries(Object.entries(PICTURES).map(([name, { left, right, high, low, sharp, blur, draw }], i) => {
    const image = canvas((left + right) * sharp, (high + low) * sharp), g = image.getContext('2d')
    g.setTransform(sharp, 0, 0, sharp, left * sharp, high * sharp)
    draw(g, random(815 + i * 401))
    fadeSides(g, left, right, high, low)
    return [name, soften(image, blur)]
  }))
  return function draw(name, g, w, h, camera, scale) {
    const { at, p, left, right, high, low, from, to } = PICTURES[name], alpha = 1 - smooth((Math.abs(camera.x - at) - from) / (to - from))
    if (!alpha) return
    const x = w / 2 + (at - camera.x) * p * scale, y = h * HORIZON - (UPPER - camera.y) * p * scale
    g.globalAlpha = alpha
    g.drawImage(images[name], x - left * scale, y - high * scale, (left + right) * scale, (high + low) * scale)
    g.globalAlpha = 1
  }
}
