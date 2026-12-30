import RAPIER from '@dimforge/rapier2d-compat'
import { frameByStar, frameOnDrum } from './carried.js'
import { CART, cartSeat, stepCart } from './cart.js'
import { hangGate, moveGate, placeGates, wayDown } from './gates.js'
import { lose } from './rules.js'
import { SLOPE, liftSeat, stepLift } from './slope.js'
import { seat, stepSwing } from './swing.js'
import { THROW, bridgePose, inBucket, lowerBridge, stepThrow } from './throw.js'
import { touches } from './touch.js'
import { STAR, burn, climb, meetsStar, seatByStar, stepStar, takePole } from './star.js'
import { DRUM, seatOnDrum, stepDrum } from './drum.js'
import { DT, G } from './units.js'
import { createTumble, stepTumble } from './tumble.js'
import { WAGONS, stepWagons, wagonSeats } from './wagons.js'
import { WHEEL, boarderOf, riderOf, stepWheel } from './wheel.js'
import {
  BRIDGE, BRIDGE_LIMIT, BUTTON, GATE, GATE0, GATE1, LEVER, OPEN_TIME, PLATE_LIMIT, PLAYER, POSTS, TERRACE, UPPER, waterAt,
} from './world.js'

// Everything that moves by itself: belts, the gondola, the wagons, the bucket with its bridge, the lift, the rope bridge, the wheel,
// the star and the drum.
export const ridesCart = (sim) => sim.grounded && sim.groundBody?.handle === sim.cartBody.handle
export const ridesLift = (sim) => sim.grounded && sim.groundBody?.handle === sim.liftBody.handle
export const ridesDrum = (sim) => sim.grounded && sim.groundBody?.handle === sim.drumBody.handle
const FEET = PLAYER.half + PLAYER.radius
// The middle of the hide, which carries whoever stands on it.
export const HIDE = 0.12
export const drumSeat = ({ y }) => ({ x: DRUM.x, y: DRUM.low + y - HIDE / 2 })
export const ridesWagon = (sim) => sim.grounded && sim.groundBody?.handle === sim.ownBody.handle

function loadOn(sim, collider) {
  return sim.things.reduce((sum, t) => sum + (touches(sim, collider, t.collider) ? t.weight : 0), 0) +
    (touches(sim, collider, sim.playerCollider) ? PLAYER.mass : 0)
}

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

function runBelts(sim) {
  for (const belt of sim.belts) {
    const goal = belt.gifts.reduce((sum, g) => sum + (g.kind === 'speed' ? g.amount : 0), 0)
    belt.speed += Math.max(-4 * DT, Math.min(4 * DT, goal - belt.speed))
    belt.offset += belt.speed * DT
  }
  const x = sim.player.translation().x
  const onButton = sim.grounded && Math.abs(x - BUTTON.x) < BUTTON.w / 2
  if (onButton && !sim.onButton) sim.events.push('plate')
  if (onButton) sim.trail = null
  if (sim.onButton && !onButton && x > BUTTON.x) sim.trail = { of: 'hero', time: 0, marks: [x] }
  sim.onButton = onButton
  const before = sim.timer
  sim.timer = onButton ? OPEN_TIME : Math.max(0, sim.timer - DT)
  if (!onButton && Math.ceil(before) > Math.ceil(sim.timer)) sim.events.push('tick')
  moveGate(sim, 'gate0', GATE0, sim.timer > 0, 2)
}
// A thing that slides in a groove stops at its ends. Returns where it is.
function slide(sim, id, from, to) {
  const { body } = sim.things.find((t) => t.id === id), { x, y } = body.translation(), held = Math.max(from, Math.min(to, x))
  if (held !== x) {
    body.setTranslation({ x: held, y }, true)
    body.setLinvel({ x: 0, y: body.linvel().y }, true)
  }
  return held
}
// What lies on the ground before the gate does not get through between the posts.
function holdAtPosts(sim) {
  for (const { id, body, size } of sim.things) {
    const { x, y } = body.translation()
    if (x > BRIDGE.x1 && x < POSTS.x && y - size / 2 < UPPER + POSTS.h) slide(sim, id, -Infinity, POSTS.x - (POSTS.w + size) / 2)
  }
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
function runCart(sim) {
  const shoe = slide(sim, 'shoe', CART.x + CART.groove.from, CART.x + CART.groove.to) - CART.x
  const event = stepCart(sim.cart, shoe, ridesCart(sim), DT)
  sim.cartBody.setNextKinematicTranslation(cartSeat(sim.cart))
  if (event) sim.events.push('stop')
  if (event === 'crash' && ridesCart(sim)) lose(sim, 'died')
}
// A weight whose middle is not above the one it lies on would tip over: it slides down beside it.
function tipOver({ things }) {
  const weights = things.filter((t) => t.ballast)
  for (const { body, size } of weights) {
    const p = body.translation(), aside = ({ body: under }) => p.x - under.translation().x
    const under = weights.find((t) => Math.abs(p.y - t.body.translation().y - size) < 0.03 && Math.abs(aside(t)) < size)
    if (under && Math.abs(aside(under)) > size / 2 - 0.05)
      body.setLinvel({ x: under.body.linvel().x + Math.sign(aside(under)) * 0.8, y: body.linvel().y }, true)
  }
}
function runWagons(sim) {
  tipOver(sim)
  const { wagons } = sim, seats = wagonSeats(wagons)
  const loaded = ({ x }) => sim.things.reduce((sum, t) => {
    const p = t.body.translation()
    return sum + (t.ballast && Math.abs(p.x - x) < WAGONS.half + 0.05 && p.y > WAGONS.top && p.y < TERRACE.top ? t.mass : 0)
  }, 0)
  const rider = ridesWagon(sim) ? PLAYER.mass : 0
  wagons.empty = WAGONS.mass.own + loaded(seats.own)
  const events = stepWagons(wagons, { own: wagons.empty + rider, other: WAGONS.mass.other + loaded(seats.other) }, DT)
  // The hero holds on when the wagon springs back from the gate.
  if (events.includes('stop') && rider) sim.player.setLinvel({ x: wagons.own.v, y: sim.player.linvel().y }, true)
  sim.events.push(...events)
  const next = wagonSeats(wagons)
  sim.ownBody.setNextKinematicTranslation(next.own)
  sim.otherBody.setNextKinematicTranslation(next.other)
  moveGate(sim, 'gate1', GATE1, wagons.timer > 0, 3)
}
// What the box stands on: a belt, null for any other support, or undefined in the air.
function supportOf(sim, { body, collider, size }) {
  const p = body.translation()
  for (const side of [1, -1]) {
    const ray = new RAPIER.Ray({ x: p.x + side * (size / 2 - 0.02), y: p.y }, { x: 0, y: -1 })
    const hit = sim.world.castRay(ray, size / 2 + 0.03, true, undefined, undefined, collider)
    if (hit) return sim.belts.find((b) => b.collider.handle === hit.collider.handle) ?? null
  }
}
// A box that comes down on the hat does not stay there.
function slipOffHead({ player }, { body, size }) {
  const box = body.translation(), p = player.translation(), v = body.linvel(), aside = box.x - p.x
  const gap = box.y - size / 2 - (p.y + PLAYER.half + PLAYER.radius)
  if (Math.abs(aside) < size / 2 + 0.1 && Math.abs(gap) < 0.05 && Math.abs(v.y) < 1)
    body.setLinvel({ x: aside < 0 ? -1.2 : 1.2, y: v.y }, true)
}
function runThrower(sim) {
  const cargo = sim.things.find((t) => t.id === 'cargo'), { body, mass } = cargo
  const support = supportOf(sim, cargo)
  slipOffHead(sim, cargo)
  // The solver knows no belts, so the friction of this box is counted here, against the surface under it.
  if (support !== undefined) {
    const limit = THROW.drag * mass * G * DT
    const slip = ((support?.speed ?? 0) - body.linvel().x) * mass
    body.applyImpulse({ x: Math.max(-limit, Math.min(limit, slip)), y: 0 }, true)
  }
  const p = sim.player.translation(), rider = sim.grounded && inBucket(p)
  const event = stepThrow(sim.thrower, body.translation(), body.linvel(), support === undefined, rider, DT)
  if (event) sim.events.push(event)
  lowerBridge(sim.thrower, Math.abs(p.x - THROW.edge) < 0.4 && p.y > THROW.top, DT)
  const pose = bridgePose(sim.thrower)
  sim.bridgeBody.setNextKinematicTranslation(pose)
  sim.bridgeBody.setNextKinematicRotation(pose.angle)
  if (body.translation().y > THROW.lost) return
  // A missed box comes back through the pipe.
  body.setTranslation({ x: THROW.home, y: THROW.pipe }, true)
  body.setLinvel({ x: 0, y: 0 }, true)
}
// Whoever is in the cabin loads it, in a jump as well: what the floor does not bear then, it bears at the landing.
export function inCabin({ player, lift }) {
  const { x, y } = player.translation(), up = y - SLOPE.floor - lift.s
  return Math.abs(x - SLOPE.liftX) < SLOPE.half && up > 0.3 && up < 2.2
}
function runLift(sim) {
  const { lift } = sim, rider = inCabin(sim)
  // The slope slides out only so far, and in only so far.
  lift.foot = SLOPE.topX - slide(sim, 'foot', SLOPE.topX - SLOPE.far, SLOPE.topX - SLOPE.near)
  const cabin = { x: SLOPE.liftX, y: SLOPE.floor + lift.s - SLOPE.h, w: SLOPE.half * 2 }
  const event = stepLift(lift, {
    rider: rider ? PLAYER.mass : 0,
    // It comes down only for someone who is below.
    needed: ridesLift(sim) || sim.player.translation().y > SLOPE.floor + 2,
    free: wayDown(sim, cabin, SLOPE.room + SLOPE.back * DT) - SLOPE.room,
  }, DT)
  sim.liftBody.setNextKinematicTranslation(liftSeat(lift))
  if (event) sim.events.push('stop')
  if (event === 'crash') lose(sim, rider ? 'died' : 'lost')
}
// Lets go of the hero, who flies on from where the machine has brought them.
function throwOff(sim, { p, v, frame }) {
  // The step of the world, in which gravity already works, brings them there. The world makes it in several parts and takes the
  // speed at the end of each of them, so without the half of a part the flight would stay too low.
  const part = DT / sim.world.numSolverIterations
  sim.player.setTranslation({ x: p.x - v.x * DT, y: p.y - (v.y + (G * DT) / 2) * DT }, true)
  sim.player.setLinvel({ x: v.x, y: v.y + G * (DT + part / 2) }, true)
  Object.assign(sim, { carried: null, thrown: true, tumble: createTumble(frame.angle, sim.wheel.speed, p.y < WHEEL.y - 0.9 * WHEEL.r) })
  sim.path = { from: p, v, top: p.y, time: 0, dots: [[p.x, p.y]], done: false }
}
// Marks the place of the thrown hero every tenth of a second.
function tracePath({ path, player, grounded }) {
  if (!path || path.done) return
  const { x, y } = player.translation()
  if (path.time >= path.dots.length * 0.1 - 1e-6) path.dots.push([x, y])
  path.top = Math.max(path.top, y)
  path.time += DT
  path.done = grounded && path.time > 0.1
}
function runWheel(sim) {
  const { wheel } = sim, why = stepWheel(wheel, PLAYER.mass, DT)
  if (wheel.state === 'board') sim.carried = boarderOf(wheel)
  if (wheel.state === 'ride') Object.assign(sim, { carried: riderOf(wheel), face: 1, path: null })
  if (why) sim.events.push(why)
  if (why && wheel.state === 'away') throwOff(sim, riderOf(wheel))
}
// The end of a flight round the star from which nobody comes back.
const FATAL = ['burns', 'hits', 'deep']
function runStar(sim) {
  const { star, input, player } = sim, { x, y } = player.translation(), at = { x: x - STAR.x, y: y - STAR.y }
  if (star.state === 'free') {
    if (sim.grounded || Math.abs(at.x) > STAR.wall) return
    // In a jump the hands find the pole by themselves; whoever has only stepped off the edge reaches for it as soon as they fall.
    const out = Math.abs(at.x) - STAR.far, finds = Math.abs(out) < 0.25 || (out > 0 && at.y < STAR.step - 0.05)
    if (meetsStar(at.x, at.y)) {
      burn(star, at.x, at.y)
      sim.events.push('burns')
      lose(sim, 'died')
    } else if (finds && at.y > -0.4 && at.y < STAR.step * STAR.marks + 0.1) {
      takePole(star, Math.sign(at.x), at.x, at.y)
      sim.events.push('pole')
    } else return
  }
  if (input.jump && climb(star)) sim.events.push('climb')
  const event = stepStar(star, input.dir, DT)
  if (event) sim.events.push(event)
  if (FATAL.includes(event)) lose(sim, 'died')
  carryBy(sim, seatByStar(star), frameByStar(star))
  if (event === 'off') letDown(sim)
}
const carryBy = (sim, seat, frame) => {
  sim.carried = { ...seat, frame }
  if (seat.face) sim.face = seat.face
}
// Puts the carried hero on their own feet.
function letDown(sim) {
  sim.player.setTranslation(sim.carried.p, true)
  sim.player.setLinvel({ x: 0, y: 0 }, true)
  sim.carried = null
}
const ALOFT = ['step', 'stamp', 'fall', 'blow', 'fly', 'hang']
function runDrum(sim) {
  const { drum, input } = sim, event = stepDrum(drum, input.dir, DT)
  if (event) sim.events.push(event)
  sim.drumBody.setNextKinematicTranslation(drumSeat(drum))
  if (ALOFT.includes(drum.state)) carryBy(sim, seatOnDrum(drum, FEET), frameOnDrum(drum))
  else if (event === 'landed' || event === 'over') {
    sim.carried = seatOnDrum(drum, FEET)
    letDown(sim)
  }
}
// How the hero is turned, for the picture: with the machine that carries them round, or by themselves in the flight after it.
function turnHero(sim) {
  sim.ownFrame = sim.carried?.frame ?? null
  if (sim.carried || !sim.tumble) return
  sim.ownFrame = stepTumble(sim.tumble, sim.player.linvel(), sim.grounded, DT)
  if (sim.tumble.done) sim.tumble = sim.ownFrame = null
}
// The step of the world takes a carried hero on by their speed, and brings them exactly to their place.
function carryHero({ player, carried }) {
  player.setGravityScale(carried ? 0 : 1, true)
  if (!carried) return
  const { p, v } = carried
  player.setTranslation({ x: p.x - v.x * DT, y: p.y - v.y * DT }, true)
  player.setLinvel(v, true)
}
// A mark is left behind every second, so that the spacing shows how the speed changes.
function leaveMarks(sim) {
  const { trail } = sim
  if (!trail) return
  const moving = trail.of === 'cart' ? sim.cart.state === 'run' : sim.timer > 0 && sim.player.translation().x < GATE0.x
  if (!moving) return
  trail.time += DT
  if (trail.time >= trail.marks.length - 1e-6) trail.marks.push(trail.of === 'cart' ? sim.cart.s : sim.player.translation().x)
}

export function runMachines(sim) {
  runBelts(sim)
  runCart(sim)
  runWagons(sim)
  runThrower(sim)
  runLift(sim)
  holdAtPosts(sim)
  holdAtStakes(sim)
  leaveMarks(sim)
  sim.bridgeLoad = sim.bridge ? loadOn(sim, sim.bridge) : 0
  if (sim.bridgeLoad > BRIDGE_LIMIT) breakBridge(sim)
  floatPlanks(sim)
  sim.plateLoad = loadOn(sim, sim.plate)
  const pressed = sim.plateLoad >= PLATE_LIMIT
  if (pressed !== sim.pressed) sim.events.push('plate')
  sim.pressed = pressed
  moveGate(sim, 'gate', GATE, pressed, 0.7)
  hangGate(sim)
  placeGates(sim)
  runWheel(sim)
  runStar(sim)
  runDrum(sim)
  tracePath(sim)
  turnHero(sim)
  carryHero(sim)
  stepSwing(sim.swing, DT)
  sim.seatBody.setNextKinematicTranslation(seat(sim.swing))
}
