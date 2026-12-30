import RAPIER from '@dimforge/rapier2d-compat'
import { WAGONS } from './wagons.js'
import { PLAYER } from './world.js'

// What the hero can feel: the ground under the soles, the thing they lean on and the room around them.

// Finds what is under the soles: the body, the belt or the thing, and the slope of it.
export function findGround(sim) {
  const p = sim.player.translation()
  const down = { x: 0, y: -1 }
  const length = PLAYER.half + PLAYER.radius + 0.06, v = sim.player.linvel()
  // Wedged between two edges the hero rests although there is nothing under the middle: then the edges are the ground.
  sim.still = Math.hypot(v.x, v.y) < 0.05 ? sim.still + 1 : 0
  let found = null
  for (const dx of sim.still > 2 ? [0, -0.14, 0.14, -0.2, 0.2] : [0, -0.14, 0.14]) {
    const hit = sim.world.castRayAndGetNormal(new RAPIER.Ray({ x: p.x + dx, y: p.y }, down), length, true,
      undefined, undefined, sim.playerCollider)
    if (hit && !found) {
      found = hit.collider
      sim.slope = hit.normal.y > 0.5 ? -hit.normal.x / hit.normal.y : 0
    }
  }
  sim.groundBody = found?.parent() ?? null
  const rising = sim.groundBody?.handle === sim.liftBody.handle ? sim.lift.v : 0
  sim.grounded = !!found && sim.player.linvel().y - rising < 1
  sim.belt = found ? sim.belts.find((b) => b.collider.handle === found.handle) ?? null : null
  sim.groundThing = found ? sim.things.find((t) => t.collider.handle === found.handle) ?? null : null
}

export function touches(sim, a, b) {
  let touching = false
  sim.world.contactPair(a, b, (m) => { if (m.numContacts() > 0) touching = true })
  return touching
}
// The thing the hero is leaning on, if any.
export function findPushed(sim, dir) {
  if (!dir || !sim.grounded) return null
  const p = sim.player.translation()
  return sim.things.find((t) => {
    const q = t.body.translation()
    return t !== sim.groundThing && (q.x - p.x) * dir > 0 && Math.abs(q.y - p.y) < 0.7 && touches(sim, t.collider, sim.playerCollider)
  }) ?? null
}

// How far the next thing in front of the hero is from their middle, `far` when there is none. The rays run where the lantern
// is held and where its lowest part swings.
export function roomAhead(sim, far) {
  const { x, y } = sim.player.translation()
  return Math.min(...[0.1, 0.25].map((down) => {
    const ray = new RAPIER.Ray({ x, y: y - down }, { x: sim.face, y: 0 })
    return sim.world.castRay(ray, far, true, undefined, undefined, sim.playerCollider)?.timeOfImpact ?? far
  }))
}
// How far the ground at the level of the hero's soles goes on to the left and to the right of their middle, at most `far`.
// A distance is negative when the middle is already beyond that end. A seam between two pieces of ground is no end.
export function groundEnds(sim, far = 0.6) {
  const { x, y } = sim.player.translation(), soles = y - PLAYER.half - PLAYER.radius, STEP = 0.06, HIGH = 0.2
  const carries = (at) => {
    const ray = new RAPIER.Ray({ x: x + at, y: soles + HIGH }, { x: 0, y: -1 })
    const hit = sim.world.castRay(ray, HIGH * 2, true, undefined, undefined, sim.playerCollider)
    return !!hit && Math.abs(HIGH - hit.timeOfImpact - sim.slope * at) < 0.05
  }
  const middle = [0, -0.08, 0.08, -0.16, 0.16, -0.22, 0.22].find(carries)
  if (middle === undefined) return { left: far, right: far }
  const end = (dir) => {
    let at = middle * dir, way = STEP
    while (at < far) {
      if (carries((at + STEP) * dir)) at += STEP
      else if (carries((at + STEP * 1.6) * dir)) at += STEP * 1.6
      else break
    }
    if (at >= far) return far
    for (let i = 0; i < 4; i++) {
      way /= 2
      if (carries((at + way) * dir)) at += way
    }
    return at
  }
  return { left: end(-1), right: end(1) }
}
// Where the bar of the other wagon is, seen from the hero.
export const barGap = (sim) => sim.player.translation().x - sim.otherBody.translation().x - WAGONS.half
