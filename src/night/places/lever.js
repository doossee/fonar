import RAPIER from '@dimforge/rapier2d-compat'
import { hangGate } from '../gates.js'
import { GATE2, LEVER } from '../world.js'

function createLever(world, fixed) {
  const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
    .setTranslation(LEVER.x, LEVER.y).setRotation(LEVER.tilt).setAngularDamping(1.2).setCanSleep(false))
  world.createCollider(RAPIER.ColliderDesc.cuboid(LEVER.half, LEVER.h / 2).setMass(12).setFriction(1), body)
  // The middle of the stone's mass is on the line of the plank: then its distance from the pivot is the same at any tilt.
  const up = (LEVER.h + LEVER.stoneSize) / 2
  world.createCollider(RAPIER.ColliderDesc.cuboid(LEVER.stoneSize / 2, LEVER.stoneSize / 2)
    .setMassProperties(LEVER.stone, { x: 0, y: -up }, (LEVER.stone * LEVER.stoneSize ** 2) / 6)
    .setTranslation(LEVER.stoneAt, up).setFriction(1), body)
  const joint = RAPIER.JointData.revolute({ x: LEVER.x, y: LEVER.y }, { x: 0, y: 0 })
  world.createImpulseJoint(joint, fixed, body, true)
  return body
}
function placeOnLever(body, { onLever, size }) {
  const up = (LEVER.h + size) / 2 + 0.005
  const [c, s] = [Math.cos(LEVER.tilt), Math.sin(LEVER.tilt)]
  body.setTranslation({ x: LEVER.x + onLever * c - up * s, y: LEVER.y + onLever * s + up * c }, true)
  body.setRotation(LEVER.tilt, true)
}
// The load on the plank stops at the stakes.
function holdAtStakes({ things, lever }) {
  const { body, size } = things.find((t) => t.onLever), p = body.translation(), v = body.linvel(), a = lever.rotation()
  const c = Math.cos(a), s = Math.sin(a), beyond = LEVER.stakes + size / 2 - (p.x - LEVER.x) * c - (p.y - LEVER.y) * s
  if (beyond <= 0 || beyond > size) return
  const speed = Math.min(0, v.x * c + v.y * s)
  body.setTranslation({ x: p.x + beyond * c, y: p.y + beyond * s }, true)
  body.setLinvel({ x: v.x - speed * c, y: v.y - speed * s }, true)
}

export const place = {
  gates: { gate2: GATE2 },
  bodies: ['lever'],
  camera: { whole: { x: LEVER.x, from: LEVER.x - 4, to: GATE2.x - 2 }, far: [-Infinity, Infinity] },
  create: ({ world, fixed }) => ({ lever: createLever(world, fixed) }),
  ready({ things }) {
    const load = things.find((t) => t.onLever)
    placeOnLever(load.body, load)
  },
  // Between the gate and the raised end of the plank.
  shut: (sim, { x }) => x > LEVER.x + 2 && x < GATE2.x && !sim.groundThing && sim.groundBody?.handle !== sim.lever.handle && sim.gate2 < 0.3,
  run(sim) {
    holdAtStakes(sim)
    hangGate(sim)
  },
}
