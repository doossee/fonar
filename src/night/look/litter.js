import { TAU } from '../units.js'
import { add, any, floorAt, sweep } from './air.js'
import { wind } from './parts.js'

// Fallen leaves that fly up when somebody comes down among them: the air soon stops them, then they sink swaying.
const SINK = 0.75, DRAG = 4.2
export function createLitter() {
  const leaves = []
  return {
    // `force` is the speed of the blow in m/s.
    scatter(x, y, count, force) {
      for (let i = 0; i < count; i++) {
        const side = any(-1, 1), up = any(0.25, 1)
        add(leaves, {
          x: x + side * 0.3, y: y + any(0, 0.12), vx: side * force * 0.75, vy: up * force * 0.8, floor: floorAt(x) + any(0.01, 0.07),
          angle: any(0, TAU), spin: any(-9, 9), sway: any(0, TAU), pace: any(4, 7), long: any(0.03, 0.062), wide: any(0.42, 0.62), left: 1,
        }, 90)
      }
    },
    step(dt, time) {
      const slow = Math.exp(-DRAG * dt)
      for (const p of leaves) {
        if (p.y <= p.floor) {
          p.left -= dt * 0.35
          continue
        }
        const drift = Math.sin(p.age * p.pace + p.sway) * 0.55 + wind(time, p.x) * 0.3
        p.age += dt
        p.vx = drift + (p.vx - drift) * slow
        p.vy = -SINK + (p.vy + SINK) * slow
        p.x += p.vx * dt
        p.y = Math.max(p.floor, p.y + p.vy * dt)
        p.angle += p.spin * dt
        p.spin *= Math.exp(-1.2 * dt)
      }
      sweep(leaves, (p) => p.left <= 0)
    },
    draw(pen) {
      const { g } = pen
      for (const { x, y, angle, long, wide, age, pace, sway, left } of leaves) {
        // A leaf turns over as it sinks, so that now its edge is seen and now its face.
        const open = wide * (0.25 + 0.75 * Math.abs(Math.cos(age * pace * 0.5 + sway)))
        pen.frame(x, y, angle, () => {
          g.globalAlpha = Math.min(1, left * 2)
          pen.shape([[-long, 0], [-long * 0.2, long * open], [long, 0], [-long * 0.2, -long * open]])
          if (pen.glow(0, 0) > 0.05) pen.trace([[[-long * 0.8, 0], [long * 0.85, 0]]], 0.005)
          g.globalAlpha = 1
        })
      }
    },
  }
}
