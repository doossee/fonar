import { TAU } from '../units.js'
import { canvas, soften } from './forest.js'

// What the silhouettes far behind the path are drawn with. Units are those of the forest tiles.

export const shape = (g, ...points) => {
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.fill()
}
export const beam = (g, width, ...points) => {
  g.lineWidth = width
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
}
export const ring = (g, x, y, r, width) => {
  g.lineWidth = width
  g.beginPath()
  g.arc(x, y, r, 0, TAU)
  g.stroke()
}
export const cut = (g, draw) => {
  g.save()
  g.globalCompositeOperation = 'destination-out'
  draw()
  g.restore()
}
// A picture drawn once and softened by its distance. `sharp` is the size of the image for one unit.
export function paint(draw, { wide, high, blur, ink, sharp = 1 }) {
  const image = canvas(wide * sharp, high * sharp), g = image.getContext('2d')
  g.scale(sharp, sharp)
  g.fillStyle = g.strokeStyle = ink
  g.lineJoin = 'round'
  draw(g)
  return soften(image, blur * sharp)
}
