import RAPIER from '@dimforge/rapier2d-compat'
import { judge, pullCord } from '../attempt.js'
import { loadOn, thingOf } from '../carry.js'
import { moveGate } from '../gates.js'
import { createIrons, ironHandle, moveIron, stepIrons } from '../irons.js'
import { touches } from '../touch.js'
import { DT, G, towards } from '../units.js'
import { AT } from '../way.js'
import { WEIGHT, boulderMass, createWeight, dropBar, hangMore, isPressed, stepWeight } from '../weight.js'
import { BOULDER, BRIDGE, BRIDGE_LIMIT, GATE, PLAYER, UPPER, waterAt } from '../world.js'

// The boards beside the load go down first and tip towards it, the others follow.
function breakBridge(sim) {
  const loads = sim.things.filter((t) => touches(sim, sim.bridge, t.collider)).sort((a, b) => b.weight - a.weight)
  const loadX = (loads[0]?.body ?? sim.player).translation().x, count = 6, w = (BRIDGE.x1 - BRIDGE.x0) / count
  sim.world.removeCollider(sim.bridge, true)
  sim.bridge = null
  sim.broken = { load: sim.bridgeLoad }
  sim.events.push('break')
  for (let i = 0; i < count; i++) {
    const x = BRIDGE.x0 + w * (i + 0.5), near = 1 / (0.6 + Math.abs(x - loadX))
    const body = sim.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x, BRIDGE.top - BRIDGE.h / 2)
      .setLinvel(0, -1.2 * near).setAngvel(Math.sign(x - loadX) * 1.6 * near))
    sim.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2 - 0.02, BRIDGE.h / 2).setMass(8), body)
    sim.planks.push({ body, w })
  }
}
// Wood swims: the water lifts each half of a board with the weight of the water that this half pushes away.
const WOOD = 0.55
function floatPlanks({ planks }) {
  for (const { body, w } of planks) {
    const { x, y } = body.translation(), a = body.rotation(), water = waterAt(x)
    const wet = [-w / 4, w / 4].reduce((sum, along) => {
      const at = { x: x + Math.cos(a) * along, y: y + Math.sin(a) * along }
      const part = Math.max(0, Math.min(1, (water - at.y) / BRIDGE.h + 0.5)) / 2
      if (part) body.applyImpulseAtPoint({ x: 0, y: (body.mass() * G * part * DT) / WOOD }, at, true)
      return sum + part
    }, 0)
    body.setLinearDamping(wet * 7)
    body.setAngularDamping(wet * 5)
  }
}

const RADIUS = BOULDER.size / 2
const { Dynamic, KinematicPositionBased } = RAPIER.RigidBodyType
// The plate takes the boulder over: it rolls to the middle and goes up and down with the plate, behind the footboard.
function takeOver(sim, boulder) {
  sim.onPlate = true
  boulder.body.setBodyType(KinematicPositionBased, true)
}
function letGo(sim, boulder) {
  sim.onPlate = false
  boulder.body.setBodyType(Dynamic, true)
  boulder.body.setTranslation({ x: WEIGHT.x, y: UPPER + RADIUS + 0.002 }, true)
  boulder.body.setLinvel({ x: 0, y: 0 }, true)
  boulder.body.setAngvel(0, true)
  boulder.collider.setEnabled(true)
}
const ROLLS = 0.7
function leadBoulder(sim) {
  const { weight } = sim, boulder = thingOf(sim, 'boulder'), { body, collider } = boulder, { x, y } = body.translation(), heavy = boulder.weight > 0
  if (!sim.onPlate) {
    // Without gravity every seam of the ground would send it up for good, so it is kept down on its way.
    const v = body.linvel()
    if (!heavy) body.setLinvel({ x: v.x, y: Math.max(-0.5, Math.min(0, (UPPER + RADIUS - y) * 6)) }, true)
    // A stop behind the plate keeps the boulder from rolling farther.
    if (x > WEIGHT.x && x < GATE.x) {
      body.setTranslation({ x: WEIGHT.x, y }, true)
      body.setLinvel({ x: 0, y: body.linvel().y }, true)
    }
    if (!heavy || Math.abs(x - WEIGHT.x) > WEIGHT.shaft - 0.2 || y > UPPER + RADIUS + 0.05) return
    takeOver(sim, boulder)
  }
  collider.setEnabled(false)
  const p = sim.player.translation(), at = towards(x, WEIGHT.x, ROLLS * DT)
  const clear = Math.abs(p.x - WEIGHT.x) > RADIUS + PLAYER.radius + 0.03
  if (!heavy && weight.plate.rests && !weight.loaded && clear) return letGo(sim, boulder)
  body.setNextKinematicTranslation({ x: at, y: UPPER + RADIUS - weight.plate.at })
  body.setNextKinematicRotation(body.rotation() - (at - x) / RADIUS)
}

function run(sim) {
  sim.bridgeLoad = sim.bridge ? loadOn(sim, sim.bridge) : 0
  if (sim.bridgeLoad > BRIDGE_LIMIT) breakBridge(sim)
  floatPlanks(sim)
  leadBoulder(sim)
  const { weight, tasks } = sim, boulder = thingOf(sim, 'boulder')
  // From the cord on the machine has the boulder, and the lantern does not reach into it.
  boulder.held = tasks.weight.state !== 'set'
  const events = stepWeight(weight, sim.onPlate && boulder.weight > 0 && Math.abs(boulder.body.translation().x - WEIGHT.x) < 0.01, DT)
  sim.events.push(...events)
  if (events.includes('tries')) judge(sim, 'weight')
  stepIrons(sim, sim.weightIrons)
  moveGate(sim, 'gate', GATE, weight.opened, 0.6)
}

export const place = {
  gates: { gate: GATE },
  camera: {
    whole: { x: WEIGHT.x + 3.9, from: WEIGHT.x - 1.4, to: WEIGHT.x + WEIGHT.cord + 0.4 },
    far: [AT.weight + 15.5, AT.haul + 1], across: [13.6, 0.5, 0.74], acrossFrom: AT.weight + 15.5,
    level: [WEIGHT.x - 2.5, GATE.x + 0.6, () => UPPER - 0.5],
  },
  create: ({ slab, tasks }) => {
    const weight = createWeight(tasks.weight)
    slab(WEIGHT.x, UPPER - 0.05, WEIGHT.shaft * 2, 0.1)
    return {
      weight, gate: weight.opened ? 1 : 0, onPlate: weight.loaded, weightIrons: createIrons('weight', WEIGHT.x + WEIGHT.rack, UPPER, tasks.weight),
      bridge: slab((BRIDGE.x0 + BRIDGE.x1) / 2, BRIDGE.top - BRIDGE.h / 2, BRIDGE.x1 - BRIDGE.x0, BRIDGE.h), planks: [], bridgeLoad: 0, broken: null,
    }
  },
  ready(sim) {
    const boulder = thingOf(sim, 'boulder'), mass = boulderMass(sim.weight.q)
    Object.assign(boulder, { mass, gifts: [{ kind: 'weight', amount: mass }] })
    boulder.collider.setMass(mass)
    if (!sim.weight.loaded) return
    takeOver(sim, boulder)
    boulder.body.setTranslation({ x: WEIGHT.x, y: UPPER + RADIUS - sim.weight.plate.at }, true)
  },
  handles(sim, reaches) {
    if (reaches(WEIGHT.scales)) return 'scales'
    if (sim.tasks.weight.state !== 'set') return null
    return ironHandle(sim, sim.weightIrons) ?? (reaches(WEIGHT.x + WEIGHT.cord) && isPressed(sim.weight) ? 'cord' : null)
  },
  work: {
    scales: ({ weight }) => hangMore(weight),
    iron: (sim) => moveIron(sim, sim.weightIrons),
    cord(sim) {
      dropBar(sim.weight, sim.tasks.weight.set)
      pullCord(sim, 'weight')
    },
  },
  run,
  // A boulder that has been brought over the bridge waits on this side of it on the next night. One that has broken the bridge has
  // not been brought over, wherever it drifts in the gorge.
  keep(sim, was, { boulder }) {
    if (!was.bridge || boulder.x < BRIDGE.x1 || sim.onPlate) return
    thingOf(sim, 'boulder').body.setTranslation({ x: BRIDGE.x1 + RADIUS + 0.06, y: UPPER + RADIUS }, true)
  },
}
