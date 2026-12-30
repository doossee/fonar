import { G, BALL_RADIUS, HAND_HEIGHT } from './physics.js'

// The hero stands on top of the planet at (0, 0), so the centre of the planet is at (0, -PLANET_RADIUS).
export const PLANET_RADIUS = 6
const GM = G * PLANET_RADIUS ** 2
const LAUNCH_R = PLANET_RADIUS + HAND_HEIGHT
const FAR = 26
export const ORBIT_SPEED = Math.sqrt(GM / LAUNCH_R)
export const ESCAPE_SPEED = ORBIT_SPEED * Math.SQRT2

export function createPlanet() {
  return {
    planet: true, mu: 0.8, angle: 0, g: G, hasBall: true, frozen: false, reached: false, drops: [],
    hero: { x: 0, y: 0, v: 0, vy: 0, face: 1, foot: 0, friction: 0 },
    ball: { x: 0, y: HAND_HEIGHT, v: 0, vy: 0, held: true },
    turned: 0,
    result: null,
  }
}
export function launch(w, speed) {
  Object.assign(w.ball, { x: 0, y: HAND_HEIGHT, v: speed, vy: 0, held: false })
  Object.assign(w, { turned: 0, result: null, speed })
}
export function stepPlanet(w, dt) {
  const { ball: b } = w
  if (w.frozen || b.held || w.result) return
  const y = b.y + PLANET_RADIUS
  const r = Math.hypot(b.x, y)
  b.v -= (GM * b.x * dt) / r ** 3
  b.vy -= (GM * y * dt) / r ** 3
  b.x += b.v * dt
  b.y += b.vy * dt
  w.turned += ((y * b.v - b.x * b.vy) / r ** 2) * dt
  if (r < PLANET_RADIUS + BALL_RADIUS) w.result = 'fell'
  else if (w.turned >= 2 * Math.PI) {
    w.result = 'orbit'
    b.held = true
    Object.assign(b, { x: 0, y: HAND_HEIGHT })
  } else if (r > FAR) w.result = w.speed >= ESCAPE_SPEED ? 'escaped' : 'far'
}
