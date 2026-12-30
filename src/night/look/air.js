import { G, TAU } from '../units.js'
import { BELTS, LAND, PITS, waterAt } from '../world.js'
import { clamp, mod } from './ease.js'
import { INK, random, rgba, wind } from './parts.js'

// People who ask for less movement get no leaves, no moths and air that stands still; what the physics does stays, with
// fewer sparks and drops.
export const calm = matchMedia('(prefers-reduced-motion: reduce)')
export const fewer = (count) => (calm.matches ? count * 0.4 : count)

// Small pieces that fly: lists of them, their fall, and the streaks that they leave behind.
export const any = (a, b) => a + Math.random() * (b - a)
export function add(list, item, most) {
  if (list.length >= most) list.shift()
  list.push({ age: 0, ...item })
}
export function sweep(list, gone) {
  for (let i = list.length - 1; i >= 0; i--) if (gone(list[i])) list.splice(i, 1)
}
export function fly(p, dt) {
  p.age += dt
  p.vy -= G * dt
  p.x += p.vx * dt
  p.y += p.vy * dt
}
// Every streak is as long as the way of a moment and has one of two widths. None reaches below the `floor` of its piece.
export function drawStreaks(g, list, color, moment, width) {
  g.strokeStyle = color
  for (const thick of [false, true]) {
    g.lineWidth = thick ? width : width * 0.55
    g.beginPath()
    for (const p of list) {
      if (p.thick !== thick) continue
      g.moveTo(p.x, p.y)
      g.lineTo(p.x - p.vx * moment, Math.max(p.floor, p.y - p.vy * moment))
    }
    g.stroke()
  }
}

// Beyond the ends of the land there is nothing to come down on.
const NOWHERE = -20
export const floorAt = (x) => LAND.find(({ x0, x1 }) => x >= x0 && x <= x1)?.top ?? Math.max(NOWHERE, waterAt(x))

// A soft cloud made of many faint spots, `wide` times as long as it is high. Nothing of it touches the edge of the picture.
export function cloud(seed, wide, color, spots) {
  const next = random(seed * 977), high = 72, canvas = document.createElement('canvas'), g = canvas.getContext('2d')
  canvas.width = high * wide
  canvas.height = high
  g.scale(wide, 1)
  for (let i = 0; i < spots; i++) {
    const a = next() * TAU, d = Math.sqrt(next()) * 0.27 * high, long = 0.35 + 0.65 / wide, r = high * (0.09 + next() * 0.13)
    g.save()
    g.translate(high / 2 + Math.cos(a) * d * (wide > 1 ? 1.35 : 1), high / 2 + Math.sin(a) * d)
    g.scale(long, 1)
    const spot = g.createRadialGradient(0, 0, 0, 0, 0, r)
    for (const [stop, alpha] of [[0, 0.3], [0.5, 0.13], [1, 0]]) spot.addColorStop(stop, rgba(color, alpha))
    g.fillStyle = spot
    g.fillRect(-r, -r, r * 2, r * 2)
    g.restore()
  }
  return canvas
}

// Stretches of level ground and the water between them; a wisp of mist never leaves its own stretch.
const LEVELS = LAND.reduce((list, { x0, x1, top }) => {
  const last = list.at(-1)
  if (last?.top === top && x0 - last.x1 < 0.1) last.x1 = x1
  else list.push({ x0, x1, top })
  return list
}, PITS.map(({ x0, x1, water }) => ({ x0, x1, top: water })))
const WISPS = [1, 2, 3].map((seed) => cloud(seed + 20, 7, [190, 200, 196], 34))
const MIST = LEVELS.filter(({ x0, x1 }) => x1 - x0 > 1.6).flatMap(({ x0, x1, top }, k) => {
  const next = random(k * 6151 + 5), count = Math.max(1, Math.round((x1 - x0) / 3.6))
  return Array.from({ length: count }, (_, i) => {
    const long = Math.min((x1 - x0) * 0.7, 2.4 + next() * 2.6)
    return {
      x0, room: x1 - x0 - long, long, high: 0.2 + next() * 0.24, top, phase: (i + next() * 0.6) / count,
      speed: 0.05 + next() * 0.07, alpha: 0.13 + next() * 0.1, picture: WISPS[Math.floor(next() * 3)],
    }
  })
})
function drawMist({ g }, view, time) {
  for (const { x0, room, long, high, top, phase, speed, alpha, picture } of MIST) {
    if (x0 > view.right || x0 + room + long < view.left) continue
    const u = mod(phase + (time * speed) / room, 1), x = x0 + u * room
    if (x > view.right || x + long < view.left) continue
    // Only what is above the surface can be seen: the soil below it is cut through and has no mist in front.
    g.globalAlpha = alpha * Math.sqrt(Math.sin(Math.PI * u))
    g.drawImage(picture, 0, picture.height * 0.4, picture.width, picture.height * 0.6, x, top, long, high)
  }
  g.globalAlpha = 1
}

// Dry leaves. Each stretch of the forest drops one now and then: its way depends on the time alone and ends on the ground.
const COLUMN = 4.6, SINK = 0.42, LIES = 6
const LEAF = new Path2D('M-0.036 0Q-0.012 0.021 0.033 0.003Q-0.008 -0.019 -0.036 0Z')
const VEIN = new Path2D('M-0.055 0.007L-0.034 0L0.022 0.002')
function leafOf(column, time) {
  const own = random(column * 7919 + 3), period = 27 + own() * 17, clock = time + own() * period, turn = Math.floor(clock / period)
  const next = random(column * 7919 + turn * 104729), x1 = (column + next()) * COLUMN, left = 15 + next() * 3 - (clock - turn * period)
  if (left < -LIES || BELTS.some((belt) => x1 > belt.x0 - 0.1 && x1 < belt.x1 + 0.1)) return null
  const air = Math.max(0, left), loose = Math.min(1, air / 1.2), beat = (air * TAU) / (1.9 + next() * 0.8), floor = floorAt(x1), size = 0.75 + next() * 0.5
  const floats = floor === waterAt(x1) && !air
  return {
    x: x1 - air * 0.1 + loose * (Math.sin(beat) * 0.21 + wind(time, x1) * 0.16) - (floats ? left * 0.03 : 0),
    y: floor + 0.008 + air * SINK + loose * (1 - Math.cos(beat * 2)) * 0.045 + (floats ? Math.sin(time * 1.5 + x1) * 0.008 : 0),
    angle: loose * Math.sin(beat) * 0.7 + (1 - loose) * 0.12, roll: loose * (0.3 + 0.7 * Math.abs(Math.cos(beat / 2 + size * 9))) + (1 - loose) * 0.45,
    size, alpha: clamp((LIES + left) / 1.5, 0, 1),
  }
}
function drawLeaves(pen, view, time) {
  const { g } = pen
  for (let column = Math.floor(view.left / COLUMN) - 1; column <= view.right / COLUMN + 1; column++) {
    const leaf = leafOf(column, time)
    if (!leaf || leaf.y > view.top + 0.1) continue
    pen.frame(leaf.x, leaf.y, leaf.angle, () => {
      g.scale(leaf.size, leaf.size * leaf.roll)
      g.globalAlpha = leaf.alpha
      g.fillStyle = g.strokeStyle = INK
      g.lineWidth = 0.005
      g.fill(LEAF)
      g.stroke(VEIN)
      if (pen.glow(0, 0) > 0.03) pen.tracePath(VEIN, 0.005, leaf.alpha)
    })
  }
}

// Motes float everywhere, but one only sees them where the lantern shines: flat flakes that flash when they turn.
const SPAN = 5.6
const next = random(4177)
const MOTES = Array.from({ length: 64 }, () => (
  { x: next() * SPAN, y: next() * SPAN, drift: 0.015 + next() * 0.05, phase: next() * 40, turn: 0.4 + next() * 1.3, r: 0.003 + next() ** 3 * 0.0055 }))
function drawMotes(pen, time) {
  const { g } = pen, { x: lx, y: ly, color } = pen.lamp()
  g.fillStyle = rgba(color, 1)
  for (const { x: x0, y: y0, drift, phase, turn, r } of MOTES) {
    const x = lx + mod(x0 + time * drift + Math.sin(time * 0.31 + phase) * 0.14 - lx + SPAN / 2, SPAN) - SPAN / 2
    const y = ly + mod(y0 - time * 0.011 + Math.sin(time * 0.23 + phase * 2) * 0.11 - ly + SPAN / 2, SPAN) - SPAN / 2
    const lit = pen.glow(x, y)
    if (lit < 0.02 || y < floorAt(x) + 0.04) continue
    g.globalAlpha = Math.min(0.8, lit * 1.5) * (0.25 + 0.75 * Math.sin(time * turn + phase) ** 4)
    g.beginPath()
    g.arc(x, y, r, 0, TAU)
    g.fill()
  }
  g.globalAlpha = 1
}

export function drawAir(pen, view, time) {
  const now = calm.matches ? 0 : time
  drawMist(pen, view, now)
  if (!calm.matches) drawLeaves(pen, view, now)
  drawMotes(pen, now)
}
