import { DT, G } from '../units.js'
import { LAND, PLAYER } from '../world.js'
import { airAfter, backOf, createActing, endAct, noteFeet, perform, setFeet } from './acts.js'
import { arms, beltOf, limb } from './arms.js'
import { drawBody, inFront } from './body.js'
import { breathe, chest, createBreath } from './breath.js'
import { asideFrom } from './clear.js'
import { createCloth, moveCloth, shiftCloth } from './cloth.js'
import { clamp, mix, near, smooth } from './ease.js'
import { BALL, choosePivots, createFeet, dutyOf, fly, HEEL, stand, takeOff, touchDown, turnFeet, walk } from './gait.js'
import { CORD, drawLantern, FLAME } from './lantern.js'
import { onSpine, place } from './outline.js'
import { choosePose, flyingFeet, HELD, reaching, standingFeet } from './pose.js'

const FEET = PLAYER.half + PLAYER.radius
// Where the light is when the lantern swings on a hook.
const flameUnder = ([x, y], swing) => [x + Math.sin(swing) * FLAME, y - Math.cos(swing) * FLAME]
const THIGH = 0.235, SHIN = 0.23
// From the neck to the middle of the head.
const HEAD = 0.138
// How far from a boot the hips may be, along the ground.
const LUNGE = 0.36
// A knee does not fold further than to this distance between the ankle and the hip.
const FOLD = 0.18
// What is further away than this cannot be pushed any more: the arms are too short.
const ARMS = 0.46
// A jump has its full speed at once, but legs need a few steps to throw a body up: at most so many. In each of them the
// hips go faster by THRUST (m/s), and the picture catches up with the physics in the air.
const LAUNCH = 5, THRUST = 1.8
// At rest hanging things feel their weight, and the air stands still.
const WEIGHT = { x: 0, y: -G }, CALM = { x: 0, y: 0 }
const FREE = { left: 1, right: 1 }

export function createChild(x, y) {
  const child = {
    // The game reads these: two steps go by in one unit of the phase, and `reach` is the gesture that goes on.
    phase: 0, moving: 0, swing: 0, lantern: { x, y }, reach: null,
    time: 0, at: { x, y }, v: { x: 0, y: 0 }, carrier: 0, grounded: true, over: null, from: null,
    // Turns round the vertical axis, 0 to the right and PI to the left: the chest, the hips with the feet, the head.
    face: 1, side: 0, yaw: 0, spin: 0, hips: 0, hipSpin: 0, glance: 0, slope: 0, speed: 0, rush: 0, brake: 0,
    drift: 0, heave: 0, sway: 0, swaySpeed: 0, balance: 0, counter: 0,
    aloft: 0, leaps: false, jumped: false, fall: 0, sure: 0, air: 0, dive: 0, down: 0, slip: 0,
    push: 0, strain: 0, stow: 0, haste: 1, room: 1, back: 1, grab: { gap: 0.24, y: 0.1 },
    crouch: 0, crouchSpeed: 0, struck: 0, bow: 0, hard: 0, sag: 0,
    rest: 0, ease: 0, notice: 0, gaze: 0, blink: 2, eye: 1,
    rates: { moving: 0, air: 0, slip: 0, push: 0, down: 0, ease: 0, notice: 0, balance: 0 },
    feet: createFeet(), walks: false, flies: false, lead: 0, leap: 0, launch: 0, risen: 0, rise: 0, high: 0, springs: [], ridden: 0,
    pelvis: 0, shift: 0,
    breath: createBreath(), cloth: createCloth(x, y), swingSpeed: 0, hook: null, before: null, now: null,
    // Whoever is carried by a machine or falls freely lives in a frame of their own: `anchor` is their fixed place in it,
    // `turn` is the angle of the frame in the world. `acting` is what they do there with their hands and feet.
    // `aside` is how far they are drawn from there to keep out of a rock, now and one step before.
    anchor: null, turn: 0, aside: [0, 0], acting: createActing(), shrug: 0, long: 1, loose: 0.5, raised: [0, 0], ...Object.fromEntries(Object.keys(HELD).map((name) => [name, 0])),
  }
  // The first frame is drawn before the first step, so the pose has to exist already.
  const still = {
    p: { x, y }, v: { x: 0, y: 0 }, carrier: 0, slipping: false, face: 1, grounded: true, slope: 0,
    push: null, landed: 0, over: null, look: null, dir: 0, room: 1, ends: { left: 1, right: 1 }, time: 0,
  }
  for (let i = 0; i < 40; i++) moveChild(child, still, DT)
  return child
}

// A gesture of the hand with the lantern towards a point, or of the free hand to a handle: `grip` tells where that is now.
export function reachFor(child, point, grip = null) {
  const again = child.reach && !child.reach.grip === !grip
  child.reach = { ...point, grip, from: again ? reaching(child).weight : 0, time: 0.55, left: 0.55 }
}

// What the body feels of the state that the game tells: in the step that begins a jump the game still finds the ground,
// and on a swing it loses the seat that goes on carrying the child.
function sense(child, { push, ...now }) {
  if (isOwn(now.frame)) return ride(child, now)
  const change = now.v.y - child.v.y
  child.leaps = now.v.y > 3 && (child.leaps || change > 2)
  const held = !now.grounded && !child.leaps && child.grounded && change > -0.1
  const support = held ? { grounded: true, carrier: now.v.x, slope: child.slope } : { grounded: now.grounded && !child.leaps }
  const landed = child.acting.time < 0.3 ? 0 : now.landed + lateBlow(child, now, change)
  return { air: airAfter(child), ...now, felt: now.felt ?? WEIGHT, ...support, landed, push: push && push.gap < ARMS ? push : null }
}
// In these acts the hands hold nothing.
const LOOSE = ['flight', 'gone']
// Whoever only walks while a machine needs their hands is still on their own feet.
const isOwn = (frame) => Boolean(frame && !frame.walks)
// `frame` is { angle, felt, air, grounded, hold }: the turn of the body, the pull and the wind that are felt in this turned
// frame, and how much of each held pose the body takes. Or it tells an act, see `carried.js`.
function ride(child, { frame, ...now }) {
  child.anchor ??= { ...child.at }
  const { felt, air, grounded } = frame.act ? { ...child.acting, grounded: true } : frame
  return {
    ...now, felt, air, grounded, frame, p: child.anchor, v: CALM, carrier: 0, slope: 0, landed: frame.act ? 0 : now.landed, push: null, look: null, dir: 0,
    room: frame.act || Math.cos(frame.angle) < 0.7 ? 1 : now.room, ends: FREE, slipping: false,
  }
}
// The game finds the ground some centimetres before the feet meet it: in a slow fall the blow comes some steps later.
function lateBlow(child, { landed, grounded }, change) {
  child.struck = Math.max(landed, child.struck - 0.1)
  const blow = Math.min(change, -child.v.y) - child.struck
  return grounded && blow > 0.3 ? blow : 0
}

export function moveChild(child, now, dt) {
  const own = isOwn(now.frame), back = child.anchor && !own, figure = now.frame?.act ? perform(child, now.frame, dt) : null
  const landing = figure ? 0 : endAct(child, dt)
  // Going into a frame of their own or out of it is no blow: the speed only gets another measure.
  if (back || (own && !child.anchor)) child.v = back ? { ...now.v } : CALM
  const s = Object.assign(sense(child, now), { turn: figure?.turn })
  // Whoever lets go of a machine expects the ground and meets it softly.
  if (landing) s.landed = landing < 3 ? landing : 3 + 0.5 * (landing - 3)
  if (child.reach?.grip) Object.assign(child.reach, child.reach.grip())
  const moved = { x: s.p.x - child.at.x, y: s.p.y - child.at.y }
  child.turn = now.frame?.angle ?? 0
  if (back) child.anchor = null
  if (back || Math.hypot(moved.x, moved.y) > 0.6) {
    shiftCloth(child.cloth, moved.x, moved.y)
    child.hook = child.before = null
    moved.x = moved.y = 0
  }
  child.time = s.time
  const turned = Math.cos(child.hips)
  feel(child, s, dt)
  if (figure) placeFeet(child, figure, turned, dt)
  else {
    moveFeet(child, s, moved, dt)
    if (s.grounded) turnFeet(child, turned, Math.cos(child.hips))
    noteFeet(child, dt)
  }
  const pose = backOf(child, figure ? figure.pose : choosePose(child, s, dutyOf(child.speed)), figure, dt)
  const f = build(child, pose, s, figure, dt)
  holdLantern(child, f, s, figure, dt)
  const ground = figure ? () => s.p.y + (figure.floor ?? -9) : (x) => s.p.y - FEET + (s.grounded ? child.slope * (x - s.p.x) : -9)
  moveCloth(child.cloth, f, { p: s.p, v: s.v, spin: child.spin, ground, time: child.time, felt: s.felt, air: s.air }, dt)
  const mouth = fromBody(now.p, child.turn, place([0.145 * f.head.c, -0.05], f.head.at, f.head.angle))
  child.lantern = fromBody(now.p, child.turn, [child.flame[0], child.flame[1] + 0.04])
  const effort = Math.max((child.speed / 2.6) * child.moving, child.push * child.strain)
  breathe(child.breath, { mouth, face: f.head.c, v: now.v, effort, time: child.time }, dt)
  child.before = child.before && child.now
  const hook = [child.hook.x - s.p.x, child.hook.y - s.p.y]
  child.now = { ...f, ...clothOf(child.cloth, s.p), hook, swing: child.swing, time: child.time, eye: child.eye }
  child.before ??= child.now
  const loose = own && (!now.frame.act || LOOSE.includes(now.frame.act)), [, aside] = child.aside
  child.aside = [aside, loose ? asideFrom({ ...child.now, flame: flameUnder(hook, child.swing) }, now.p, child.turn) : near(aside, 0, 14, dt)]
  child.from = child.at
  child.at = { x: s.p.x, y: s.p.y }
}
// A point seen from the middle of a body, put into the world, in which the body stands at `p` turned by an angle.
const fromBody = (p, angle, [x, y]) => {
  const c = Math.cos(angle), s = Math.sin(angle)
  return { x: p.x + x * c - y * s, y: p.y + x * s + y * c }
}
// The flame of the lantern of a hero who is drawn at `p`.
export const flameAt = ({ flame: [x, y] }, p) => fromBody(p, p.angle, [x, y])
const clothOf = ({ right, left, tail, pom }, p) => {
  const from = ({ x, y }) => [x - p.x, y - p.y]
  return { right: right.map(from), left: left.map(from), tail: tail.map(from), pom: from(pom) }
}

// Two ways to follow a goal: `go` sets off at once, `slide` has a speed of its own, so that a pose begins without a jerk.
const followers = (child, dt) => ({
  go: (key, goal, rate) => { child[key] = near(child[key], goal, rate, dt) },
  slide: (key, goal, rate) => {
    child.rates[key] += ((goal - child[key]) * rate - 2 * child.rates[key]) * rate * dt
    child[key] = clamp(child[key] + child.rates[key] * dt)
  },
})

// What happens to the body: speeds, pushes and falls, all of them smoothed so that no movement jumps.
function feel(child, s, dt) {
  const follow = followers(child, dt), legs = s.slipping ? 2.4 : s.grounded ? Math.abs(s.v.x - s.carrier) : child.speed
  feelGround(child, s, follow, dt)
  weighPoses(child, s, legs, follow, dt)
  bendKnees(child, s, follow, dt)
  for (const name in HELD) follow.go(name, s.frame?.hold?.[name] ?? 0, 16)
  const calm = s.grounded && !s.frame?.act && !s.dir && !s.push && !s.over && !child.reach && legs < 0.14
  const still = calm && child.crouch > -0.02 && Math.abs(child.drift) < 0.8
  follow.slide('ease', still ? 1 : 0, still ? 8 : 16)
  child.rest = still || child.ease > 0.02 ? child.rest + dt : 0
  lookAround(child, s, follow, dt)
  if (child.reach && (child.reach.left -= dt) <= 0) child.reach = null
  turnBody(child, s, follow, dt)
  Object.assign(child, { v: { ...s.v }, carrier: s.carrier, face: s.face, over: s.over })
}
// The head turns first, then the chest, and the hips with the feet follow.
function turnBody(child, s, { go }, dt) {
  const { reach } = child, side = s.turn ?? (s.face > 0 ? 0 : Math.PI)
  if (s.face !== child.face) choosePivots(child)
  // To what lies behind the chest opens towards the viewer, while the feet stay.
  const behind = reach && (reach.x - s.p.x) * s.face < -0.1 && reach.left > 0.42 * reach.time
  const goal = behind ? side + 1.9 * s.face : side
  go('side', goal, 30)
  go('glance', goal, 20)
  // Whoever is carried turns more slowly than on their own feet.
  const [stiff, calm] = s.frame?.act ? [260, 30] : [480, 40]
  child.spin += ((child.side - child.yaw) * stiff - child.spin * calm) * dt
  child.yaw = clamp(child.yaw + child.spin * dt, 0, Math.PI)
  child.hipSpin += ((side - child.hips) * 330 - child.hipSpin * 35) * dt
  child.hips = clamp(child.hips + child.hipSpin * dt, 0, Math.PI)
}
function feelGround(child, s, { go }, dt) {
  const rides = s.grounded && child.grounded, pull = rides ? clamp(s.carrier - child.carrier, -1.5, 1.5) : 0
  const turned = s.frame?.hold, carried = clamp(turned ? -s.felt.x : pull / dt, -12, 12)
  go('drift', carried, 6)
  go('rush', clamp((s.v.x - child.v.x - pull) / dt, -14, 14), 13)
  go('heave', rides ? clamp(turned ? -s.felt.y - G : (s.v.y - child.v.y) / dt, -8, 8) : 0, 20)
  // A pull from below takes the feet first: the upper body lags, then the child leans into the pull, a little more
  // than the balance asks for, so that it can be seen.
  const lean = 0.52 * Math.tanh((1.6 * Math.atan(child.drift / (G + child.heave))) / 0.52)
  const grows = (carried - child.drift) * carried > 0, lag = grows ? 0.15 * clamp(carried - child.drift, -2, 2) : 0
  const goal = lean - lag + 0.4 * Math.atan(child.rush / G) * (1 - child.push)
  child.swaySpeed += ((goal - child.sway) * 90 - child.swaySpeed * 13) * dt - pull * 2.6
  child.sway = clamp(child.sway + child.swaySpeed * dt, -0.6, 0.6)
}
// How far a hand may go: it gives way at once to what comes within its reach and goes out again slowly.
const giveWay = (now, room, dt) => (room < now ? Math.max(room, Math.min(now, 0.5) - 0.08) : near(now, room, 10, dt))
function weighPoses(child, s, legs, { go, slide }, dt) {
  go('speed', Math.min(2.8, legs), 14)
  child.brake = clamp((-child.rush * Math.sign(s.v.x - s.carrier)) / 9)
  slide('moving', s.grounded && legs > 0.14 ? 1 : 0, 17)
  if (s.grounded) child.aloft = 0
  else {
    if (child.aloft === 0) child.jumped = s.v.y > 3
    child.aloft += child.jumped ? 1 : dt
    child.fall = s.v.y
  }
  // A ground that is lost for a moment only, as on a step, is not a flight.
  child.sure = smooth((child.aloft - 0.015) / 0.1)
  slide('air', s.grounded ? 0 : 1, s.grounded ? 17 : 27 * child.sure)
  go('dive', s.over && !s.grounded ? 1 : 0, 9)
  slide('slip', s.slipping ? 1 : 0, 16)
  slide('push', s.push ? 1 : 0, 18)
  slide('down', s.over && s.grounded ? 1 : 0, 9)
  go('slope', s.grounded ? s.slope : 0, 12)
  child.room = giveWay(child.room, Math.min(s.room, s.push?.gap ?? 1), dt)
  child.back = giveWay(child.back, wallBehind(s.p, s.face), dt)
  // The hands wait a moment for a thing that rolls or topples away.
  const busy = ((s.push || child.push > 0.5) && !child.reach) || s.frame?.busy
  // After a machine the lantern is taken off the belt without haste.
  if (busy) child.haste = s.frame?.act ? 0.5 : 1
  child.stow = clamp(child.stow + (busy ? dt : -dt * child.haste) / (child.stow < 0.5 ? (s.frame ? 0.3 : 0.25) : 0.36))
  if (!s.push) return
  go('strain', 1 - clamp(Math.abs(s.v.x) / 2.2), 6)
  const { gap, y } = child.grab
  child.grab = child.push < 0.15 ? s.push : { gap: giveWay(gap, s.push.gap, dt), y: near(y, s.push.y, 20, dt) }
}
function bendKnees(child, s, { go, slide }, dt) {
  // The knees take the impact at once and rise again more slowly, unless the child runs on.
  child.crouchSpeed -= Math.min(7, 0.45 * s.landed + 0.05 * s.landed ** 2)
  const starts = child.jumped && child.aloft === 1, launches = starts || child.launch > 0
  if (launches) {
    // The body dips first, unless the knees are bent already.
    child.rise = starts ? (child.crouch < -0.05 ? 0 : -THRUST) : child.rise + THRUST
    child.crouchSpeed = child.rise - s.v.y
  } else {
    const rises = child.crouchSpeed > 0, stiff = !s.grounded ? 170 : rises ? mix(60 - child.hard * 38, 150, child.moving) : 150
    const damp = !s.grounded ? 26 : rises ? 14 : 17
    child.crouchSpeed += (-child.heave * 2.2 - child.crouch * stiff - child.crouchSpeed * damp) * dt
  }
  child.crouch = Math.max(-0.3, child.crouch + child.crouchSpeed * dt)
  // The knees give way first, the hips and the back follow. In a jump the body hangs behind the physics with straight knees.
  const bent = s.grounded || !child.jumped || starts ? -child.crouch : launches ? -child.crouch - child.risen : 0
  go('bow', bent, 15)
  const hard = s.grounded ? smooth((-child.crouch - 0.12) / 0.07) * (1 - child.moving) : 0
  go('hard', hard, hard > child.hard ? 30 : 6)
  slide('balance', clamp(Math.abs(child.sway) * 2.6 + Math.abs(child.swaySpeed) * 0.12) * (1 - child.push) * (1 - child.air), 20)
  go('counter', Math.tanh(child.sway * Math.cos(child.yaw) * 7), 14)
}
function lookAround(child, s, { go, slide }, dt) {
  const sight = s.look && { x: (s.look.x - s.p.x) * s.face, y: s.look.y - s.p.y - 0.4 }, sees = sight && sight.x > 0.1
  slide('notice', sees ? 1 : 0, 8)
  if (sees) go('gaze', clamp(-Math.atan2(sight.y, Math.max(sight.x, 0.3)), -0.6, 0.6), 6)
  child.blink = child.blink > 0 ? child.blink - dt : 1.6 + 3.2 * Math.random()
  child.eye = child.blink < 0.14 ? Math.abs(child.blink / 0.07 - 1) : 1
}

// How far behind the body the side of a ledge or of a pit is.
function wallBehind({ x, y }, face) {
  const gaps = LAND.filter(({ top }) => top > y + 0.1).map(({ x0, x1 }) => (face > 0 ? x - x1 : x0 - x))
  return Math.min(1, ...gaps.filter((gap) => gap > 0))
}
// Places for two whole soles on the ground there is, the front one before the back one.
function placesOnGround([front, back], { left, right }, face, room) {
  const [ahead, behind] = face > 0 ? [right, left] : [left, right]
  const last = Math.min(front, room, ahead - 0.15), first = Math.max(Math.min(back, last - 0.12), 0.08 - behind)
  return [Math.max(last, first + 0.12), first]
}
// A foot pushes only until its leg is straight.
function letGo(child, forward, dt) {
  const hips = child.high + child.rise * dt
  child.springs = child.springs.map((pushes, i) => {
    const { x, pitch } = child.feet[i], ankle = BALL * Math.sin(-pitch) + 0.06 * Math.cos(pitch)
    return pushes && Math.hypot(x - forward - child.pelvis, hips - ankle) < THIGH + SHIN
  })
  if (!child.springs.includes(true)) child.launch = 0
}
function moveFeet(child, s, moved, dt) {
  if (s.grounded) child.ridden = s.carrier
  const slips = 2.4 * s.face * dt, ground = s.slipping ? slips : moved.x - child.ridden * dt
  // At an edge the hips stay over the feet.
  let shift = 0
  if (!s.grounded) {
    if (!child.flies) {
      Object.assign(child, { leap: clamp(child.speed / 2.4), launch: child.jumped ? LAUNCH : 0, risen: 0 })
      takeOff(child, s.face)
    }
    child.risen += moved.y
    if (child.launch > 0) letGo(child, ground, dt)
    const places = flyingFeet(child).map(([x, ...rest]) => [Math.min(x, child.room - 0.15), ...rest])
    fly(child, s.face, places, { x: ground, y: moved.y }, dt)
    child.launch = Math.max(0, child.launch - 1)
  } else {
    // The boots come down before the thing ahead.
    // A walk that ends does not set a foot down beyond the edge.
    const edge = s.dir ? Infinity : s.face > 0 ? s.ends.right : s.ends.left
    const legs = Math.abs(ground) / dt, room = Math.min(s.room, s.push?.gap ?? s.room, edge) - 0.15
    if (child.flies && legs > 0.5) touchDown(child, Math.sign(ground))
    Object.assign(child, { flies: false, launch: 0 })
    if (legs > (child.walks && s.dir ? 0.1 : 0.2) && !s.over) walk(child, s.face, ground, room, dt)
    else {
      const { spots, heels } = standingFeet(child), places = placesOnGround(spots, s.ends, s.face, room)
      stand(child, s.face, ground, { spots: places, heels, hips: child.pelvis }, dt)
      shift = 0.35 * s.face * (places[0] + places[1] - spots[0] - spots[1])
    }
  }
  child.shift = near(child.shift, shift, 9, dt)
  child.grounded = s.grounded
}
function placeFeet(child, figure, turned, dt) {
  turnFeet(child, turned, Math.cos(child.hips))
  setFeet(child, figure, FEET, dt)
  Object.assign(child, { shift: near(child.shift, 0, 9, dt), grounded: true, walks: false, flies: false, launch: 0 })
}

// A boot turns over its heel when the toe is up and over the ball of the foot when the heel is up.
function boot(child, foot, c) {
  const pivot = (foot.pitch > 0 ? HEEL : BALL) * c, angle = -foot.pitch * c - Math.atan(child.slope)
  const x = foot.x + pivot, y = -FEET + child.slope * x + foot.y, [dx, dy] = place([-pivot, 0], [0, 0], angle)
  const at = [x + dx, y + dy]
  return { at, angle, bend: foot.bend, pitch: foot.pitch, ankle: place([0, 0.06], at, angle) }
}
const lower = ({ at, ankle, ...rest }, drop) => ({ ...rest, at: [at[0], at[1] - drop], ankle: [ankle[0], ankle[1] - drop] })

function build(child, pose, s, figure, dt) {
  const c = Math.cos(child.yaw), sn = Math.sin(child.yaw), step = { c: Math.cos(child.hips), s: Math.sin(child.hips) }
  const boots = child.feet.map((foot) => boot(child, foot, step.c)), ankles = boots.map(({ ankle }) => ankle[0])
  const breath = chest(child.breath), x = pose.x * c + child.sway * 0.2 + child.shift
  const pelvis = [figure ? x : clamp(x, Math.max(...ankles) - LUNGE, Math.min(...ankles) + LUNGE), pose.y]
  const lean = pose.lean * c + child.sway, bend = (pose.bend - breath * 0.018) * c
  const wide = 0.045 * step.s + pose.twist * 0.5 * step.c, hips = [-wide, wide]
  // The hips hang no higher than the legs can reach, and rise again softly when a foot is free. In a push-off only the legs
  // that push hold them; the other one is taken along.
  const reach = THIGH + SHIN - 0.003, holds = (i) => (figure ? figure.feet[i === child.lead ? 0 : 1].stands : child.launch === 0 || child.springs[i])
  const most = Math.min(...boots.map(({ ankle }, i) => {
    const dx = ankle[0] - pelvis[0] - hips[i]
    return holds(i) ? ankle[1] + Math.sqrt(Math.max(0.01, reach * reach - dx * dx)) : Infinity
  }))
  child.sag = Math.max(0, pelvis[1] - most, near(child.sag, 0, 13, dt))
  pelvis[1] -= child.sag
  child.pelvis = pelvis[0]
  child.high = pelvis[1] + FEET + (child.flies ? child.risen : 0)
  child.feet.forEach((foot, i) => {
    const [dx, dy] = [boots[i].ankle[0] - pelvis[0] - hips[i], boots[i].ankle[1] - pelvis[1]], over = 1 - reach / Math.hypot(dx, dy)
    if (holds(i) || over <= 0) return
    foot.x -= dx * over
    foot.y -= dy * over
    boots[i] = boot(child, foot, step.c)
  })
  const f = { turn: { c, s: sn }, step, pelvis, lean, bend, carried: figure ? 1 : 0 }
  f.boots = boots.map((boot, i) => lower(boot, clamp(boot.ankle[1] - pelvis[1] + FOLD, 0, child.feet[i].y)))
  f.legs = f.boots.map(({ ankle }, i) => limb([pelvis[0] + hips[i], pelvis[1]], ankle, THIGH, SHIN, step.c))
  child.shrug = near(child.shrug, figure?.shrug ?? 0, 14, dt)
  child.long = near(child.long, figure?.long ?? 1, 14, dt)
  const shoulder = onSpine(f, 0.287 + breath * 0.004 + child.shrug).at, neck = onSpine(f, 0.335 + breath * 0.003), nape = neck.angle * 0.5
  const side = child.glance + pose.aside * Math.cos(child.glance), ahead = (neck.at[0] + Math.sin(nape) * HEAD) * c + 0.02
  f.head = {
    at: [Math.min(ahead, child.room - 0.168) * c, neck.at[1] + Math.cos(nape) * HEAD],
    angle: pose.nod * c + neck.angle * 0.2, c: Math.cos(side), s: Math.sin(side),
  }
  f.arms = arms(child, { ...pose, lx: Math.max(pose.lx, 0.06 - child.back - shoulder[0] * c) }, f, shoulder, s, figure, dt)
  // Arms that have been up stay behind the head until their hands are under the chin.
  f.raised = child.raised = f.arms.map(([, , [, y]], i) => (y > f.head.at[1] - 0.1 && (figure?.overhead || child.raised[i]) ? 1 : 0))
  return f
}

function holdLantern(child, f, { p, felt }, figure, dt) {
  const [, , wrist, [dx, dy]] = f.arms[0], d = Math.hypot(dx, dy) || 1
  const at = child.stow < 0.5 ? [wrist[0] + (dx / d) * 0.036, wrist[1] + (dy / d) * 0.036 - 0.012] : beltOf(f)
  const before = child.hook, hook = { x: p.x + at[0], y: p.y + at[1] }
  const speed = before ? (hook.x - before.x) / dt : 0, pull = clamp((speed - (before?.speed ?? 0)) / dt, -12, 12)
  child.hook = { ...hook, speed }
  // The wrist gives way and stops a wide swing softly. Without weight the lantern floats wherever something draws it.
  child.loose = near(child.loose, figure?.loose ?? 0.5, 8, dt)
  const wide = Math.sign(child.swing) * Math.max(0, Math.abs(child.swing) - child.loose), { x, y } = figure?.adrift ?? felt
  child.swingSpeed += ((y * Math.sin(child.swing) + (x - pull) * Math.cos(child.swing)) / CORD - 6 * child.swingSpeed - 190 * wide) * dt
  child.swing += child.swingSpeed * dt
  // It knocks against what is ahead and does not go into it.
  const dir = Math.sign(f.turn.c), free = Math.asin(clamp((child.room - at[0] * dir - 0.062) / 0.235, -0.4, 1))
  if (child.swing * dir > free) {
    const towards = child.swingSpeed * dir
    child.swing = free * dir
    child.swingSpeed = Math.min(towards, -0.3 * towards) * dir
  }
  child.flame = flameUnder(at, child.swing)
}

// The picture falls between two steps, so the figure is blended between their poses in the same way as its place:
// a standing foot then keeps its place in the world exactly.
function mixFrame(a, b, t) {
  if (typeof b === 'number') return a + (b - a) * t
  if (Array.isArray(b)) return b.map((v, i) => mixFrame(a[i], v, t))
  return Object.fromEntries(Object.keys(b).map((key) => [key, mixFrame(a[key], b[key], t)]))
}
function frameAt(child, p) {
  const { from, at } = child, dx = at.x - from.x, dy = at.y - from.y, d = dx * dx + dy * dy
  const t = p.part ?? (d < 1e-10 || d > 0.36 ? 1 : clamp(((p.x - from.x) * dx + (p.y - from.y) * dy) / d))
  return t === 1 ? child.now : mixFrame(child.before, child.now, t)
}
// `p` is the place of the body in this picture: { x, y, angle }, and for whoever is in a frame of their own `part` as well:
// how much of the last step has gone by.
export function drawChild(pen, child, p) {
  pen.g.save()
  pen.frame(p.x, p.y, p.angle, () => drawBody(pen, frameAt(child, p)))
  pen.g.restore()
}
// The lantern in a hand behind the body; on the viewer's side it belongs to the arm and is drawn with it.
export function drawLanternBody(pen, child, p) {
  const { turn, hook, swing, time } = frameAt(child, p)
  if (!inFront(turn, 0)) pen.frame(p.x, p.y, p.angle, () => drawLantern(pen, hook, swing, time))
}
