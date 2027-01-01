import { touches } from './touch.js'
import { DT } from './units.js'
import { PLAYER } from './world.js'

// What machines do with the hero and with things, for any place.
export const FEET = PLAYER.half + PLAYER.radius
export const rides = (sim, body) => sim.grounded && sim.groundBody?.handle === body.handle
export const thingOf = (sim, id) => sim.things.find((t) => t.id === id)

// While `carried` is set the hero has no steps of their own: `p` is the middle of the body, `v` its speed, `frame` how it is turned.
export const carryBy = (sim, seat, frame = null) => {
  sim.carried = { ...seat, frame }
  if (seat.face) sim.face = seat.face
}
// Puts the carried hero on their own feet.
export function letDown(sim) {
  sim.player.setTranslation(sim.carried.p, true)
  sim.player.setLinvel({ x: 0, y: 0 }, true)
  sim.carried = null
}
// The kilograms that press on a collider.
export function loadOn(sim, collider) {
  return sim.things.reduce((sum, t) => sum + (touches(sim, collider, t.collider) ? t.weight : 0), 0) +
    (touches(sim, collider, sim.playerCollider) ? PLAYER.mass : 0)
}
// The way that the hero needs to stop.
export const slideOf = ({ player }) => (player.linvel().x ** 2 * PLAYER.mass) / (2 * PLAYER.force)
// The hero steps up to `to` first, when the arm is too short from here; then `arrives(sim, pulls)` is called. `pulls` counts how
// often the button was pressed meanwhile. With `stands` it is called only when the hero has come to a stop.
export const stepUpTo = (sim, to, arrives, { stands = false } = {}) => { sim.goes = { to, arrives, stands, time: 0, pulls: 1 } }
export function goOn(sim) {
  const { goes } = sim, way = goes.to - sim.player.translation().x
  goes.time += DT
  if (goes.time < 1 && !goes.there && Math.abs(way) - slideOf(sim) > 0.03) return { dir: Math.sign(way) }
  goes.there = true
  if (goes.stands && goes.time < 1.3 && Math.abs(way) > 0.03 && slideOf(sim) > 0.01) return { dir: 0 }
  sim.goes = null
  goes.arrives(sim, goes.pulls)
  return { dir: 0 }
}
