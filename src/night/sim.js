import RAPIER from '@dimforge/rapier2d-compat'
import { createAttempts, endLostNight } from './attempt.js'
import { goOn, stepUpTo } from './carry.js'
import { CART, cartSeat } from './cart.js'
import { AT_HAND, BEFORE, CORDS } from './cords.js'
import { releaseHold, workDial } from './dial.js'
import { runMachines } from './machines.js'
import { ridesCart } from './places/cart.js'
import { GATES, PLACES } from './places/index.js'
import { watch } from './rules.js'
import { SWING, seat } from './swing.js'
import { findGround, findPushed } from './touch.js'
import { DT, G } from './units.js'
import { BELTS, CHECKPOINTS, END_X, GROUND, LEVER, PLAYER, THINGS, waterAt } from './world.js'

const REACH = 1.5
// A lost night goes out slowly.
export const NIGHTFALL = 2.4
const RESET_DELAY = 1.1

await RAPIER.init()

function createSim(checkpoint = 0, nights) {
  const world = new RAPIER.World({ x: 0, y: -G })
  world.timestep = DT
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
  const slab = (x, y, w, h) =>
    world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2).setTranslation(x, y).setFriction(1), fixed)

  for (const { x0, x1, top } of GROUND) slab((x0 + x1) / 2, top - 5, x1 - x0, 10)
  slab(GROUND[0].x0 - 0.5, 5, 1, 20)
  const belts = BELTS.map((b) => ({
    ...b, own: 'speed', offset: 0, gifts: b.speed ? [{ kind: 'speed', amount: b.speed }] : [],
    collider: slab((b.x0 + b.x1) / 2, b.top - 5, b.x1 - b.x0, 10),
  }))
  const moving = (x, y, w, h) => {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y))
    world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2).setFriction(1), body)
    return body
  }
  const tasks = createAttempts(nights), closed = Object.fromEntries(GATES.map(({ name }) => [name, 0]))
  const gateBodies = Object.fromEntries(GATES.map(({ name, x, bottom, w, h }) => [name, moving(x, bottom + h / 2, w, h)]))
  const machines = Object.assign({}, closed, ...PLACES.map(({ create }) => create?.({ world, fixed, slab, moving, tasks })))

  const things = THINGS.map((t) => {
    const kind = t.guided ? RAPIER.RigidBodyDesc.kinematicPositionBased() : RAPIER.RigidBodyDesc.dynamic().setCcdEnabled(true)
    const body = world.createRigidBody(kind.setTranslation(t.x ?? 0, t.y ?? 0))
    if (t.upright) body.lockRotations(true, true)
    const shape = t.shape === 'box'
      ? RAPIER.ColliderDesc.roundCuboid(t.size / 2 - 0.03, t.size / 2 - 0.03, 0.03)
      : RAPIER.ColliderDesc.ball(t.size / 2)
    const collider = world.createCollider(
      shape.setMass(t.mass).setFriction(1).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Multiply), body)
    return { ...t, body, collider, own: t.gift?.kind, gifts: t.gift ? [t.gift] : [] }
  })
  const start = CHECKPOINTS[checkpoint]
  const player = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().lockRotations().setCcdEnabled(true)
    .setTranslation(start.x, start.y + PLAYER.half + PLAYER.radius + 0.01))
  const playerCollider = world.createCollider(RAPIER.ColliderDesc.capsule(PLAYER.half, PLAYER.radius)
    .setMass(PLAYER.mass).setFriction(0).setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min), player)

  const sim = {
    ...machines, world, belts, things, player, playerCollider, checkpoint, gateBodies, gateSpeeds: { ...closed },
    // `tasks` are the places with a calculation, `tried` the last one whose cord was pulled, `hold` the hands on a shoe or a crank,
    // `beside` the place at whose irons the hero stands, `worked` the one whose handle was used last, `goes` the way to a handle,
    // `told` which place each event of this step comes from.
    tasks, tried: null, hold: null, beside: null, worked: null, goes: null, told: {},
    // `carried` is the place and the speed that a machine gives to the hero, `ownFrame` how they are turned and what they feel there.
    carried: null, ownFrame: null, tumble: null, thrown: false, input: { dir: 0 },
    belt: null, lantern: null, face: 1, grounded: false, groundThing: null, groundBody: null, slope: 0, push: 0, brake: null, stuck: 0, still: 0, frame: 0,
    over: null, overTime: 0, reset: false, finished: false, events: [],
  }
  sim.risers = PLACES.flatMap(({ risers }) => risers?.(sim) ?? [])
  for (const { ready } of PLACES) ready?.(sim)
  return sim
}
// How far from the pivot a plumb line from a point meets the plank: what the weight there has to be multiplied by.
export const leverArm = (sim, { x }) => (x - LEVER.x) / Math.cos(sim.lever.rotation())

function settle(thing) {
  if (thing.own === 'speed') return
  const has = (kind) => thing.gifts.some((g) => g.kind === kind)
  const grip = thing.own !== 'grip' || has('grip') ? 1 : 0
  const extra = thing.gifts.reduce((sum, g) => sum + (g.kind === 'weight' ? g.amount : 0), 0)
  thing.collider.setFriction(grip * (thing.mu ?? 1))
  // Rapier keeps the old friction in a steady contact; switching the collider off and on renews it.
  thing.collider.setEnabled(false)
  thing.collider.setEnabled(!thing.guided)
  thing.weight = (thing.own === 'weight' ? 0 : thing.mass) + extra
  thing.grip = grip
  thing.body.setGravityScale(thing.weight / thing.mass, true)
}

// The point of a thing or a belt that the lantern reaches for.
export function spot(sim, thing) {
  if (thing.body) return thing.body.translation()
  return { x: Math.max(thing.x0 + 0.2, Math.min(thing.x1 - 0.2, sim.player.translation().x)), y: thing.top - 0.05 }
}
export function nearest(sim) {
  const p = sim.player.translation()
  let best = null
  // Only a belt can take a speed, and an empty lantern looks for something to take.
  const speed = sim.lantern?.kind === 'speed'
  // What a machine has taken over is `held`.
  const fits = (thing) => !thing.held && (sim.lantern ? !speed || thing.own === 'speed' : thing.gifts.length)
  for (const thing of [...sim.things, ...sim.belts].filter(fits)) {
    const t = spot(sim, thing), sunk = t.y < waterAt(t.x)
    const distance = Math.hypot(t.x - p.x, t.y - p.y) - (thing.size ?? 0) / 2
    if (distance < REACH && !sunk && (!best || distance < best.distance)) best = { thing, distance }
  }
  return best?.thing ?? null
}

// The machine whose handle the hero can take hold of right now, if any: its place and the name of the handle.
function findHandle(sim) {
  if (!sim.grounded || sim.hold) return null
  const { x } = sim.player.translation(), reaches = (handle) => Math.abs(x - handle) < 0.9
  for (const place of PLACES) {
    const name = place.handles?.(sim, reaches, x)
    if (name) return { place, name }
  }
  return null
}
export const nearMachine = (sim) => findHandle(sim)?.name ?? null
function workHandle(sim, { place, name }) {
  sim.worked = place.id
  if (place.work[name](sim) !== 'later') sim.events.push(name)
}
// The hand goes to the tassel only from near it, so the hero may have to step up first. Returns whether they do.
function stepsToCord(sim, { place, name }) {
  const at = name === 'cord' ? CORDS[place.id]?.(sim) : undefined, away = sim.player.translation().x - at
  if (!(Math.abs(away) > AT_HAND)) return false
  stepUpTo(sim, at + Math.sign(away) * BEFORE, () => {
    const handle = findHandle(sim)
    if (handle?.name !== 'cord') return
    sim.face = -Math.sign(away)
    workHandle(sim, handle)
  }, { stands: true })
  return true
}
// One button: an empty lantern takes a property from the nearest thing, a full one gives it away.
export function useLantern(sim) {
  if (sim.over) return false
  if (sim.goes) return !!sim.goes.pulls++
  if (sim.hold) return releaseHold(sim)
  if (sim.carried) return PLACES.reduce((done, { letGo }) => letGo?.(sim) || done, false)
  const handle = findHandle(sim)
  if (handle) {
    if (!stepsToCord(sim, handle)) workHandle(sim, handle)
    return true
  }
  const thing = nearest(sim)
  if (!thing) return false
  if (sim.lantern) {
    // A foreign property goes under the thing's own one, so that its own can still be taken.
    if (sim.lantern.kind === thing.own) thing.gifts.push(sim.lantern)
    else thing.gifts.unshift(sim.lantern)
    if (thing.id === 'crate' && sim.lantern.kind === 'grip') {
      const v = thing.body.linvel().x
      sim.brake = { v: Math.abs(v), way: Math.sign(v), from: thing.body.translation().x, distance: null }
    }
    sim.lantern = null
    sim.events.push('give')
  } else {
    if (!thing.gifts.length) return false
    sim.lantern = thing.gifts.pop()
    if (thing.id === 'crate') sim.brake = null
    sim.events.push('take')
  }
  settle(thing)
  return true
}

function movePlayer(sim, input) {
  if (sim.carried) return (sim.pushed = null)
  for (const { steer } of PLACES) input = steer?.(sim, input) ?? input
  if (sim.goes) input = goOn(sim)
  else if (sim.hold) input = workDial(sim, input)
  const v = sim.player.linvel()
  if (input.dir && !input.keepsFace) sim.face = input.dir
  const carrier = sim.groundBody?.linvel().x ?? 0
  const rides = sim.groundBody?.handle === sim.seatBody.handle
  // On the swing the hero holds the ropes: stops at the edge of the seat and leaves it only by a jump.
  const onCart = ridesCart(sim)
  // On a gondola that moves in the experiment the hero holds on as well.
  const holds = onCart && ['trial', 'home'].includes(sim.cart.state)
  if (sim.grounded) sim.frame = sim.belt?.speed ?? (onCart ? sim.cart.v : 0)
  const from = sim.player.translation().x
  const atEdge = (rides && (from - seat(sim.swing).x) * input.dir > SWING.half - 0.3) ||
    (holds && (from - cartSeat(sim.cart).x) * input.dir > CART.room)
  const step = atEdge ? 0 : input.dir * PLAYER.speed * (rides ? 0.5 : 1)
  // Steps are measured from what carries the hero, and a jump keeps that speed.
  const walking = step + (input.dir && !rides ? sim.frame : carrier || sim.frame)
  // In the air nothing slows the hero down: the speed of the swing is carried into the jump.
  // Who is thrown flies as they were thrown.
  if (sim.grounded && sim.thrown) {
    // The leaves take most of the speed of the fall.
    sim.thrown = false
    sim.player.setLinvel({ x: v.x * 0.4, y: v.y }, true)
  }
  const flying = !sim.grounded && (input.dir * v.x > PLAYER.speed || (sim.thrown && !input.dir))
  const target = flying ? v.x : walking + sim.drawn
  // Feet push only against something that has grip; in the air a little control is left for the jump.
  const grip = sim.grounded ? sim.groundThing?.grip ?? 1 : 0.8
  sim.pushed = findPushed(sim, input.dir)
  // A person has limited power, so the harder the push, the slower it goes.
  const force = sim.pushed ? Math.min(PLAYER.force, PLAYER.power / Math.max(0.1, Math.abs(v.x))) : PLAYER.force
  // Whoever holds the shoe or the gondola of the experiment is drawn along by it.
  const limit = force * grip * (rides || holds ? 6 : sim.hold ? 3 : 1) * DT
  const impulse = Math.max(-limit, Math.min(limit, (target - v.x) * PLAYER.mass))
  sim.player.applyImpulse({ x: impulse, y: 0 }, true)
  if (input.jump && sim.grounded && !holds) {
    const push = rides ? carrier + input.dir * PLAYER.speed * 0.5 : sim.player.linvel().x
    sim.player.setLinvel({ x: push, y: PLAYER.jump }, true)
    sim.events.push('jump')
  }
}

// The force with which the hero really pushes: it beats the friction of the thing and changes its speed.
function pushOf({ pushed, face }, before) {
  const { body, mass, weight, grip, mu = 1 } = pushed, v = body.linvel().x
  if (Math.abs(v) < 0.01) return PLAYER.force
  return Math.max(0, Math.min(PLAYER.force, ((v - before) / DT) * mass * face + grip * mu * weight * G))
}

export function stepSim(sim, input) {
  sim.events.length = 0
  if (sim.over) input = { dir: 0 }
  sim.input = input
  findGround(sim)
  // First the hands and then the feet: whoever has taken hold of a machine does not jump away in the same moment.
  if (input.use) useLantern(sim)
  movePlayer(sim, input)
  runMachines(sim)
  const before = sim.pushed?.body.linvel().x
  sim.world.step()
  sim.push += ((sim.pushed ? pushOf(sim, before) : 0) - sim.push) * 0.15

  const p = sim.player.translation()
  CHECKPOINTS.forEach((c, i) => {
    if (i > sim.checkpoint && sim.grounded && p.x > c.x && p.y > c.y) {
      sim.checkpoint = i
      sim.lantern = null
      sim.events.push('passed')
    }
  })
  if (sim.brake?.distance === null) {
    // Rocking back on its edge after that is no part of the way.
    const crate = sim.things.find((t) => t.id === 'crate').body
    if (crate.linvel().x * sim.brake.way < 0.01) sim.brake.distance = Math.abs(crate.translation().x - sim.brake.from)
  }
  watch(sim)
  endLostNight(sim)
  if (sim.over) {
    sim.overTime += DT
    if (sim.overTime > (sim.over === 'night' ? NIGHTFALL : RESET_DELAY)) sim.reset = true
  }
  if (p.x > END_X && !sim.finished) {
    sim.finished = true
    sim.events.push('home')
  }
}

// `nights` holds the numbers of the places with a calculation, as `createAttempts` takes them.
export function startSim(checkpoint, nights) {
  const sim = createSim(checkpoint, nights)
  sim.things.forEach(settle)
  return sim
}
export const dispose = (sim) => sim.world.free()
