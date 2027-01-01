import { HEIGHT, KINDS, canvas, limb, soften, tree } from './forest.js'
import { random } from './parts.js'
import { AT } from '../way.js'

// Dark shapes right in front of the camera, out of focus. They pass faster than the path and stand only between the
// puzzles, where nothing has to be read. HEIGHT units fill the screen from top to bottom; a picture has MARGIN units more
// above it, so that no cut edge comes into view when the camera rises.
const DEPTH = 1.6
const MARGIN = 160
const INK = '#020303'
// From the path up to the middle of the view, in metres.
export const EYE = 1.87

// A leaf has the shape of a lens; `long` is its length.
function leaf(g, x, y, angle, long) {
  const along = Math.cos(angle) * long, down = Math.sin(angle) * long
  g.beginPath()
  g.moveTo(x, y)
  for (const side of [1, -1]) {
    const to = side > 0 ? [x + along, y + down] : [x, y]
    g.quadraticCurveTo(x + along * 0.45 - down * 0.36 * side, y + down * 0.45 + along * 0.36 * side, ...to)
  }
  g.fill()
}
// Leaves sit on a hanging twig by turns left and right, far enough from each other for light to come through.
function twig(g, x, y, angle, count, next) {
  const bend = (next() - 0.5) * 0.14
  let a = angle
  for (let i = 0; i < count; i++) {
    g.lineWidth = 9 - (6.5 * i) / count
    g.beginPath()
    g.moveTo(x, y)
    a += bend
    x += Math.cos(a) * 25
    y += Math.sin(a) * 25
    g.lineTo(x, y)
    g.stroke()
    leaf(g, x, y, a + (i % 2 ? 0.95 : -0.95) + (next() - 0.5) * 0.5, 44 - (16 * i) / count)
  }
  leaf(g, x, y, a, 34)
}
// `blur` is the softness in units of the picture, `alpha` its strength on the screen.
const SHAPES = {
  trunk: {
    wide: 900, blur: 9, alpha: 1,
    draw(g, next) {
      g.translate(0, -MARGIN)
      tree(g, 450, () => 1010 + MARGIN, 120, { ...KINDS.oak, limbs: 5, from: 60, to: 540, reach: [150, 280], thick: 0.26 }, next, [])
    },
  },
  boughs: {
    wide: 1100, blur: 5, alpha: 0.86,
    draw(g, next) {
      const places = []
      for (const [x, angle, length, width] of [[470, 2.6, 330, 26], [520, 0.5, 300, 22], [1120, 2.55, 260, 20]])
        limb(g, x, -190, angle, length, width, next, { twist: 0.3, lift: 0.01, twigs: 0.3 }, places)
      for (const [x, y] of places) twig(g, x, y, Math.PI / 2 + (next() - 0.5) * 0.9, 3 + Math.floor(next() * 4), next)
    },
  },
}
// `x` and `top` are the place in the world and the level of the path there.
const PLACES = [
  ['boughs', AT.belts + 9.6, 0], ['boughs', AT.forest + 6, 2.7], ['trunk', AT.forest + 9.4, 0], ['trunk', AT.slope + 21.3, 3.4],
]

function paint({ wide, blur, draw }, seed) {
  const image = canvas(wide + MARGIN * 2, HEIGHT + MARGIN), g = image.getContext('2d')
  g.translate(MARGIN, MARGIN)
  g.fillStyle = g.strokeStyle = INK
  draw(g, random(seed))
  return soften(image, blur)
}
export function createCurtain() {
  const images = Object.fromEntries(Object.entries(SHAPES).map(([name, shape], i) => [name, paint(shape, 5 + i)]))
  return function draw(g, w, h, camera, scale, time) {
    const size = h / HEIGHT
    for (const [name, x, top] of PLACES) {
      const image = images[name], at = w / 2 + (x - camera.x) * scale * DEPTH, half = (image.width * size) / 2
      if (at < -half || at > w + half) continue
      const hangs = name === 'boughs', rise = Math.min(MARGIN * 0.75 * size, (camera.y - top - EYE) * scale * DEPTH)
      g.save()
      g.globalAlpha = SHAPES[name].alpha
      // What hangs from above sways the more, the lower it is.
      g.transform(1, 0, hangs ? Math.sin(time * 0.7 + x) * 0.012 : 0, 1, at - half, (hangs ? rise : Math.max(0, rise)) - MARGIN * size)
      g.drawImage(image, 0, 0, image.width * size, image.height * size)
      g.restore()
    }
  }
}
