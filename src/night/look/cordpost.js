// The short post with an iron arm from which the red tassel hangs, where a place has no other post for it.
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { wind } from './parts.js'
import { rect, ring } from './shapes.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'

// `x` is how far the cord hangs from the post, to the right of it if positive; `y` is the arm, `long` the length of the cord.
export const ARM = { x: 0.14, y: 1.92, long: 0.66 }
// `top` is the height of the post, `eye` that of the ring for the wire, if it runs through one.
export function cordPost({ seed, x = ARM.x, y = ARM.y, top = 2.05, eye = null }) {
  const way = Math.sign(x)
  return piece(join(
    timber([0, -0.25], [0, top], 0.08, { seed, end: 0.06, knots: 2, wear: 0.07 }),
    { solids: [rect(Math.min(0, x - 0.025), y - 0.013, Math.max(0, x + 0.025), y + 0.013), [[way * 0.02, y - 0.14], [way * 0.045, y - 0.14], [x - way * 0.01, y], [x - way * 0.045, y]], ...(eye === null ? [] : [ring(0, eye, 0.03, 8)])] },
    strap(-0.05, y - 0.035, 0.05, y + 0.035, [[0, y]]), strap(-0.052, 0.03, 0.052, 0.1),
  ))
}
// Where the hand holds the tassel of the post that stands at `at`, `high`.
export const postGrip = (at, high, pulled, { x, y, long } = ARM) => ({ x: at + x, y: high + tasselGrip(y, long, TUG * pulled) })
// In the frame of the post, which stands at `at` in the world.
export function drawCordPost(pen, post, at, pulled, time, { x, y, long } = ARM) {
  drawPiece(pen, post)
  drawTassel(pen, x, y, long, TUG * pulled, wind(time, at) * 0.014)
}
