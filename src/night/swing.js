import { G } from './units.js'
import { AT } from './way.js'

// A swing hung from a beam that something rocks sideways with a steady rhythm.
// Its amplitude grows only when its own period meets the rhythm of the pushes.
export const SWING = {
  x: AT.swing + 9.6, pivotY: 4.7, half: 0.75, thickness: 0.16,
  lengths: [2, 1.5, 4, 3.5, 3, 2.5], period: 3.5, sway: 0.2, damping: 0.1, crankX: AT.swing + 4.3,
}
const OMEGA = (2 * Math.PI) / SWING.period

export const createSwing = () => ({ angle: 0, speed: 0, length: SWING.lengths[0], choice: 0, time: 0 })
export const ownPeriod = (length) => 2 * Math.PI * Math.sqrt(length / G)
export const beamShift = (swing) => SWING.sway * Math.sin(OMEGA * swing.time)
export function seat(swing) {
  return {
    x: SWING.x + beamShift(swing) + Math.sin(swing.angle) * swing.length,
    y: SWING.pivotY - Math.cos(swing.angle) * swing.length,
  }
}
export function turnCrank(swing) {
  swing.choice = (swing.choice + 1) % SWING.lengths.length
}
export function stepSwing(swing, dt) {
  const change = Math.max(-1.2 * dt, Math.min(1.2 * dt, SWING.lengths[swing.choice] - swing.length))
  swing.length += change
  swing.time += dt
  const push = -SWING.sway * OMEGA ** 2 * Math.sin(OMEGA * swing.time)
  const acceleration = (-G * Math.sin(swing.angle) - push * Math.cos(swing.angle) - 2 * (change / dt) * swing.speed) / swing.length
    - SWING.damping * swing.speed
  swing.speed += acceleration * dt
  swing.angle += swing.speed * dt
}
