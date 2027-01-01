import { turned } from './carried.js'
import { FEET } from './carry.js'
import { smooth } from './look/ease.js'
import { stepTumble } from './tumble.js'
import { DT, G, TAU, towards } from './units.js'
import { WHEEL, barOf, fallsFor } from './wheel.js'

// How a hero who is let go of by the wheel is shown, as `carried.js` tells it for the star and the drum. The figures at the bar are
// those of the drum's bough, see `look/drumwork.js`.
const WIND = 0.4
// The turn on the way up: it begins with that of the wheel and has the head up in time for the bar. `s` is the share of that way.
const READY = 0.84
function turnOf({ time, rise, meets, w, over, turns }) {
  const whole = READY * Math.min(rise, meets), from = Math.PI / 2, s = Math.min(1, time / whole)
  if (!over) return { s: 1, angle: turns * from * (1 - smooth(time / 0.45)) }
  return { s, angle: s === 1 ? 0 : turns * (from + (TAU - from) * s * s * (3 - 2 * s) + w * whole * s * (1 - s) ** 2) }
}
const OPENS = 0.72
export function frameInFlight(sim) {
  const { wheel, tumble } = sim, { flight } = wheel, { v, p } = flight
  if (!flight.up) return tumble ? stepTumble(tumble, v, false, DT) : null
  const { s, angle } = turnOf(flight), air = { x: -v.x * WIND, y: -v.y * WIND }
  if (s < OPENS) return { angle, felt: { x: 0, y: 0 }, air: turned(air, angle), grounded: false, hold: { curl: smooth(s / 0.2) * smooth((OPENS - s) / 0.2) } }
  const { end, meets, time, knocked } = flight, left = meets - time, falls = fallsFor(flight)
  const comes = !knocked && left < 0.7 && Number.isFinite(left) ? { what: end === 'bar' ? 'bough' : 'slipped', left } : v.y < 0 && falls < 0.7 ? { what: 'landed', left: falls } : null
  const own = Math.abs(angle) > Math.PI ? angle - Math.sign(angle) * TAU : angle
  return { act: 'fly', angle: own, busy: true, comes, v: turned(v, own), pull: turned({ x: 0, y: -G }, own), air: turned(air, own), bough: barOf(wheel) - p.y, along: 0, slipped: knocked }
}
// At the bar: the seat of the hero and the frame. The body comes to the length of the arms, and goes down with the bar.
export function frameAtBar(wheel) {
  const { flight } = wheel, under = towards(flight.under ?? flight.p.y - barOf(wheel), -WHEEL.grip, 0.6 * DT), y = under + barOf(wheel), v = { x: 0, y: (y - flight.p.y) / DT }
  Object.assign(flight, { under, p: { x: flight.p.x, y: Math.max(y, WHEEL.y - 3.2 + FEET) }, v })
  return [{ p: flight.p, v }, { act: 'hang', angle: 0, busy: true, comes: null, v, pull: { x: 0, y: -G }, air: { x: 0, y: -v.y * WIND }, bough: barOf(wheel) - flight.p.y, along: 0, slipped: false }]
}
