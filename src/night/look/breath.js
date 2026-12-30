import { wind } from './parts.js'
import { clamp, fraction, mix, near, smooth } from './ease.js'

// Breath in the cold: faint puffs leave the mouth, quicker after a run.
const LIFE = 1.4

export const createBreath = () => ({ phase: 0, effort: 0, puffs: [] })

// `mouth` is its place in the world, `face` the side it blows to.
export function breathe(breath, { mouth, face, v, effort, time }, dt) {
  breath.effort = near(breath.effort, effort, effort > breath.effort ? 0.7 : 0.35, dt)
  const before = breath.phase
  breath.phase = fraction(before + dt / mix(3.4, 1.05, breath.effort))
  const out = breath.phase > 0.5 && breath.phase < 0.74
  if (out && Math.floor(before * 22) !== Math.floor(breath.phase * 22)) {
    const k = breath.puffs.length % 3
    breath.puffs.push({ x: mouth.x, y: mouth.y, vx: v.x + face * (0.5 + k * 0.1), vy: v.y * 0.7 - 0.06 + k * 0.05, age: 0 })
  }
  for (const q of breath.puffs) {
    q.age += dt
    q.vx = near(q.vx, wind(time, q.x) * 0.25, 4.5, dt)
    q.vy = near(q.vy, 0.09, 4, dt)
    q.x += q.vx * dt
    q.y += q.vy * dt
  }
  breath.puffs = breath.puffs.filter((q) => q.age < LIFE)
}
// How far the chest is raised, -1..1.
export const chest = ({ phase, effort }) => Math.sin(phase * Math.PI * 2) * mix(1, 1.8, effort)

const CLOUD = document.createElement('canvas')
CLOUD.width = CLOUD.height = 64
const soft = CLOUD.getContext('2d'), haze = soft.createRadialGradient(32, 32, 0, 32, 32, 32)
for (const [at, alpha] of [[0, 1], [0.35, 0.62], [0.7, 0.18], [1, 0]]) haze.addColorStop(at, `rgba(226,232,230,${alpha})`)
soft.fillStyle = haze
soft.fillRect(0, 0, 64, 64)

export function drawBreath({ g }, { puffs }) {
  for (const { x, y, age } of puffs) {
    const u = age / LIFE, r = 0.025 + 0.13 * Math.sqrt(u)
    g.globalAlpha = 0.34 * clamp(age / 0.1) * (1 - smooth(u)) ** 1.3
    g.drawImage(CLOUD, x - r, y - r, r * 2, r * 2)
  }
  g.globalAlpha = 1
}
