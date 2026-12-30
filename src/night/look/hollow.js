import { STAR } from '../star.js'
import { UPPER } from '../world.js'
import { shape } from './brush.js'
import { mod } from './ease.js'
import { FAR, edgeAt, paintFarWall } from './farwall.js'
import { steps } from './lines.js'
import { createShaft } from './shaftwall.js'

// What one sees through the land where it is open: the far side of the round pit of the star, which goes down into mist, and the
// back wall of the shaft in which the drum hangs. Both lie behind the plane of the path.

// The part of the height of the screen at which the camera looks.
export const HORIZON = 0.56
// The eye is so many metres in front of the path.
const EYE = 17.4
const near = (z) => EYE / (EYE + z)
// Where a point of the world is on the screen when it lies z metres behind the path.
const placer = (w, h, { x, y, scale }) => (px, py, z) => {
  const p = near(z) * scale
  return [w / 2 + (px - x) * p, h * HORIZON - (py - y) * p]
}
// The far wall is a half circle, and its picture shows it as it looks from right before the star. When the camera goes aside or
// up, every place moves by its own distance. A place of the wall: where it is in the picture, how high the edge is there, and how
// small the distance makes things.
const places = (count) => steps(0, Math.PI, count).map((a) => {
  const p = near(Math.sin(a) * FAR.r), x = -Math.cos(a) * FAR.r * p
  return { x, p, high: edgeAt(x) }
})
const SLICES = 22, CUTS = places(SLICES), EDGE = places(130)
const onWall = (w, h, { x, y, scale }) => (at, above) => [w / 2 + (at.x - (x - STAR.x) * at.p) * scale, h * HORIZON - ((UPPER - y) * at.p + above) * scale]
function drawFarWall(g, spot, scale, image) {
  const dots = g.getTransform().a, wide = image.width / 2
  // The slices meet exactly on a point of the screen, or thin lines would show between them.
  const corners = CUTS.map((at) => {
    const [x, y] = spot(at, FAR.above)
    return [Math.round(x * dots) / dots, y]
  })
  for (let i = 0; i < SLICES; i++) {
    const [x, y] = corners[i], [x2, y2] = corners[i + 1], from = wide + CUTS[i].x * FAR.sharp, long = (CUTS[i + 1].x - CUTS[i].x) * FAR.sharp
    if (x2 <= x) continue
    g.save()
    g.transform((x2 - x) / long, (y2 - y) / long, 0, scale / FAR.sharp, x, y)
    g.drawImage(image, from, 0, long, image.height, 0, 0, long, image.height)
    g.restore()
  }
}

// The brightness of the mist, by the distance from the star in metres: its light gets only so far into it.
const MIST = [[0, 210], [3, 194], [4.4, 164], [5.4, 128], [6.6, 84], [8.2, 42], [10.4, 13]]
const DEPTHS = 10.4
function drawPit(g, w, h, camera, time, { wall, haze }) {
  const place = placer(w, h, camera), spot = onWall(w, h, camera), { scale } = camera, side = STAR.wall + 0.3
  const [left] = place(STAR.x - side, 0, 0), [right] = place(STAR.x + side, 0, 0)
  if (right < 0 || left > w) return
  const [sx, sy] = place(STAR.x, STAR.y, 0)
  const light = g.createRadialGradient(sx, sy, 0, sx, sy, DEPTHS * scale)
  for (const [r, v] of MIST) light.addColorStop(r / DEPTHS, `rgb(${v - 3},${v + 4},${v + 1})`)
  g.save()
  g.beginPath()
  g.rect(left, 0, right - left, h)
  g.clip()
  g.fillStyle = light
  shape(g, [left, h], ...EDGE.map((at) => spot(at, at.high - 0.02)), [right, h])
  drawFarWall(g, spot, scale, wall)
  drawHaze(g, place, left, right, scale, time, haze)
  g.restore()
}
// Slow banks of haze lie one above the other in the pit. Height of the middle, metres; length, height, speed and strength.
const BANKS = [[-0.4, 11, 2.4, 0.07, 0.3, 0], [-2.1, 14, 3, -0.05, 0.34, 1], [-4.3, 12, 3.2, 0.09, 0.16, 0], [-6.4, 15, 3.4, -0.06, 0.07, 1]]
function drawHaze(g, place, left, right, scale, time, haze) {
  for (const [y, long, high, speed, alpha, kind] of BANKS) {
    const [, top] = place(0, y + high / 2, 1.5), wide = long * scale
    g.globalAlpha = alpha
    for (let x = left - mod(-time * speed * scale, wide); x < right; x += wide) g.drawImage(haze[kind], x, top, wide, high * scale)
  }
  g.globalAlpha = 1
}

export function createHollows(haze) {
  const pit = { wall: paintFarWall(), haze }, drawShaft = createShaft()
  return function draw(g, w, h, camera, time) {
    drawPit(g, w, h, camera, time, pit)
    drawShaft(g, placer(w, h, camera), w)
  }
}
