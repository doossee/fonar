import RAPIER from '@dimforge/rapier2d-compat'
import { CART, cartSeat, createCart, pullCart } from './cart.js'
import { HIDE, drumSeat, ridesCart, ridesDrum, ridesLift, ridesWagon, runMachines } from './machines.js'
import { watch } from './rules.js'
import { SLOPE, createLift, liftSeat, releaseLift } from './slope.js'
import { STAR, createStar, letGo, pullOf, takePole } from './star.js'
import { SWING, createSwing, seat, turnCrank } from './swing.js'
import { THROW, bridgePose, bucketFloor, createThrow } from './throw.js'
import { barGap, findGround, findPushed } from './touch.js'
import { DRUM, createDrum, handleOf, hookWeight, letGoBough, stamp } from './drum.js'
import { DT, G } from './units.js'
import { WAGONS, createWagons, pushOff, wagonSeats } from './wagons.js'
import { WHEEL, board, createWheel, shiftBelt, turnHand } from './wheel.js'
import {
  BELTS, BRIDGE, CHECKPOINTS, END_X, GATE, GATE0, GATE1, GATE2, GROUND, LEVER, LOG, PLATE, PLAYER, TERRACE, THINGS, waterAt,
} from './world.js'

const REACH = 1.5
const RESET_DELAY = 1.1

await RAPIER.init()

function createSim(checkpoint = 0) {
  const world = new RAPIER.World({ x: 0, y: -G })
  world.timestep = DT
  const fixed = world.createRigidBody(RAPIER.RigidBodyDesc.fixed())
  const slab = (x, y, w, h) =>
    world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2).setTranslation(x, y).setFriction(1), fixed)

  for (const { x0, x1, top } of GROUND) slab((x0 + x1) / 2, top - 5, x1 - x0, 10)
  slab(-86.5, 5, 1, 20)
  const belts = BELTS.map((b) => ({
    ...b, own: 'speed', offset: 0, gifts: b.speed ? [{ kind: 'speed', amount: b.speed }] : [],
    collider: slab((b.x0 + b.x1) / 2, b.top - 5, b.x1 - b.x0, 10),
  }))
  const { from, to, wall, w } = THROW.bucket
  slab(THROW.edge + (from + to) / 2, bucketFloor - w / 2, to - from + 2 * w, w)
  for (const x of [from - w / 2, to + w / 2]) slab(THROW.edge + x, bucketFloor + wall / 2, w, wall)
  slab((TERRACE.x0 + TERRACE.x1) / 2, TERRACE.top - TERRACE.h / 2, TERRACE.x1 - TERRACE.x0, TERRACE.h)
  slab(LOG.x, LOG.y, LOG.w, LOG.h)
  const bridge = slab((BRIDGE.x0 + BRIDGE.x1) / 2, BRIDGE.top - BRIDGE.h / 2, BRIDGE.x1 - BRIDGE.x0, BRIDGE.h)
  const plate = slab(PLATE.x, PLATE.top - 0.05, PLATE.w, 0.1)
  const moving = (x, y, w, h) => {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y))
    world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, h / 2).setFriction(1), body)
    return body
  }
  const [gate0Body, gateBody, gate1Body, gate2Body] = [GATE0, GATE, GATE1, GATE2].map(({ x, bottom, w, h }) => moving(x, bottom + h / 2, w, h))
  const lever = createLever(world, fixed)
  const swing = createSwing()
  const at = seat(swing)
  const seatBody = moving(at.x, at.y, SWING.half * 2, SWING.thickness)

  const cart = createCart()
  const deck = cartSeat(cart)
  const cartBody = moving(deck.x, deck.y, CART.half * 2, CART.h)

  const wagons = createWagons()
  const seats = wagonSeats(wagons)
  const [ownBody, otherBody] = [seats.own, seats.other].map(({ x, y }) => moving(x, y, WAGONS.half * 2, WAGONS.h))

  const thrower = createThrow(), drawbridge = bridgePose(thrower)
  const bridgeBody = moving(drawbridge.x, drawbridge.y, THROW.bank - THROW.edge, THROW.bridge.h)
  bridgeBody.setRotation(drawbridge.angle, true)
  const lift = createLift(), cabin = liftSeat(lift)
  const liftBody = moving(cabin.x, cabin.y, SLOPE.half * 2, SLOPE.h)

  const drum = createDrum(), hide = drumSeat(drum)
  const drumBody = moving(hide.x, hide.y, DRUM.half * 2, HIDE)

  const things = THINGS.map((t) => {
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(t.x ?? 0, t.y ?? 0).setCcdEnabled(true))
    if (t.onLever) placeOnLever(body, t)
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

  return {
    belts, belt: null, trail: null, cart, cartBody, bridgeBody, wagons, ownBody, otherBody, hands: null, goes: null, thrower, lift, liftBody,
    gate0Body, gate0: 0, timer: 0, gate1Body, gate1: 0, gate2: 0, gate: 0, gateSpeeds: { gate0: 0, gate: 0, gate1: 0, gate2: 0 },
    world, things, bridge, plate, gateBody, gate2Body, lever, swing, seatBody, player, playerCollider, checkpoint,
    // `carried` is the place and the speed that a machine gives to the hero, `ownFrame` how they are turned and what they feel there.
    star: createStar(), drawn: 0, drum, drumBody, input: { dir: 0 },
    wheel: createWheel(), tumble: null, carried: null, ownFrame: null, thrown: false, path: null,
    planks: [], lantern: null, face: 1, grounded: false, groundThing: null, groundBody: null, slope: 0,
    push: 0, brake: null, bridgeLoad: 0, broken: null, plateLoad: 0, pressed: false, stuck: 0, still: 0, frame: 0,
    over: null, overTime: 0, reset: false, finished: false, events: [],
  }
}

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
  thing.collider.setEnabled(true)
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
  const fits = (thing) => (sim.lantern ? !speed || thing.own === 'speed' : thing.gifts.length)
  for (const thing of [...sim.things, ...sim.belts].filter(fits)) {
    const t = spot(sim, thing), sunk = t.y < waterAt(t.x)
    const distance = Math.hypot(t.x - p.x, t.y - p.y) - (thing.size ?? 0) / 2
    if (distance < REACH && !sunk && (!best || distance < best.distance)) best = { thing, distance }
  }
  return best?.thing ?? null
}

// The machine whose handle the hero can take hold of right now, if any.
export function nearMachine(sim) {
  const { x } = sim.player.translation(), reaches = (handle) => Math.abs(x - handle) < 0.9
  if (sim.grounded && reaches(SWING.crankX)) return 'crank'
  if (sim.grounded && reaches(WHEEL.shifter)) return 'belt'
  if (sim.grounded && reaches(WHEEL.crank)) return 'hand'
  if (sim.grounded && reaches(WHEEL.x) && sim.wheel.state === 'ready') return 'bucket'
  if (sim.grounded && sim.star.state === 'free' && Math.abs(Math.abs(x - STAR.x) - STAR.wall) < 0.95) return 'pole'
  if (sim.grounded && reaches(DRUM.lever)) return 'weights'
  if (ridesDrum(sim) && sim.drum.state === 'ready') return 'stamp'
  if (ridesWagon(sim) && sim.wagons.state === 'ready' && !sim.hands && x < WAGONS.ownX) return 'push'
  if (ridesLift(sim) && sim.lift.state === 'ready' && reaches(SLOPE.liftX + SLOPE.cord)) return 'lift'
  const waits = ridesCart(sim) && ['ready', 'stopped'].includes(sim.cart.state)
  return waits && reaches(cartSeat(sim.cart).x + CART.lever) ? 'cart' : null
}

// What the handles do.
const WORK = {
  crank: ({ swing }) => turnCrank(swing),
  lift: ({ lift }) => releaseLift(lift, PLAYER.mass),
  cart(sim) {
    if (sim.cart.state === 'ready') sim.trail = { of: 'cart', time: 0, marks: [sim.cart.s] }
    pullCart(sim.cart)
  },
  belt: ({ wheel }) => shiftBelt(wheel),
  hand: ({ wheel }) => turnHand(wheel),
  bucket: ({ wheel, player }) => board(wheel, player.translation()),
  pole({ star, player }) {
    const { x, y } = player.translation()
    takePole(star, Math.sign(x - STAR.x), x - STAR.x, y - STAR.y)
  },
  weights: ({ drum }) => hookWeight(drum),
  stamp: ({ drum, player }) => stamp(drum, player.translation().x - DRUM.x),
}
// Whoever holds a pole or a bough lets go of it.
function letGoOf({ star, drum, events }) {
  if (letGoBough(drum)) events.push('loose')
  if (star.state !== 'hold') return false
  letGo(star)
  return true
}
// One button: an empty lantern takes a property from the nearest thing, a full one gives it away.
export function useLantern(sim) {
  if (sim.over || sim.hands) return false
  if (sim.goes) return !!sim.goes.pulls++
  if (sim.carried) return letGoOf(sim)
  const machine = nearMachine(sim)
  if (machine === 'weights' && stepsUp(sim)) return true
  if (machine === 'push') {
    sim.hands = { time: 0, held: 0 }
    return true
  }
  if (machine) {
    WORK[machine](sim)
    sim.events.push(machine)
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

// The way that the hero needs to stop.
const slideOf = ({ player }) => (player.linvel().x ** 2 * PLAYER.mass) / (2 * PLAYER.force)
// Before the push the hero steps up to the bar and takes hold of it. A box in the way must not hold up the push for ever.
function takeBar(sim) {
  const { hands } = sim
  hands.time += DT
  if (!hands.held && hands.time < 1 && barGap(sim) - slideOf(sim) > 0.2) return { dir: -1 }
  sim.face = -1
  hands.held += DT
  if (hands.held > 0.4) {
    sim.hands = null
    pushOff(sim.wagons)
    sim.events.push('push')
  }
  return { dir: 0 }
}

// The handle of the drum's lever swings so wide that the hero steps up to it first, if the arm is too short from here. `pulls`
// counts how often the button was pressed meanwhile.
function stepsUp(sim) {
  const at = DRUM.lever + handleOf(sim.drum), away = sim.player.translation().x - at
  if (Math.abs(away) < 0.42) return false
  sim.goes = { to: at + 0.28 * Math.sign(away), time: 0, pulls: 1 }
  return true
}
function goToLever(sim) {
  const { goes } = sim, way = goes.to - sim.player.translation().x
  goes.time += DT
  if (goes.time < 1 && Math.abs(way) - slideOf(sim) > 0.03) return { dir: Math.sign(way) }
  sim.goes = null
  while (goes.pulls--) hookWeight(sim.drum)
  sim.events.push('weights')
  return { dir: 0 }
}

// The star pulls whoever is near it. Feet on the ground hold against that; in the air one drifts towards it.
const NEAR = 14
function drift(sim) {
  const { x, y } = sim.player.translation(), dx = x - STAR.x, dy = y - STAR.y
  if (sim.grounded || Math.hypot(dx, dy) > NEAR) return (sim.drawn = 0)
  const v = sim.player.linvel(), pull = pullOf(dx, dy)
  sim.drawn += pull.x * DT
  sim.player.setLinvel({ x: v.x + pull.x * DT, y: v.y + pull.y * DT }, true)
}
function movePlayer(sim, input) {
  if (sim.carried) return (sim.pushed = null)
  drift(sim)
  if (sim.hands) input = takeBar(sim)
  else if (sim.goes) input = goToLever(sim)
  else if (sim.wagons.state === 'push') input = { dir: 0 }
  // The hands are off the crate while it brakes, or its way would be longer than its speed makes it.
  else if (sim.brake?.distance === null && findPushed(sim, input.dir)?.id === 'crate') input = { ...input, dir: 0 }
  const v = sim.player.linvel()
  if (input.dir) sim.face = input.dir
  const carrier = sim.groundBody?.linvel().x ?? 0
  const rides = sim.groundBody?.handle === sim.seatBody.handle
  // On the swing the hero holds the ropes: stops at the edge of the seat and leaves it only by a jump.
  const onCart = ridesCart(sim), onWagon = ridesWagon(sim), { own, empty } = sim.wagons
  // In a running gondola the hero holds on as well: the way to the ledge is a gondola that stops there, not a leap from it.
  const holds = onCart && ['run', 'back'].includes(sim.cart.state)
  const rolls = onWagon && sim.wagons.state === 'run' && !sim.wagons.docked
  if (sim.grounded) {
    sim.frame = sim.belt?.speed ?? (onCart ? sim.cart.v : onWagon ? own.v : 0)
    sim.offWagon = rolls
  }
  const from = sim.player.translation().x
  const atEdge = (rides && (from - seat(sim.swing).x) * input.dir > SWING.half - 0.3) ||
    (holds && (from - cartSeat(sim.cart).x) * input.dir > CART.room) ||
    (rolls && own.s < WAGONS.toGate - 0.5 && (from - wagonSeats(sim.wagons).own.x) * input.dir > WAGONS.half - 0.3)
  const step = atEdge ? 0 : input.dir * PLAYER.speed * (rides ? 0.5 : 1)
  // Steps are measured from what carries the hero, and a jump keeps that speed.
  const walking = step + (input.dir && !rides ? sim.frame : carrier || sim.frame)
  // In the air nothing slows the hero down: the speed of the swing is carried into the jump.
  // Off a free wagon there is nothing to push against in the air at all, and who is thrown flies as they were thrown.
  if (sim.grounded && sim.thrown) {
    // The leaves take most of the speed of the fall.
    sim.thrown = false
    sim.player.setLinvel({ x: v.x * 0.4, y: v.y }, true)
  }
  const flying = !sim.grounded && (sim.offWagon || input.dir * v.x > PLAYER.speed || (sim.thrown && !input.dir))
  const target = flying ? v.x : walking + sim.drawn
  // Feet push only against something that has grip; in the air a little control is left for the jump.
  const grip = sim.grounded ? sim.groundThing?.grip ?? 1 : 0.8
  sim.pushed = findPushed(sim, input.dir)
  // A person has limited power, so the harder the push, the slower it goes.
  const force = sim.pushed ? Math.min(PLAYER.force, PLAYER.power / Math.max(0.1, Math.abs(v.x))) : PLAYER.force
  const limit = force * grip * (rides ? 6 : 1) * DT
  const impulse = Math.max(-limit, Math.min(limit, (target - v.x) * PLAYER.mass))
  sim.player.applyImpulse({ x: impulse, y: 0 }, true)
  // Feet push the wagon back exactly as hard as the wagon pushes the hero forward.
  if (rolls) own.v -= impulse / empty
  if (input.jump && sim.grounded && !holds) {
    let push = rides ? carrier + input.dir * PLAYER.speed * 0.5 : sim.player.linvel().x
    if (rolls && input.dir) {
      const gain = input.dir * PLAYER.speed - (push - own.v)
      push += (gain * empty) / (empty + PLAYER.mass)
      own.v -= (gain * PLAYER.mass) / (empty + PLAYER.mass)
    }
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
  if (sim.over) {
    sim.overTime += DT
    if (sim.overTime > RESET_DELAY) sim.reset = true
  }
  if (p.x > END_X && !sim.finished) {
    sim.finished = true
    sim.events.push('home')
  }
}

export function startSim(checkpoint) {
  const sim = createSim(checkpoint)
  sim.things.forEach(settle)
  return sim
}
export const dispose = (sim) => sim.world.free()
