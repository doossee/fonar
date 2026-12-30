// Units: metres, kilograms, seconds, radians. x runs along the ground and y is the height above it,
// so on a slope both axes are tilted together with the ground.
export const G = 9.8
export const HERO_MASS = 40
export const BALL_MASS = 8
export const BALL_RADIUS = 0.28
export const WORLD_HALF = 14
export const GOAL_X = 9
const RUN_SPEED = 3
const THROW_SPEED = 9
export const HERO_KICK = (THROW_SPEED * BALL_MASS) / (HERO_MASS + BALL_MASS)
export const BALL_KICK = THROW_SPEED - HERO_KICK
const REACH = 1.1
export const HAND_HEIGHT = 0.95
export const JUMP_SPEED = 5
const FALL_LIMIT = -14
const FLY_LIMIT = 40
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

export function createWorld(mu = 0.8, { angle = 0, startX = 0, hasBall = true, frozen = false, g = G, drops = [] } = {}) {
  return {
    mu, angle, startX, hasBall, frozen, g,
    apex: 0,
    jumps: 0,
    drops: drops.map((d) => ({ ...d, vy: 0 })),
    hero: { x: startX, y: 0, v: 0, vy: 0, face: 1, foot: 0, friction: 0 },
    ball: { x: startX, y: HAND_HEIGHT, v: 0, vy: 0, held: hasBall },
    reached: false,
    falls: 0,
  }
}

// The throw only splits the shared momentum, so the hero always recoils.
export function throwBall(w) {
  const { hero: h, ball: b } = w
  if (!b.held || h.y < 0) return false
  b.v = h.v + BALL_KICK * h.face
  h.v -= HERO_KICK * h.face
  b.vy = 1.5
  b.x = h.x + 0.75 * h.face
  b.y = h.y + HAND_HEIGHT
  b.held = false
  return true
}

export const canPickUp = (w) =>
  w.hasBall && !w.ball.held && w.ball.y >= 0 && w.hero.y >= 0 &&
  Math.abs(w.ball.x - w.hero.x) < REACH && Math.abs(w.ball.y - w.hero.y) < 1.6

export function pickUp(w) {
  if (!canPickUp(w)) return false
  const { hero: h, ball: b } = w
  h.v = (h.v * HERO_MASS + b.v * BALL_MASS) / (HERO_MASS + BALL_MASS)
  b.held = true
  return true
}

const standing = ({ hero: h }) => h.y === 0 && h.vy === 0 && Math.abs(h.x) <= WORLD_HALF

export function jump(w) {
  if (w.frozen || !standing(w)) return false
  w.hero.vy = JUMP_SPEED
  w.apex = 0
  w.jumps++
  return true
}

function takeBallBack(w) {
  Object.assign(w.ball, { v: 0, vy: 0, held: w.hasBall })
}

function stepHero(w, input, dt) {
  const { hero: h } = w
  const mass = HERO_MASS + (w.ball.held ? BALL_MASS : 0)
  h.foot = input * RUN_SPEED
  if (input) h.face = input
  h.friction = 0
  if (!standing(w)) {
    const wasAbove = h.y >= 0
    h.v -= w.g * Math.sin(w.angle) * dt
    h.vy -= w.g * Math.cos(w.angle) * dt
    h.y += h.vy * dt
    w.apex = Math.max(w.apex, h.y)
    if (wasAbove && h.y <= 0 && Math.abs(h.x) <= WORLD_HALF) h.y = h.vy = 0
  } else {
    // Feet can push along the ground only as hard as friction allows: |grip| <= mu * g * cos(angle).
    const pull = w.g * Math.sin(w.angle)
    const limit = w.mu * w.g * Math.cos(w.angle)
    const wanted = clamp((h.foot - h.v) / dt, -9, 9)
    const grip = clamp(wanted + pull, -limit, limit)
    h.v += (grip - pull) * dt
    h.friction = grip * mass
  }
  h.x += h.v * dt
  if (h.y < FALL_LIMIT || h.y > FLY_LIMIT) {
    Object.assign(h, { x: w.startX, y: 0, v: 0, vy: 0 })
    takeBallBack(w)
    w.falls++
  }
}

function stepBall(w, dt) {
  if (!w.hasBall) return
  const { hero: h, ball: b } = w
  if (b.held) {
    b.x = h.x + 0.5 * h.face
    b.y = h.y + HAND_HEIGHT
    b.v = h.v
    return
  }
  b.v -= w.g * Math.sin(w.angle) * dt
  b.vy -= w.g * Math.cos(w.angle) * dt
  b.x += b.v * dt
  b.y += b.vy * dt
  const overGround = Math.abs(b.x) <= WORLD_HALF
  if (overGround && b.y <= BALL_RADIUS && b.y > -0.5) {
    b.y = BALL_RADIUS
    b.vy = b.vy < -0.6 ? -b.vy * 0.5 : 0
    const drop = 0.25 * w.mu * w.g * Math.cos(w.angle) * dt
    b.v = Math.abs(b.v) <= drop ? 0 : b.v - Math.sign(b.v) * drop
  }
  kick(w)
  if (b.y < FALL_LIMIT || b.y > FLY_LIMIT || Math.abs(b.x) > 3 * FLY_LIMIT) takeBallBack(w)
}

function kick(w) {
  const { hero: h, ball: b } = w
  const gap = b.x - h.x
  const closing = (h.v - b.v) * Math.sign(gap)
  if (Math.abs(gap) > 0.5 || b.y - h.y > 1.4 || b.y < h.y || b.y < 0 || h.y < 0 || closing <= 0) return
  const impulse = (1.5 * (h.v - b.v)) / (1 / HERO_MASS + 1 / BALL_MASS)
  h.v -= impulse / HERO_MASS
  b.v += impulse / BALL_MASS
}

export function step(w, input, dt) {
  if (w.frozen) return
  stepHero(w, input, dt)
  stepBall(w, dt)
  for (const d of w.drops) {
    if (d.y === d.radius) continue
    d.vy -= w.g * dt
    d.y = Math.max(d.radius, d.y + d.vy * dt)
  }
  if (Math.abs(w.hero.x - GOAL_X) < 0.6 && w.hero.y >= 0) w.reached = true
}
