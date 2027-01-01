import { UPPER } from '../world.js'
import { WHEEL } from '../wheel.js'
import { random } from './parts.js'
import { part, stamp } from './tackle.js'

const { x: X } = WHEEL
// Fallen leaves lie under the wheel, deepest where whoever is thrown comes down.
const HEAP = { from: X - 6.7, to: X + 3.9 }
const deep = (x) => 0.035 + 0.17 * Math.exp(-(((x - X - 2.6) / 0.75) ** 2)) + 0.08 * Math.exp(-(((x - X + 2.1) / 1.1) ** 2)) + 0.13 * Math.exp(-(((x - X + 6.3) / 0.7) ** 2))
const LEAVES = part(({ shape, line }) => {
  const next = random(77), { from, to } = HEAP
  const top = Array.from({ length: 90 }, (_, i) => from + ((to - from) * i) / 89)
  shape([...top.map((x) => [x, UPPER + deep(x) * 0.62]), [to, UPPER - 0.05], [from, UPPER - 0.05]])
  for (let i = 0; i < 520; i++) {
    const x = from + next() * (to - from), y = UPPER + deep(x) * (0.35 + next() * 0.65), a = (next() - 0.5) * 2.2, l = 0.035 + next() * 0.035, w = l * (0.4 + next() * 0.25)
    const at = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v]
    shape([at(-l, 0), at(-l * 0.2, w), at(l, 0), at(-l * 0.2, -w)])
    if (i % 5 === 0) line([at(-l * 0.8, 0), at(l * 0.8, 0)])
  }
})
export function drawLeaves(pen) {
  if (pen.sees(HEAP.from, HEAP.to)) stamp(pen, LEAVES, 0.008)
}
// How deep the leaves are where somebody comes down, 0 where there are none.
export const leavesAt = (x, y) => (x > HEAP.from && x < HEAP.to && y < UPPER + 0.2 ? deep(x) : 0)
