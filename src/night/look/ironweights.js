import { assemble, both } from './carpentry.js'
import { random } from './parts.js'
import { mirror, ring } from './shapes.js'

// A weight in its own frame hangs from the place where its ring lies on the hook.
const EYE = { y: -0.034, in: 0.034, out: 0.052 }
const FOOT = EYE.y + EYE.out - 0.35
export function casting(seed) {
  const next = random(seed), chip = 0.004 + next() * 0.01, side = next() < 0.5 ? 1 : -1
  const half = [[0, FOOT], [0.13, FOOT], [0.14, FOOT + 0.007], [0.142, FOOT + 0.016], [0.142, FOOT + 0.042], [0.132, FOOT + 0.052], [0.124, -0.148],
    [0.132, -0.138], [0.132, -0.112], [0.122, -0.102], [0.052, -0.098], [0.036, -0.086], [0.032, -0.066], [0, -0.066]]
  // Each was dropped on an upper corner once, so the castings are not all alike.
  const outline = [...half, ...mirror(half).slice(1, -1)].map(([x, y]) => (x === 0.122 * side ? [x - chip * side, y - chip * 0.5] : [x, y]))
  const panel = [[-0.092, -0.272], [0.092, -0.272], [0.098, -0.266], [0.094, -0.162], [0.088, -0.156], [-0.088, -0.156], [-0.094, -0.162], [-0.098, -0.266], [-0.092, -0.272]]
  const pits = Array.from({ length: 22 }, () => [(next() - 0.5) * 0.24, FOOT + 0.01 + next() * 0.21])
    .filter(([x, y]) => Math.abs(x) > 0.1 || y < -0.28 || y > -0.15)
  return assemble([{
    shapes: [outline, ring(0, EYE.y, EYE.out, 24)], holes: [ring(0, EYE.y, EYE.in, 18)],
    lines: [...both([[0, FOOT + 0.047], [0.134, FOOT + 0.047]]), ...both([[0, -0.143], [0.126, -0.143]]), panel], nails: pits,
  }])
}
