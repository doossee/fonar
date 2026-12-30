import { TAU } from '../units.js'
import { follow } from './shapes.js'

// Things that were lost long ago and lie in the soil. Each draws its lines round (x, y) into a path.
const shell = (path, x, y) => {
  for (let t = 0; t < 17; t += 0.4) {
    const r = 0.17 * Math.exp(-0.13 * t), px = x + Math.cos(t) * r, py = y + Math.sin(t) * r
    if (t) path.lineTo(px, py)
    else path.moveTo(px, py)
  }
  for (let t = 0; t < 7; t += 0.45) {
    const r = 0.17 * Math.exp(-0.13 * t)
    follow(path, [[x + Math.cos(t) * r, y + Math.sin(t) * r], [x + Math.cos(t) * r * 0.62, y + Math.sin(t) * r * 0.62]])
  }
}
const fish = (path, x, y) => {
  follow(path, [[x - 0.24, y], [x + 0.2, y + 0.04]])
  for (let i = 0; i < 8; i++)
    for (const s of [-1, 1]) follow(path, [[x - 0.17 + i * 0.042, y + i * 0.004], [x - 0.2 + i * 0.042, y + s * (0.075 - Math.abs(i - 3) * 0.013)]])
  follow(path, [[x + 0.2, y + 0.04], [x + 0.27, y + 0.09], [x + 0.35, y + 0.045], [x + 0.27, y], [x + 0.2, y + 0.04]])
  follow(path, [[x - 0.24, y], [x - 0.33, y + 0.06], [x - 0.31, y], [x - 0.33, y - 0.06], [x - 0.24, y]])
}
const cog = (path, x, y) => {
  path.moveTo(x + 0.13, y)
  path.arc(x, y, 0.13, 0, TAU)
  path.moveTo(x + 0.045, y)
  path.arc(x, y, 0.045, 0, TAU)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU, at = (turn, r) => [x + Math.cos(a + turn) * r, y + Math.sin(a + turn) * r]
    follow(path, [at(-0.12, 0.13), at(-0.07, 0.17), at(0.07, 0.17), at(0.12, 0.13)])
  }
}
const key = (path, x, y) => {
  path.moveTo(x - 0.05, y)
  path.arc(x - 0.11, y, 0.06, 0, TAU)
  const bit = [[0.18, 0.012], [0.18, -0.07], [0.15, -0.07], [0.15, -0.012], [0.11, -0.012], [0.11, -0.055], [0.085, -0.055], [0.085, -0.012]]
  follow(path, [[-0.05, 0.012], ...bit, [-0.05, -0.012]].map(([u, v]) => [x + u, y + v]))
}
export const RELICS = [shell, fish, cog, key]
