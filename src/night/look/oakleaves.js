import { TAU } from '../units.js'
import { clamp, smooth } from './ease.js'
import { INK, random, wind } from './parts.js'
import { tube } from './outline.js'
import { pathOf } from './shapes.js'
import { placeOnBough } from './bough.js'

// What grows on the bough of the oak: twigs with the last leaves of the year, and old lichen that hangs in threads.
const LEAF = new Path2D('M0 0C0.012 0.004 0.016 0.008 0.022 0.018C0.03 0.024 0.034 0.014 0.038 0.013C0.044 0.024 0.05 0.036 0.06 0.034C0.068 0.03 0.064 0.018 0.07 0.016'
  + 'C0.078 0.024 0.086 0.03 0.094 0.024C0.098 0.018 0.096 0.012 0.1 0.01C0.108 0.012 0.118 0.01 0.121 0C0.118 -0.01 0.108 -0.012 0.1 -0.01C0.096 -0.012 0.098 -0.018 0.094 -0.024'
  + 'C0.086 -0.03 0.078 -0.024 0.07 -0.016C0.064 -0.018 0.068 -0.03 0.06 -0.034C0.05 -0.036 0.044 -0.024 0.038 -0.013C0.034 -0.014 0.03 -0.024 0.022 -0.018C0.016 -0.008 0.012 -0.004 0 0Z')
const VEIN = new Path2D('M0.004 0L0.112 0M0.036 0L0.056 0.024M0.036 0L0.056 -0.024M0.068 0L0.088 0.018M0.068 0L0.088 -0.018')

// A twig bends a little at every bud, and two smaller ones leave it. A leaf hangs at the end of each, a few more at its own end.
function twigOf({ x, side, angle, long, width, seed, leaves }) {
  const next = random(seed), shoots = [], bunch = []
  const grow = (from, turn, length, wide, buds) => {
    const line = [[...from, wide]]
    let a = turn, [px, py] = from
    for (let i = 1; i <= buds; i++) {
      a += (i % 2 ? 1 : -1) * (0.14 + next() * 0.24)
      px += (Math.cos(a) * length) / buds
      py += (Math.sin(a) * length) / buds
      line.push([px, py, wide * (1 - (0.75 * i) / buds)])
      if (buds > 3 && (i === 1 || i === 3)) grow([px, py], a + (i === 1 ? 0.5 : -0.65) - next() * 0.3, length * (0.3 + next() * 0.28), wide * 0.55, 2)
    }
    shoots.push(tube(line))
    bunch.push([px, py, a])
  }
  grow([0, 0], angle, long, width, 5)
  const hung = Array.from({ length: leaves }, (_, i) => {
    const [px, py, a] = bunch.at(-1 - i) ?? bunch.at(-1), turn = a + (i % 2 ? 1 : -1) * (i < 3 ? 0.25 + next() * 0.7 : 0.9 + next() * 0.4)
    return { x: px, y: py, angle: turn - 0.75 * Math.cos(turn), size: 0.78 + next() * 0.34, phase: next() * TAU }
  })
  return { at: placeOnBough(x), side, path: pathOf(shoots, true), leaves: hung }
}
const TWIGS = [
  { x: 159.12, side: 0, angle: 2.75, long: 0.34, width: 0.012, seed: 4, leaves: 5 },
  { x: 159.45, side: -0.3, angle: -2.45, long: 0.25, width: 0.009, seed: 9, leaves: 4 },
  { x: 160.72, side: 0.4, angle: 1.95, long: 0.3, width: 0.01, seed: 15, leaves: 4 },
  { x: 161.6, side: 0.4, angle: 1.75, long: 0.44, width: 0.013, seed: 28, leaves: 5 },
  { x: 162.42, side: 0.4, angle: 1.85, long: 0.3, width: 0.011, seed: 33, leaves: 4 },
].map(twigOf)
const threads = random(77)
const LICHEN = [161.78, 162.3, 162.72].flatMap((x) => Array.from({ length: 4 }, () => (
  { at: placeOnBough(x + (threads() - 0.5) * 0.16), long: 0.07 + threads() ** 2 * 0.2, phase: threads() * TAU })))

function drawLeaf(pen, { x, y, angle, size }, open, alpha = 1) {
  pen.frame(x, y, angle, () => {
    const { g } = pen
    g.scale(size, size * open)
    g.globalAlpha = alpha
    g.fillStyle = INK
    g.fill(LEAF)
    if (pen.glow(0, 0) > 0.04) pen.tracePath(VEIN, 0.005, alpha)
    g.globalAlpha = 1
  })
}
// Two leaves come loose when somebody rushes past, `shaken` seconds ago: they sail down to the bank and lie there for a while.
const LOOSE = [{ x: 159.05, y: 6.35, after: 0.15, drift: 0.13, phase: 0.6 }, { x: 159.35, y: 6.3, after: 0.6, drift: 0.2, phase: 2.9 }]
// `lies` is the height of the bank on which they come down.
export function drawLoose(pen, shaken, lies) {
  for (const { x: x0, y: y0, after, drift, phase } of LOOSE) {
    const t = shaken - after, floor = lies + 0.012, falls = (y0 - floor) / 0.62 + 0.4
    if (t < 0 || t > falls + 4) continue
    const u = Math.min(t, falls), loose = smooth(u / 0.9) * smooth((falls - u) / 0.5), beat = u * 2.9 + phase
    const leaf = {
      x: x0 - drift * u + Math.sin(beat) * 0.2 * loose, y: Math.max(floor, y0 - 0.62 * (u - 0.4 * (1 - Math.exp(-u / 0.4)))),
      angle: 2.8 + Math.sin(beat) * 0.8 * loose, size: 1,
    }
    drawLeaf(pen, leaf, 0.35 + 0.65 * loose * Math.abs(Math.cos(beat / 2)), clamp(falls + 4 - t))
  }
}
// `put` tells where a place on the bough is, `shake` how much everything trembles, from 0 to 1.
export function drawGrowth(pen, put, shake, time) {
  const { g } = pen
  g.strokeStyle = INK
  g.lineWidth = 0.006
  g.beginPath()
  for (const { at, long, phase } of LICHEN) {
    const [x, y] = put(at, -0.46), blown = (wind(time, x + phase) * 0.22 + shake * Math.sin(time * 9 + phase) * 0.5) * long
    g.moveTo(x, y)
    g.quadraticCurveTo(x + 0.004, y - long * 0.55, x + blown, y - long)
  }
  g.stroke()
  TWIGS.forEach(({ at, side, path, leaves }, k) => {
    const [x, y] = put(at, side), sway = wind(time, x) * 0.03 + shake * 0.12 * Math.sin(time * 17 + k * 2)
    pen.frame(x, y, sway, () => {
      g.fillStyle = INK
      g.fill(path)
      for (const leaf of leaves) {
        const flutter = wind(time + leaf.phase * 0.3, x) * 0.16 + shake * 0.6 * Math.sin(time * 34 + leaf.phase * 5)
        drawLeaf(pen, { ...leaf, angle: leaf.angle + flutter }, 0.8 + 0.2 * Math.sin(time * 1.7 + leaf.phase))
      }
    })
  })
}
