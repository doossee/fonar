import RAPIER from '@dimforge/rapier2d-compat'
import { DT, G } from './units.js'
import { GATE, GATE0, GATE1, GATE2, LEVER } from './world.js'

// This much of a gate stays in its frame when it is up.
const HOUSED = 0.6
// The hat stands up above the body that the physics knows.
const HAT = 0.1

// How far something `w` wide with its lower edge at (x, y) can come down, at most `way`, before it rests on the hero or
// on a thing. Who only leans on its side is not under it.
export function wayDown({ world, player }, { x, y, w }, way) {
  const thin = 0.02, edge = new RAPIER.Cuboid(w / 2, thin), { ONLY_DYNAMIC } = RAPIER.QueryFilterFlags
  const hit = world.castShape({ x, y: y + thin }, 0, { x: 0, y: -1 }, edge, 0, way + HAT, true, ONLY_DYNAMIC)
  if (!hit || hit.normal1.y < 0.35) return way
  const free = hit.time_of_impact - (hit.collider.parent().handle === player.handle ? HAT : 0)
  return Math.max(0, Math.min(way, free))
}
// Moves a gate by a part of its way. Returns false when it has come to rest on somebody.
function shift(sim, name, { x, w, h, bottom }, change) {
  const long = h - HOUSED, level = sim[name], down = (level - Math.max(0, Math.min(1, level + change))) * long
  const free = down > 0 ? wayDown(sim, { x, y: bottom + level * long, w }, down) : down
  sim[name] = level - free / long
  return free === down
}

// A counterweight on a tackle draws a gate up with twice its weight; down it falls no faster than a stone.
export function moveGate(sim, name, gate, opens, speed) {
  const { gateSpeeds } = sim, pull = (G / (gate.h - HOUSED)) * DT
  const v = opens ? Math.min(speed, gateSpeeds[name] + 2 * pull) : gateSpeeds[name] - pull, level = sim[name] + v * DT
  const free = shift(sim, name, gate, v * DT), struck = level <= 0 && v < -0.5
  gateSpeeds[name] = !free ? 0 : level > 0 && level < 1 ? v : struck ? -v * 0.12 : 0
}
// This gate hangs on the lever: it follows the end of the plank.
export function hangGate(sim) {
  const { gateSpeeds } = sim, pull = (G / (GATE2.h - HOUSED)) * DT, fastest = 2.5
  const goal = Math.max(0, Math.min(1, (LEVER.tilt - 0.03 - sim.lever.rotation()) / (2 * LEVER.tilt - 0.06)))
  const v = Math.max(-fastest, Math.min(0, gateSpeeds.gate2) - pull, Math.min(fastest, (goal - sim.gate2) / DT))
  gateSpeeds.gate2 = shift(sim, 'gate2', GATE2, v * DT) ? v : 0
}
export function placeGates(sim) {
  const raise = (body, { x, h, bottom }, level) =>
    body.setNextKinematicTranslation({ x, y: bottom + h / 2 + level * (h - HOUSED) })
  raise(sim.gate0Body, GATE0, sim.gate0)
  raise(sim.gate1Body, GATE1, sim.gate1)
  raise(sim.gateBody, GATE, sim.gate)
  raise(sim.gate2Body, GATE2, sim.gate2)
}
