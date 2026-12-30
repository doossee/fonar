import { area, LOG } from '../world.js'
import { nearMachine } from '../sim.js'
import { TAU } from '../units.js'
import { fraction } from './ease.js'
import { rgba, rough } from './parts.js'

const KEY = 0.2, ARROWS = { '←': [-1, 0], '→': [1, 0], '↑': [0, 1] }
// The outline of a key drawn by hand: the corners are round and the sides are not quite straight.
const CAP = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * TAU, c = Math.cos(a), s = Math.sin(a)
  const far = (KEY / Math.max(Math.abs(c), Math.abs(s))) ** 0.6 * KEY ** 0.4 * (1 + rough(i * 0.9, 4) * 0.025)
  return [c * far, s * far]
})
function keycap(g, chalk, x, y, label, alpha) {
  const at = CAP.map(([dx, dy]) => [x + dx, y + dy])
  g.save()
  g.globalAlpha = alpha
  g.fillStyle = 'rgba(6,8,8,0.72)'
  g.beginPath()
  for (const [px, py] of at) g.lineTo(px, py)
  g.fill()
  chalk.outline(at, 0.022)
  const way = ARROWS[label]
  if (way) chalk.arrow(x - way[0] * 0.115, y - way[1] * 0.115, way[0] * 0.23, way[1] * 0.23, undefined, 0.026)
  else chalk.text(x, y, label, { size: 0.26 })
  g.restore()
}
// Whether the button of the lantern is what the hero has to learn now.
export function callsLantern({ sim, near, learned }) {
  if (sim.star.state === 'hold') return learned.climb && !learned.slide
  const machine = nearMachine(sim)
  return machine ? !learned[machine] : !learned.use && !!near?.gifts.length
}
// The key for what the hero has not done yet, over their head. `raised` leaves room for the numbers of the lens.
export function drawKeys(g, chalk, { sim, near, time, learned, raised }, p) {
  const pulse = 0.85 + Math.sin(time * 3) * 0.15, y = p.y + (raised && area(sim) === 'belts' && learned.walk ? 1.6 : 1.25), calls = callsLantern({ sim, near, learned })
  const show = (x, height, label) => keycap(g, chalk, x, height, label, pulse)
  if (!learned.walk && time > 1.5) {
    show(p.x - 0.26, p.y + 1.25, '←')
    show(p.x + 0.26, p.y + 1.25, '→')
  } else if (sim.star.state === 'hold' && !(learned.climb && learned.slide)) {
    if (!learned.climb) show(p.x - 0.26, y, '↑')
    show(p.x + 0.26, y, 'E')
  } else if (calls) show(p.x, y, 'E')
  else if (!learned.jump && Math.abs(p.x - LOG.x) < 2) show(p.x, y, '↑')
}
// The thread between the lantern and the thing it can reach: drops of light run along it the way the property would go.
const DROPS = { apart: 0.12, speed: 0.4, r: 0.017 }
export function drawThread(g, from, to, color, gives, time) {
  const top = Math.max(from.y, to.y) + 0.35, middle = (from.x + to.x) / 2
  const at = (t) => {
    const a = (1 - t) ** 2, b = 2 * t * (1 - t), c = t * t
    return [a * from.x + b * middle + c * to.x, a * from.y + b * top + c * to.y]
  }
  g.strokeStyle = rgba(color, 0.2)
  g.lineWidth = 0.011
  g.beginPath()
  g.moveTo(from.x, from.y)
  g.quadraticCurveTo(middle, top, to.x, to.y)
  g.stroke()
  const count = Math.max(3, Math.round((Math.hypot(to.x - from.x, to.y - from.y) + 0.25) / DROPS.apart))
  for (let i = 0; i < count; i++) {
    const run = (i + fraction((time * DROPS.speed) / DROPS.apart)) / count, [x, y] = at(gives ? run : 1 - run)
    // They light up at one end and go out at the other.
    const shine = Math.sqrt(Math.sin(run * Math.PI))
    g.fillStyle = rgba(color, 0.95 * shine)
    g.beginPath()
    g.arc(x, y, DROPS.r * (0.55 + 0.45 * shine), 0, TAU)
    g.fill()
  }
}
