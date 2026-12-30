import { G } from '../units.js'
import { wind } from './parts.js'
import { clamp, mix } from './ease.js'
import { loft, onSpine, place } from './outline.js'

// Clothes that lag behind the body. Everything here lives in the world, so that its inertia is true.
const SKIRT = [[-0.04, 0.156, -0.144, 0.178], [-0.12, 0.168, -0.168, 0.192], [-0.205, 0.178, -0.196, 0.208]]
const STIFF = [[900, 40], [380, 22], [230, 13]]
const LINK = 0.062

export const createCloth = (x, y) => ({
  right: SKIRT.map(() => null), left: SKIRT.map(() => null), pom: null, wave: 0,
  tail: Array.from({ length: 11 }, (_, i) => [x - 0.1 - i * 0.02, y + 0.25 - i * LINK]).map(([x, y]) => ({ x, y, px: x, py: y })),
})
export function shiftCloth({ right, left, pom, tail }, dx, dy) {
  for (const q of [...right, ...left, pom]) if (q) Object.assign(q, { x: q.x + dx, y: q.y + dy })
  for (const q of tail) Object.assign(q, { x: q.x + dx, y: q.y + dy, px: q.px + dx, py: q.py + dy })
}

// How far the legs reach to the left and to the right at a height.
function legSpan(legs, y) {
  let from = Infinity, to = -Infinity
  for (const [hip, knee, ankle] of legs)
    for (const [a, b, r] of [[hip, knee, 0.066], [knee, ankle, 0.056]])
      for (let i = 0; i <= 4; i++) {
        const cx = a[0] + ((b[0] - a[0]) * i) / 4, h = Math.abs(y - a[1] - ((b[1] - a[1]) * i) / 4)
        if (h >= r) continue
        const half = Math.sqrt(r * r - h * h)
        from = Math.min(from, cx - half)
        to = Math.max(to, cx + half)
      }
  return [from, to]
}
// The two edges of the skirt of the coat hang from the belt, are pushed out by the legs and swing after the body.
function swingSkirt(cloth, f, { p, v, spin, ground, time, felt, air }, dt) {
  // A quick turn, the air of a fall and the loss of weight open the skirt.
  const light = 1 - clamp(Math.hypot(felt.x, felt.y) / G)
  const open = 1 + Math.min(0.28, Math.abs(spin) * 0.02) + clamp((-v.y - 2) / 6) * 0.3 + light * 0.22, hang = f.lean * 0.45
  const { right, left } = loft(SKIRT.map(([y, front, back, half]) => [y, front * open, back * open, half * open]), f.turn)
  const blow = wind(time, p.x) * 0.9 + air.x
  for (const [edge, rest, side] of [[cloth.right, right, 1], [cloth.left, left, -1]])
    edge.forEach((q, i) => {
      const [rx, ry] = place(rest[i], f.pelvis, hang), goal = { x: p.x + rx, y: p.y + ry }
      if (!q) return (edge[i] = { ...goal, vx: v.x, vy: v.y })
      const [stiff, damp] = STIFF[i]
      q.vx += ((goal.x - q.x) * stiff - (q.vx - v.x) * damp + (blow - q.vx) * (1 + i)) * dt
      q.vy += ((goal.y - q.y) * stiff - (q.vy - v.y) * damp + (air.y - q.vy) * (0.6 + i * 0.7)) * dt
      q.x += q.vx * dt
      q.y += q.vy * dt
      const off = Math.hypot(q.x - goal.x, q.y - goal.y), most = 0.05 + i * 0.05
      if (off > most) Object.assign(q, { x: goal.x + ((q.x - goal.x) / off) * most, y: goal.y + ((q.y - goal.y) / off) * most })
      // On the ground the hem spreads aside.
      const low = ground(q.x) + 0.05 + (2 - i) * 0.05
      if (q.y < low) Object.assign(q, { x: q.x + side * (low - q.y) * 0.6, y: low, vy: v.y })
      const [from, to] = legSpan(f.legs, q.y - p.y)
      const out = side > 0 ? Math.max(q.x, p.x + to + 0.008) : Math.min(q.x, p.x + from - 0.008)
      if (Number.isFinite(out) && out !== q.x) Object.assign(q, { x: out, vx: v.x + (q.vx - v.x) * 0.3 })
      const up = i ? edge[i - 1] : null
      if (!up) return
      const d = Math.hypot(q.x - up.x, q.y - up.y) || 1, long = 0.1
      if (d > long) Object.assign(q, { x: up.x + ((q.x - up.x) / d) * long, y: up.y + ((q.y - up.y) / d) * long })
    })
}
// The free end of the scarf is a strip of wool: air pushes against its broad side and slips along it, so it streams in
// a run and falls quickly when the child stands. It cannot pass through the back.
const BROAD = 2.6, ALONG = 2.4
function blowTail(cloth, { time, felt, air }, dt) {
  const { tail } = cloth, last = tail.length - 1, middle = tail[last >> 1]
  cloth.wave += (6 + 3.4 * Math.hypot(middle.x - middle.px, middle.y - middle.py) / dt) * dt
  const ways = tail.map((q, i) => {
    const a = tail[Math.max(0, i - 1)], b = tail[Math.min(last, i + 1)], d = Math.hypot(b.x - a.x, b.y - a.y) || 1
    return [(b.x - a.x) / d, (b.y - a.y) / d]
  })
  for (let i = 1; i <= last; i++) {
    const q = tail[i], vx = (q.x - q.px) / dt, vy = (q.y - q.py) / dt, [tx, ty] = ways[i]
    const ax = wind(time, q.x) * 1.25 + air.x - vx, ay = air.y - vy, along = (ax * tx + ay * ty) * ALONG, across = ay * tx - ax * ty
    // In moving air the strip waves; the waves run to its end and grow on the way.
    const flow = Math.hypot(ax, ay), high = Math.min(20, flow * (1.4 + 0.8 * flow))
    const wave = Math.sin(cloth.wave - i * 0.85) * high * (i / last)
    const push = BROAD * Math.abs(across) * across + wave
    q.px = q.x
    q.py = q.y
    q.x += (vx + (along * tx - push * ty + felt.x) * dt) * dt
    q.y += (vy + (along * ty + push * tx + felt.y) * dt) * dt
  }
}
function dragTail(cloth, f, now, dt) {
  const { p, ground } = now
  blowTail(cloth, now, dt)
  const { tail } = cloth, { c, s } = f.turn, { at } = onSpine(f, 0.3), last = tail.length - 1, side = Math.sign(c)
  const pin = { x: p.x + at[0] - 0.09 * c + 0.03 * s, y: p.y + at[1] }
  Object.assign(tail[0], pin, { px: pin.x, py: pin.y })
  // The knitting is thick: it straightens itself softly and cannot fold sharply at all.
  for (let i = 2; i <= last; i++) spread(tail[i - 2], tail[i], LINK * 2, 0.1, i === 2)
  for (let pass = 0; pass < 10; pass++) {
    for (let i = 1; i <= last; i++) spread(tail[i - 1], tail[i], LINK, 1, i === 1)
    for (const [far, least] of [[2, 1.5], [4, 2.7]])
      for (let i = far; i <= last; i++) {
        const a = tail[i - far], b = tail[i]
        if (Math.hypot(b.x - a.x, b.y - a.y) < LINK * least) spread(a, b, LINK * least, 1, i === far)
      }
    for (const q of tail.slice(1)) {
      q.y = Math.max(q.y, ground(q.x) + 0.015)
      // The back moves the strip aside but does not throw it.
      const depth = clamp((pin.y - q.y) / 0.5), back = p.x + mix(at[0], f.pelvis[0], depth) - (0.1 + depth * 0.09) * c
      const push = -side * clamp((q.x - back) * side, 0, 0.012) * Math.abs(c)
      q.x += push
      q.px += push
    }
  }
}
// Moves two points towards the distance `long`; the first of them may be held fast.
function spread(a, b, long, share, held) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, k = (1 - long / d) * share * (held ? 1 : 0.5)
  b.x -= dx * k
  b.y -= dy * k
  if (held) return
  a.x += dx * k
  a.y += dy * k
}
function shakePompom(cloth, f, { p, v }, dt) {
  const [x, y] = place([-0.122 * f.head.c, 0.268], f.head.at, f.head.angle), goal = { x: p.x + x, y: p.y + y }
  if (!cloth.pom) cloth.pom = { ...goal, vx: v.x, vy: v.y }
  const q = cloth.pom
  q.vx += ((goal.x - q.x) * 420 - (q.vx - v.x) * 8 - q.vx * 1.2) * dt
  q.vy += ((goal.y - q.y) * 420 - (q.vy - v.y) * 8 - q.vy * 1.2) * dt
  q.x += q.vx * dt
  q.y += q.vy * dt
  const d = Math.hypot(q.x - goal.x, q.y - goal.y), far = 0.06
  if (d > far) Object.assign(q, { x: goal.x + ((q.x - goal.x) / d) * far, y: goal.y + ((q.y - goal.y) / d) * far })
}
// `felt` is the pull on hanging things, `air` the speed of the air, both as the body feels them.
export function moveCloth(cloth, f, now, dt) {
  swingSkirt(cloth, f, now, dt)
  dragTail(cloth, f, now, dt)
  shakePompom(cloth, f, now, dt)
}
