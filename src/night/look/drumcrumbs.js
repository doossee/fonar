import { DRUM } from '../drum.js'
import { G } from '../units.js'
import { any } from './air.js'
import { clamp, mix, near } from './ease.js'
import { INK } from './parts.js'

// Crumbs of the rock lie on the hide: x from the axis of the drum, y from where the hide is when the drum lies on its springs.
// They lie in two zones beside the boots of the child who stamps, and each stays on its own side.
const COUNT = 10, ZONE = [0.3, 0.66]
// A crumb leaves the hide with this share of the speed with which they meet.
export const BOUNCE = 0.3
// Slower than this against the hide a crumb does not leave it, or stays on it.
const LAZY = 0.5
const anywhere = (side) => side * any(...ZONE)

export const createCrumbs = () => Array.from({ length: COUNT }, (_, i) => {
  const x = anywhere(i % 2 ? 1 : -1), size = any(0.008, 0.017)
  return {
    x, to: x, y: 0, vx: 0, vy: 0, turn: any(0, 6), spin: 0, loose: false, size,
    corners: Array.from({ length: 6 }, (_, k) => [k + any(0, 0.4), size * any(0.8, 1.2)]),
  }
})
// Leaves the hide, which itself goes up with the speed `rise`, `apart` faster than it.
function leave(crumb, rise, apart) {
  Object.assign(crumb, { loose: true, vy: rise + apart, vx: ((crumb.to - crumb.x) * 0.8 * G) / (2 * apart), spin: any(-9, 9) })
}
// Throws up what lies on the hide. `speed` tells how fast, by how much the hide gives way there: 1 in the middle, 0 at the rim.
export function throwCrumbs(crumbs, speed) {
  for (const crumb of crumbs) {
    if (crumb.loose) continue
    const up = speed(1 - Math.abs(crumb.x) / DRUM.half) * any(0.85, 1)
    // The higher it flies the further it gets.
    crumb.to = mix(crumb.x, anywhere(Math.sign(crumb.x)), clamp(up / 3) ** 2)
    leave(crumb, 0, up)
  }
}
// `top` gives the height of the hide at a place, `rise` is its speed upwards, `jerk` how much faster it has just become.
// While the blow lasts it is `pressed` against everything that lies on it.
export function moveCrumbs(crumbs, { top, rise, jerk, pressed }, dt) {
  // What lies on the hide goes on with its old speed when the hide stops, and is thrown up when the hide comes against it.
  const apart = jerk > 0 ? jerk * BOUNCE : -jerk
  for (const crumb of crumbs) {
    if (!crumb.loose && !pressed && apart > LAZY) leave(crumb, rise, apart)
    if (crumb.loose) fly(crumb, dt)
    const low = top(crumb.x), again = crumb.loose && !pressed ? (rise - crumb.vy) * BOUNCE : 0
    if (crumb.loose && crumb.y > low && !pressed) continue
    Object.assign(crumb, { y: low, loose: false })
    if (again > LAZY) leave(crumb, rise, again)
    else roll(crumb, dt)
  }
}
function fly(crumb, dt) {
  crumb.x += crumb.vx * dt
  crumb.y += crumb.vy * dt - (G * dt * dt) / 2
  crumb.vy -= G * dt
  crumb.turn += crumb.spin * dt
}
function roll(crumb, dt) {
  const x = near(crumb.x, crumb.to, 7, dt)
  crumb.turn -= (x - crumb.x) / crumb.size
  crumb.x = x
}
export function drawCrumbs({ g }, crumbs) {
  g.fillStyle = INK
  g.beginPath()
  for (const { x, y, turn, size, corners } of crumbs) {
    corners.forEach(([a, r], i) => {
      const px = x + Math.cos(a + turn) * r, py = y + size * 0.6 + Math.sin(a + turn) * r * 0.8
      if (i) g.lineTo(px, py)
      else g.moveTo(px, py)
    })
    g.closePath()
  }
  g.fill()
}
