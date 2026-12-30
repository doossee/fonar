import { canvas } from './forest.js'
import { along, steps } from './lines.js'
import { tube } from './outline.js'
import { INK, random, rgba, rough } from './parts.js'
import { pathOf } from './shapes.js'

// How an oak grows. A limb is a list of [x, y, radius] outwards; it is crooked and a little rough.
export const limb = (list) => steps(0, list.length - 1, (list.length - 1) * 7).map((at) => {
  const [x, y, r] = along(list.map((point, i) => [i, ...point]), at)
  return [x + rough(at * 1.5, y) * 0.014, y + rough(at * 1.3, x) * 0.014, r * (1 + rough(at * 1.9, r * 90) * 0.08)]
})
const next = random(406)
// A twig turns at every bud, and there a smaller one leaves it, as long as there is room for it.
function twig([x, y], turn, long, wide) {
  const line = [[x, y, wide]], smaller = [], buds = 5
  for (let i = 1; i <= buds; i++) {
    const side = i % 2 ? 1 : -1, left = wide * (1 - (0.8 * i) / buds)
    turn += side * (0.12 + next() * 0.34)
    x += (Math.cos(turn) * long) / buds
    y += (Math.sin(turn) * long) / buds
    line.push([x, y, left])
    if (i > 1 && i < buds && long > 0.34) smaller.push(...twig([x, y], turn - side * (0.55 + next() * 0.4), long * (0.36 + next() * 0.26), left * 0.62))
  }
  return [tube(line), ...smaller]
}
// Twigs stand on both sides of a limb, the closer the nearer to its end, and the last one goes on where it ends.
export const twigsOf = (line) => [0.45, 0.6, 0.72, 0.82, 0.91, 1].flatMap((share, i) => {
  const at = Math.min(line.length - 2, Math.floor(share * line.length)), [x, y, r] = line[at], [bx, by] = line[at + 1], ahead = Math.atan2(by - y, bx - x)
  if (share === 1) return twig([bx, by], ahead, 0.7, line.at(-1)[2])
  return twig([x, y], ahead + (i % 2 ? 1 : -1) * (0.55 + next() * 0.4), 0.55 + next() * 0.6, Math.min(0.024, r * 0.5))
})

const LIMBS = [
  [[163.4, 8, 0.24], [162.9, 8.6, 0.19], [162.2, 8.98, 0.145], [161.5, 9.1, 0.115], [160.75, 9.45, 0.08], [160.1, 9.95, 0.05], [159.6, 10.6, 0.028], [159.3, 11.3, 0.01]],
  [[163.8, 9, 0.2], [164.3, 9.6, 0.15], [164.95, 9.95, 0.11], [165.5, 10.5, 0.075], [166.2, 10.85, 0.045], [166.7, 11.5, 0.012]],
  [[163.5, 9.8, 0.17], [163, 10.35, 0.13], [162.35, 10.6, 0.1], [161.9, 11.2, 0.07], [161.2, 11.5, 0.045], [160.8, 12.2, 0.012]],
  [[163.4, 9.9, 0.25], [163.32, 10.7, 0.19], [163.2, 11.4, 0.145], [163.3, 12.1, 0.11], [162.95, 12.9, 0.08], [162.9, 13.8, 0.05]],
  [[163.76, 9.9, 0.24], [163.8, 10.6, 0.18], [164.05, 11.2, 0.135], [163.98, 11.9, 0.1], [164.4, 12.6, 0.075], [164.5, 13.5, 0.045]],
].map(limb)
// From the height `BOX.low` on the crown is painted once, the upper end of the `trunk` with it: it goes up into the mist and is
// lost there.
export const BOX = { left: 158, right: 168, low: 7.5, top: 13.8, sharp: 128 }
export function crownWith(trunk) {
  const { left, right, low, top, sharp } = BOX, image = canvas((right - left) * sharp, (top - low) * sharp), g = image.getContext('2d')
  g.scale(sharp, -sharp)
  g.translate(-left, -top)
  g.fillStyle = INK
  g.fill(pathOf([trunk, ...LIMBS.map(tube), ...LIMBS.flatMap(twigsOf)], true))
  const mist = g.createLinearGradient(0, 8.8, 0, top)
  for (const [share, alpha] of [[0, 1], [0.3, 0.78], [0.6, 0.42], [0.85, 0.13], [1, 0]]) mist.addColorStop(share, rgba([0, 0, 0], alpha))
  g.globalCompositeOperation = 'destination-in'
  g.fillStyle = mist
  g.fillRect(left, low, right - left, top - low)
  return image
}
