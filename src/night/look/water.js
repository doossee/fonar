import { DT, G, TAU } from '../units.js'
import { PITS, pitAt, waterAt } from '../world.js'
import { COUPLE } from '../couple.js'
import { STAR, pullOf } from '../star.js'
import { SWING } from '../swing.js'
import { THROW } from '../throw.js'
import { add, any, drawStreaks, fewer, floorAt, fly, sweep } from './air.js'
import { clamp } from './ease.js'
import { BOTTOM, leanOf, roots } from './ground.js'
import { rgba } from './parts.js'
import { starPull } from './pitwall.js'

const FOAM = [206, 214, 210]

// A pit is darker the deeper one looks. Where a machine works in it, it stays light, so that one sees what happens below.
const MACHINES = [THROW.edge + 1, SWING.x, STAR.x, COUPLE.x + (COUPLE.ravine[0] + COUPLE.ravine[1]) / 2]
const DARK = PITS.filter(({ x0, x1 }) => !MACHINES.some((x) => x > x0 && x < x1))
export function drawDepth({ g, sees }) {
  for (const { x0, x1, top } of DARK) {
    if (!sees(x0, x1)) continue
    const dark = g.createLinearGradient(0, top - 0.1, 0, top - 1.5)
    for (const [stop, alpha] of [[0, 0], [0.2, 0.26], [0.5, 0.72], [1, 0.97]]) dark.addColorStop(stop, `rgba(5,6,6,${alpha})`)
    g.fillStyle = dark
    g.fillRect(x0 - 0.3, BOTTOM, x1 - x0 + 0.6, top - 0.1 - BOTTOM)
  }
}

// The black water at the bottom of the pits: rings, falling dew and the light of the lantern on it.
const waves = []
function ripple(x, power) {
  waves.push({ x, power, time: 0 })
  if (waves.length > 16) waves.shift()
}
// Dew gathers at the tip of a hanging root, falls and leaves a small ring on the water.
const GATHER = 2.2
// Beside the star a drop does not fall straight: its places from step to step, down to the water. Nothing where the star is far.
function bentFall(x, y, water) {
  if (!starPull(x, y)) return null
  const way = [[x, y]]
  for (let vx = 0, vy = 0; y > water;) {
    const pull = pullOf(x - STAR.x, y - STAR.y)
    vx += pull.x * DT
    vy += (pull.y - G) * DT
    x += vx * DT
    y += vy * DT
    way.push([x, y])
  }
  return way
}
const dropAt = ({ x, y, way }, time) => (way ? way[Math.min(way.length - 1, Math.round(time / DT))] : [x, y - 4.9 * time ** 2])
const drips = roots.map((r) => ({ root: r, x: r.x + r.tip[0], y: r.y + r.tip[1], water: waterAt(r.x + r.tip[0]) }))
  .filter(({ y, water }, i) => i % 3 === 0 && water > -Infinity && y > water + 0.4)
  .map((drip, i) => ({ ...drip, way: bentFall(drip.x, drip.y, drip.water), wait: 1.5 + ((i * 0.618) % 1) * 7, next: 4 + ((i * 0.37) % 1) * 7, fall: 0 }))
function stepDrips(dt) {
  for (const drip of drips) {
    drip.wait -= dt
    if (drip.wait > 0) continue
    drip.fall += dt
    const [x, y] = dropAt(drip, drip.fall)
    if (y > drip.water) continue
    ripple(x, 0.13)
    Object.assign(drip, { wait: drip.next, fall: 0 })
  }
}
function drawDrips(pen, time) {
  const { g } = pen
  for (const drip of drips) {
    const { root: from, y: rest, wait, fall } = drip
    if (wait > GATHER || !pen.sees(drip.x, drip.x)) continue
    const [way, y] = dropAt(drip, fall), [before, above] = dropAt(drip, Math.max(0, fall - 0.05)), x = way + leanOf(from, time)
    const full = 1 - Math.max(0, wait) / GATHER, stretch = Math.min(0.14, fall * 0.2)
    g.fillStyle = rgba([214, 222, 218], 0.35 + 0.5 * pen.glow(x, rest))
    g.beginPath()
    g.ellipse(x, y - 0.012 * full, 0.011 * full, 0.014 * full + stretch / 2, Math.atan2(way - before, above - y), 0, TAU)
    g.fill()
  }
}
export const stepWater = (dt) => {
  for (const one of waves) one.time += dt
  sweep(waves, ({ power, time }) => time > (power < 0.2 ? 2.5 : 6))
  stepDrips(dt)
}
// How far the water stands above its level.
export function wave(x, time) {
  let y = Math.sin(x * 5.1 + time * 1.4) * 0.009 + Math.sin(x * 11.3 - time * 2.1) * 0.005
  for (const { x: from, power, time: age } of waves) {
    // A drop makes short waves that die soon, a heavy body long ones. Ahead of the front the water is still calm.
    const d = Math.abs(x - from), small = power < 0.2, front = age * (small ? 0.7 : 1.5), ahead = d - front
    if (ahead > 0.7) continue
    const calm = ahead > 0 ? (1 - ahead / 0.7) ** 3 : 1
    const high = power * 0.1 * Math.min(1, age * 6) * Math.exp(-age * (small ? 1.7 : 0.9) - Math.abs(ahead) * 1.8)
    y += high * calm * Math.cos(ahead * (small ? 24 : 9))
  }
  return y
}
// The lantern above the water leaves a broken path of light on it.
function drawGlitter(pen, { x0, x1, water }, time) {
  const { g } = pen, lamp = pen.lamp(), high = lamp.y - water
  if (high < 0 || lamp.x < x0 - 1.5 || lamp.x > x1 + 1.5) return
  const bright = Math.exp(-high * 0.35)
  g.lineWidth = 0.02
  for (let i = 0; i < 15; i++) {
    const depth = 0.03 + (i / 15) ** 1.4 * 0.85, x = lamp.x + Math.sin(time * 2.1 + i * 1.9) * 0.05 * (1 + depth)
    const long = (0.05 + 0.13 * depth) * (0.55 + 0.45 * Math.sin(time * 3.7 + i * 2.6))
    const left = Math.max(x0, x - long), right = Math.min(x1, x + long)
    if (right <= left) continue
    const y = water - depth + wave(x, time) * 0.8
    g.strokeStyle = rgba(lamp.color, bright * (1 - depth) * 0.75)
    g.beginPath()
    g.moveTo(left, y)
    g.lineTo(right, y)
    g.stroke()
  }
}
// Black water deep in the pits. It is drawn over what falls into it.
export function drawWater(pen, time) {
  const { g } = pen
  drawDrips(pen, time)
  for (const pit of PITS) {
    const { x0, x1, water } = pit
    if (!pen.sees(x0, x1)) continue
    const from = x0 - 0.3, to = x1 + 0.3, points = []
    for (let x = from; x < to; x += 0.05) points.push([x, water + wave(x, time)])
    points.push([to, water + wave(to, time)])
    const mistUp = g.createLinearGradient(0, water, 0, water + 0.9)
    mistUp.addColorStop(0, 'rgba(196,206,202,0.2)')
    mistUp.addColorStop(1, 'rgba(196,206,202,0)')
    g.fillStyle = mistUp
    g.fillRect(from, water - 0.05, to - from, 0.95)
    const deep = g.createLinearGradient(0, water, 0, water - 1.1)
    deep.addColorStop(0, 'rgba(58,66,65,0.93)')
    deep.addColorStop(0.35, 'rgba(24,28,28,0.97)')
    deep.addColorStop(1, 'rgba(5,6,6,1)')
    g.fillStyle = deep
    g.beginPath()
    points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
    g.lineTo(to, BOTTOM)
    g.lineTo(from, BOTTOM)
    g.fill()
    g.lineCap = 'round'
    pen.line(points, 0.014, 'rgba(214,222,218,0.5)')
    // Broken reflections of the pale sky.
    g.beginPath()
    for (let i = 0; i < (x1 - x0) * 5; i++) {
      const depth = 0.05 + ((i * 0.37) % 1) ** 2 * 0.6, x = x0 + 0.1 + ((i * 0.618) % 1) * (x1 - x0 - 0.2)
      const long = (0.05 + ((i * 0.73) % 1) * 0.2) * (0.6 + 0.4 * Math.sin(time * 1.3 + i * 2.1))
      const y = water - depth + wave(x, time) * 0.6
      g.moveTo(Math.max(x0, x - long), y)
      g.lineTo(Math.min(x1, x + long), y)
    }
    g.strokeStyle = 'rgba(190,200,196,0.16)'
    g.lineWidth = 0.013
    g.stroke()
    drawGlitter(pen, pit, time)
    g.lineCap = 'butt'
  }
}

// The walls of a pit are eaten away a little, so the water is wider than the pit itself.
const poolAt = (x) => {
  const { x0, x1, water } = pitAt(x)
  return { left: x0 - 0.1, right: x1 + 0.1, water }
}
const within = ({ left, right }, x) => clamp(x, left, right)
// The height that water thrown up with the speed `u` has after `age` seconds.
const thrown = (u, age) => Math.max(0, (u - (G / 2) * age) * age)

// Water that is thrown up: a crown that opens and falls back, the jet when the hole closes, drops, rings that run away.
// `spray` takes the clouds of the finest drops.
export function createSplashes(spray) {
  const drops = [], crowns = [], rings = []
  const ring = (x, power, from = 0.06) => add(rings, { x, power, from, pool: poolAt(x), life: 0.7 + power * 0.7 }, 26)
  const drop = (x, vx, vy, pool) =>
    add(drops, { x: within(pool, x), y: pool.water + 0.01, vx, vy, thick: Math.random() < 0.3, floor: pool.water, pool }, 260)
  function mist(x, pool, u, half) {
    const count = Math.round(2 + u * 1.6)
    for (let i = 0; i < count; i++)
      spray({
        x: x + (((i + 0.5) / count) * 2 - 1) * half, y: pool.water + 0.06, vx: any(-0.4, 0.4), vy: any(0.25, 0.5) * u,
        floor: pool.water, life: any(0.6, 1), from: 0.05, to: 0.1 + u * 0.045, strength: 0.24,
      })
  }
  // A crown stands as long as its edge flies; the hole under it closes the later the wider it is.
  function open(x, u, half) {
    const pool = poolAt(x), count = Math.round(7 + half * 9), wide = half * 0.92
    const tooth = (_, i) => ({ turn: ((i + any(0.2, 0.8)) / count) * Math.PI, high: any(0.7, 1) })
    const teeth = Array.from({ length: count * 2 }, tooth)
    add(crowns, { x, u, half, wide, teeth, pool, closes: 0.1 + 0.42 * Math.sqrt(half), closed: false }, 6)
    for (let i = 0; i < fewer(10 + half * u * u * 7); i++) {
      const side = Math.cos(any(0, TAU))
      drop(x + side * wide, side * any(0.15, 0.5) * u, any(0.45, 1.12) * u, pool)
    }
    mist(x, pool, u, wide)
    ring(x, u * 0.22, wide)
  }
  // Something flat claps on the water: it can only get out at the two ends, and no hole is left to close.
  function clap(x, u, half) {
    const pool = poolAt(x)
    for (const side of [-1, 1]) {
      for (let i = 0; i < fewer(3 + u * 4); i++) drop(x + side * half, side * any(0.1, 1.3) * u, any(0.7, 2) * u, pool)
      ring(within(pool, x + side * half * 0.8), 0.12 * u)
    }
  }
  // The water rushes back from all sides, meets in the middle and jumps up; then the air that went down comes up in bubbles.
  function close(c) {
    if (!c.closed) {
      c.closed = true
      const count = fewer(2 + c.half * c.u * 3)
      for (let i = 0; i < count; i++) drop(c.x + any(-0.03, 0.03), any(-0.09, 0.09) * c.u, any(0.5, 0.95) * c.u, c.pool)
      ring(c.x, c.u * 0.12)
    }
    if (Math.random() > c.half * 0.8 * Math.exp((c.closes - c.age) * 1.7)) return
    const x = within(c.pool, c.x + any(-0.8, 0.8) * c.half)
    ring(x, 0.05)
    if (Math.random() < 0.4) drop(x, any(-0.2, 0.2), any(0.5, 1.2), c.pool)
  }
  return {
    ring,
    // One drop that comes off something wet with the speed `v` of that thing. The air holds the light drop back.
    drip(x, y, v) {
      const floor = floorAt(x), pool = floor === waterAt(x) ? poolAt(x) : { left: -Infinity, right: Infinity }
      add(drops, { x, y, vx: v.x, vy: v.y * any(0.6, 1), thick: Math.random() < 0.4, floor, pool }, 260)
    },
    // `u` is the speed of the water that is thrown up, in m/s, `half` is half of the width of what falls in.
    splash(x, u, half, flat = false) {
      ripple(x, u * (flat ? 0.16 : 0.28))
      if (flat) clap(x, u, half)
      else open(x, u, half)
    },
    step(dt) {
      for (const p of drops) fly(p, dt)
      for (const c of crowns) {
        c.age += dt
        if (c.age > c.closes) close(c)
      }
      for (const r of rings) r.age += dt
      for (const p of drops) if (p.y < p.floor && p.floor === p.pool.water && p.thick && Math.random() < 0.25) ring(p.x, 0.06)
      sweep(drops, ({ x, y, floor, pool }) => y < floor || x < pool.left || x > pool.right)
      sweep(crowns, (c) => c.age > c.closes + 1.8)
      sweep(rings, (r) => r.age > r.life)
    },
    draw({ g }) {
      for (const c of crowns) drawCrown(g, c)
      for (const c of crowns) if (c.closed) drawJet(g, c)
      for (const r of rings) drawRing(g, r)
      g.lineCap = 'round'
      // The drops come loose from the edge of the crown, they are not there from the first moment.
      drawStreaks(g, drops.filter(({ age }) => age > 0.06), rgba(FOAM, 0.72), 0.014, 0.014)
      g.lineCap = 'butt'
    },
  }
}
// A thin wall of water round the hole, torn at its edge. One looks through its front side at the inside of the back.
function drawCrown(g, { x, u, wide, teeth, pool, age }) {
  const life = (2 * u) / G
  if (age > life) return
  const fade = (1 - age / life) ** 0.7, thick = 0.007 + wide * 0.013, grown = Math.min(1, age / 0.14)
  const across = (turn, lean) => within(pool, x + Math.cos(turn) * (wide + lean * u * age))
  const at = (turn, high, lean) => [across(turn, lean), pool.water + thrown(high * u, age)]
  const strands = new Path2D(), half = teeth.length / 2
  for (const [side, first, alpha] of [[teeth.slice(0, half), 0, 0.13], [teeth.slice(half), Math.PI, 0.2]]) {
    g.fillStyle = rgba(FOAM, alpha * fade * (2 - grown))
    g.beginPath()
    g.moveTo(...at(first, 0, 0.1))
    side.forEach(({ turn, high }, i) => {
      const [tx, ty] = at(turn, high, 0.32), [bx, by] = at(turn, high * 0.25, 0.12), bend = at(turn, high * 0.86, 0.18)
      const next = side[i + 1]
      g.lineTo(tx, ty)
      if (next) {
        const gap = at((turn + next.turn) / 2, Math.min(high, next.high) * 0.62, 0.2)
        g.quadraticCurveTo(...gap, ...at(next.turn, next.high * 0.93, 0.3))
      }
      strands.moveTo(bx - thick, by)
      strands.quadraticCurveTo(...bend, tx, ty)
      strands.quadraticCurveTo(bend[0] + thick, bend[1], bx + thick, by)
    })
    g.lineTo(...at(first + Math.PI, 0, 0.1))
    g.fill()
  }
  g.fillStyle = rgba(FOAM, 0.34 * fade * grown)
  g.fill(strands)
}
// The column is uneven and thins out upwards, where drops come off it.
const JET = Array.from({ length: 9 }, (_, i) => i / 8)
function drawJet(g, { x, u, half, pool, age, closes }) {
  const since = age - closes, high = thrown(u * 0.78, since)
  if (!high) return
  const { water } = pool, thick = Math.min(half * 0.3, x - pool.left, pool.right - x), left = 1 - (since * G) / (2 * u * 0.78)
  const foot = (t) => (1 - t) ** 5 * 0.7, column = (t) => 0.24 * (1 - t) ** 0.7 * (0.4 + 0.6 * left)
  const wide = (t) => thick * (foot(t) + column(t)) * (1 + 0.3 * Math.sin(t * 11 - since * 17))
  g.fillStyle = rgba(FOAM, 0.4)
  g.beginPath()
  JET.forEach((t, i) => (i ? g.lineTo(x - wide(t), water + t * high) : g.moveTo(x - wide(t), water)))
  for (const t of JET.toReversed()) g.lineTo(x + wide(t) * (1 + 0.2 * Math.sin(t * 7 + since * 9)), water + t * high)
  g.fill()
}
// A ring on the surface seen from low above. It ends where the water ends.
function drawRing(g, { x, power, age, life, from, pool }) {
  const k = age / life, r = from + (0.28 + power * 0.75) * (1 - (1 - k) ** 2)
  const cut = (edge) => Math.acos(Math.max(-1, Math.min(1, (edge - x) / r)))
  const right = cut(pool.right), left = cut(pool.left)
  g.strokeStyle = rgba(FOAM, Math.min(0.5, 0.14 + power * 0.6) * (1 - k) ** 1.4)
  g.lineWidth = 0.011
  g.beginPath()
  g.ellipse(x, pool.water, r, r * 0.07, 0, right, left)
  g.moveTo(x + Math.cos(left) * r, pool.water - Math.sin(left) * r * 0.07)
  g.ellipse(x, pool.water, r, r * 0.07, 0, -left, -right)
  g.stroke()
}
