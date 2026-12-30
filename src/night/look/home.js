import { TAU } from '../units.js'
import { END_X } from '../world.js'
import { HEIGHT } from './forest.js'
import { beam, cut, paint, ring, shape } from './brush.js'
import { smooth } from './ease.js'

// Home: a house of logs on a low hill. It stands nearer than the ruins, and the view comes to rest before it.
// Lengths are in units of the forest tiles, measured from the middle of its threshold.
export const REST = END_X + 2.83
// The middle of the clearing at the end of the way. The trees of the backdrop have their places from here.
export const clearing = (w, h) => w / 2 + Math.min(w * 0.16, h * 0.2)
// On a low screen the house stands farther to the right, or the button in the middle of the last picture would lie on its roof.
const homeAt = (w, h) => Math.max(clearing(w, h), w / 2 + Math.min(w * 0.16, 125))
const HOME = { left: 520, wide: 1400, top: 400, high: 520, depth: 0.3, floor: 696, ink: '#434b49', dark: '#373e3c' }
// Left, top, width and height of the lit panes, and the number of their columns.
const PANES = [[-104, -146, 52, 62, 2], [34, -146, 76, 62, 3], [-15, -236, 30, 34, 2]]

// The ends of the split wood that is piled up beside the shed.
const WOOD = [6, 5, 4, 3].flatMap((count, row) =>
  Array.from({ length: count }, (_, i) => [270 + i * 17 + row * 8.5 + ((i * 5) % 3), -8 - row * 14.5]))
// Stops of a gradient of lamplight: where, and how strong.
const lit = (gradient, ...stops) => {
  for (const [stop, alpha] of stops) gradient.addColorStop(stop, `rgba(240,245,241,${alpha})`)
  return gradient
}

function hill(g) {
  const earth = g.createLinearGradient(0, -10, 0, 90)
  for (const [stop, alpha] of [[0, 1], [0.4, 1], [1, 0]]) earth.addColorStop(stop, `rgba(67,75,73,${alpha})`)
  g.fillStyle = earth
  g.beginPath()
  g.moveTo(-500, 90)
  g.bezierCurveTo(-330, 10, -210, -1, -60, -1)
  g.bezierCurveTo(120, -1, 260, 2, 420, 8)
  g.bezierCurveTo(600, 14, 760, 40, 860, 90)
  g.fill()
}
function walls(g) {
  shape(g, [-130, 6], [-130, -186], [0, -306], [130, -186], [130, 6])
  for (let i = 0; i < 11; i++)
    for (const side of [-1, 1]) {
      const long = 9 + ((i * 7 + side) % 4)
      g.beginPath()
      g.roundRect(side < 0 ? -130 - long : 124, -15 - i * 16.5, long + 6, 13, 4)
      g.fill()
    }
  const eaves = [[-172, -162], [-86, -242], [0, -325], [86, -243], [172, -162]]
  shape(g, ...eaves, [160, -152], [82, -228], [0, -304], [-82, -227], [-160, -152])
  shape(g, [62, -240], [63, -352], [57, -352], [57, -364], [99, -364], [99, -352], [93, -352], [92, -220])
  shape(g, [122, -136], [200, -120], [278, -106], [276, -95], [254, -98], [254, 6], [122, 6])
}
// What stands round the house: the wood for the stove, and a fence that runs away into the mist.
function yard(g) {
  for (const [x, y] of WOOD) {
    g.beginPath()
    g.arc(x, y, 8.6, 0, TAU)
    g.fill()
  }
  for (let i = 0; i < 13; i++) beam(g, 5.5, [408 + i * 36, 12 + i], [408 + i * 36 + ((i * 5) % 4) - 2, -52 + i - ((i * 3) % 7)])
  beam(g, 4, [400, -36], [560, -35], [860, -25])
  beam(g, 4, [400, -14], [560, -12], [860, -3])
}
// Seams between the logs and the boards, the ends of the split wood and the door with its little roof: darker than the wall.
function seams(g) {
  g.strokeStyle = 'rgba(12,14,14,0.36)'
  for (let i = 0; i < 17; i++) {
    const y = -17 - i * 16.5, half = Math.min(128, (306 + y) * 1.05 - 9)
    if (half > 8) beam(g, 1.6, [-half, y], [-half * 0.3, y + (i % 3) - 1], [half * 0.4, y], [half, y + (i % 2)])
  }
  for (let x = 146; x < 250; x += 15) beam(g, 1.6, [x, 4], [x + 1, -128 + (x - 122) * 0.17])
  for (const [x, y] of WOOD) ring(g, x, y, 4.5, 1.6)
  g.fillStyle = g.strokeStyle = HOME.dark
  shape(g, [-36, 0], [-36, -106], [10, -106], [10, 0])
  shape(g, [-54, -110], [-13, -134], [28, -110], [24, -103], [-13, -123], [-50, -103])
  for (const x of [-46, 20]) beam(g, 5, [x, 0], [x, -108])
  shape(g, [-60, 6], [-56, -7], [30, -7], [34, 6])
}
function panes(g) {
  cut(g, () => { for (const [x, y, w, h] of PANES) g.fillRect(x, y, w, h) })
  // The lamp stands low, so the light is strongest there. It is painted behind the wall and shines through the holes.
  g.save()
  g.globalCompositeOperation = 'destination-over'
  for (const [x, y, w, h] of PANES) {
    const lamp = g.createLinearGradient(0, y, 0, y + h)
    lamp.addColorStop(0, '#dde3de')
    lamp.addColorStop(0.7, '#fcfdfb')
    g.fillStyle = lamp
    g.fillRect(x - 4, y - 4, w + 8, h + 8)
  }
  g.restore()
  g.strokeStyle = g.fillStyle = HOME.dark
  for (const [x, y, w, h, columns] of PANES) {
    for (let i = 1; i < columns; i++) beam(g, 3.4, [x + (w * i) / columns, y], [x + (w * i) / columns, y + h])
    beam(g, 3.4, [x, y + h * 0.36], [x + w, y + h * 0.36])
    shape(g, [x - 7, y + h], [x + w + 7, y + h], [x + w + 5, y + h + 6], [x - 5, y + h + 6])
    shape(g, [x - 6, y - 7], [x + w + 6, y - 7], [x + w + 4, y], [x - 4, y])
  }
}
// The light goes into the mist round every window and falls on the ground before the house.
function shine(g) {
  for (const [x, y, w, h] of PANES) {
    const cx = x + w / 2, cy = y + h / 2, r = w * 2.1
    g.fillStyle = lit(g.createRadialGradient(cx, cy, 0, cx, cy, r), [0, 0.75], [0.3, 0.4], [0.65, 0.12], [1, 0])
    g.fillRect(cx - r, cy - r, r * 2, r * 2)
    if (y < -200) continue
    g.fillStyle = lit(g.createLinearGradient(0, y + h, 0, 26), [0, 0.42], [0.72, 0.16], [0.82, 0.3], [1, 0.85])
    shape(g, [x + 4, y + h], [x - w * 0.55, 26], [x + w * 1.55, 26], [x + w - 4, y + h])
  }
}
// Smoke over the chimney of the house: somebody is waiting there.
function smoke(g, time) {
  for (let i = 0; i < 9; i++) {
    const t = (time * 0.075 + i / 9) % 1, r = 9 + t * 44
    const x = 77 + t ** 1.3 * 130 + Math.sin(t * 7 + time * 0.3 + i) * 12 * t, y = -366 - t * 230
    const cloud = g.createRadialGradient(x, y, 0, x, y, r)
    cloud.addColorStop(0, `rgba(104,112,110,${0.42 * Math.min(1, t * 9) * (1 - t) ** 1.4})`)
    cloud.addColorStop(1, 'rgba(104,112,110,0)')
    g.fillStyle = cloud
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
}
export function createHome() {
  const { left, wide, top, high, depth, floor, ink } = HOME
  const picture = (draw, blur, sharp) => paint((g) => { g.translate(left, top); draw(g) }, { wide, high, blur, ink, sharp })
  const house = picture((g) => { yard(g); walls(g); seams(g); panes(g); hill(g) }, 1.1, 1.5), light = picture(shine, 9, 0.5)
  // `sight` is the distance in metres at which the mist hides what is drawn.
  function at(g, w, h, camera, scale, sight, draw) {
    const far = REST - camera.x, size = Math.min(h / HEIGHT, scale * 0.011)
    if (far >= sight) return
    const rise = Math.min(0, camera.y * scale * depth * 0.25 - h * 0.155)
    g.save()
    g.translate(homeAt(w, h) + far * scale * depth, rise + (floor * h * 1.24) / HEIGHT)
    g.scale(size, size)
    g.globalAlpha = 1 - smooth((far - sight + 5) / 5)
    draw()
    g.restore()
  }
  return {
    walls(g, w, h, camera, scale, time) {
      at(g, w, h, camera, scale, 14, () => {
        smoke(g, time)
        g.drawImage(house, -left, -top, wide, high)
      })
    },
    // The lamps are seen through the mist before the house itself, so they are drawn on top of the mist.
    lamps(g, w, h, camera, scale, time) {
      at(g, w, h, camera, scale, 17, () => {
        g.globalCompositeOperation = 'screen'
        g.globalAlpha *= 0.9 + 0.05 * Math.sin(time * 1.3) + 0.03 * Math.sin(time * 4.1)
        g.drawImage(light, -left, -top, wide, high)
      })
    },
  }
}
