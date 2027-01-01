import { CART, railAt } from './cart.js'
import { DROP } from './drop.js'
import { createHum } from './hum.js'
import { LOOKS } from './look/places/index.js'
import { DRUM } from './drum.js'
import { STAR } from './star.js'
import { DT, G } from './units.js'
import { BRIDGE, BRIDGE_LIMIT, DRUM_FLOOR, GROUND, PLAYER, UPPER, area, waterAt } from './world.js'

const RIGHT_ANGLE = Math.PI / 2
// Where the claws of the crate's brake come down, in sizes of the crate from its middle.
const CLAWS = [-0.31, -0.13, 0.13, 0.31]
const clip = (v, most = 1) => Math.min(most, v)
const onEarth = ({ x, y }) => GROUND.some(({ x0, x1, top }) => x > x0 && x < x1 && Math.abs(y - top) < 0.06)
// The speed of the water that a thing throws up: a light one is stopped at once, a heavy one pushes the water aside.
const thrownBy = (mass, speed) => (0.95 * speed * mass) / (mass + 30)

// The point where a thing touches what is under it: the middle of a side, or the corner on which it has tipped.
function footOf({ body, shape, size }) {
  const { x, y } = body.translation(), half = size / 2, angle = body.rotation()
  if (shape === 'ball') return { x, y: y - half }
  const lean = angle - Math.round(angle / RIGHT_ANGLE) * RIGHT_ANGLE, c = Math.cos(lean), s = Math.abs(Math.sin(lean))
  return { x: s < 0.03 ? x : x - Math.sign(lean) * half * (c - s), y: y - half * (c + s) }
}
// The speed of a thing against what it lies on.
function slipOf(sim, { body, size }) {
  const { x, y } = body.translation(), low = y - size / 2
  const belt = sim.belts.find((b) => x > b.x0 && x < b.x1 && Math.abs(low - b.top) < 0.05)
  return body.linvel().x - (belt?.speed ?? 0)
}
// The heaviest of all that is on the rope bridge or has just come to its edge.
const heaviestOnBridge = ({ things, player }) => things.filter(({ body }) => {
  const { x, y } = body.translation()
  return x > BRIDGE.x0 - 0.7 && x < BRIDGE.x1 + 0.7 && y > BRIDGE.top
}).sort((a, b) => b.weight - a.weight)[0]?.body ?? player

// Where iron strikes when a machine comes to its stop, and how fast.
const BLOWS = {
  cart: ({ cart }) => ({ x: CART.x + CART.wall + CART.half - 0.06, y: CART.top - CART.h / 2, v: cart.hit }),
}

// What the world answers when something moves in it: dust, splashes, splinters, sparks and the sounds that belong to them.
export function createEcho(fx, audio) {
  const hum = createHum(audio)
  let falling, wet, board, tripped

  // Whatever dips its lower edge into the water of the pits throws it up and comes out wet. A board claps on it only once.
  function splash(sim) {
    const hero = { body: sim.player, half: PLAYER.radius, low: PLAYER.half + PLAYER.radius, mass: PLAYER.mass }
    const things = sim.things.map(({ body, size, mass }) => ({ body, half: size / 2, low: size / 2, mass }))
    const boards = sim.planks.filter(({ body }) => !wet.has(body))
      .map(({ body, w }) => ({ body, half: w / 2, low: BRIDGE.h / 2, mass: body.mass(), flat: true }))
    for (const { body, half, low, mass, flat } of [hero, ...things, ...boards]) {
      const { x, y } = body.translation(), water = waterAt(x), v = body.linvel().y, bottom = y - low
      if (bottom >= water || bottom - v * DT < water || v > -1) continue
      const u = thrownBy(mass, -v)
      wet.set(body, 1)
      audio.play('splash', clip(u * 0.22))
      fx.splash(x, u, half, flat)
    }
  }
  // Water runs off a thing that has come out of a pit again, less and less of it. It stays behind when the thing falls.
  function dry({ things }) {
    for (const { body, size } of things) {
      const left = wet.get(body), { x, y } = body.translation(), v = body.linvel(), half = size / 2
      if (!left || y - half < waterAt(x)) continue
      wet.set(body, Math.max(0, left - DT / 5))
      if (Math.random() < left ** 2 * 0.5) fx.drip(x + (Math.random() - 0.5) * size, v.y < -1 ? y + half : y - half, v)
    }
  }
  // A thing that has fallen knocks. Earth flies up as dust; from timber and iron only a little is shaken off.
  function knock(thing, speed) {
    const foot = footOf(thing), { shape, size, mass } = thing, force = Math.sqrt((mass * speed * speed) / 2) / 14
    if (foot.y < waterAt(foot.x)) return
    audio.play('land', clip(force / 2.4))
    if (onEarth(foot)) {
      fx.puff(foot.x, foot.y, clip(Math.round(force * (4 + size * 6)), 16), force, size / (shape === 'ball' ? 4 : 2))
    } else {
      fx.puff(foot.x, foot.y, 2, force * 0.2, size / 2)
      fx.crumbs(foot.x, foot.y, Math.round(force * 4), size / 2)
    }
  }
  // Something with grip tears up the earth over which it slides, as much as the friction works; claws leave furrows.
  // Returns how loud the thing scrapes, 0..1.
  function scrape(sim, thing) {
    const { body, shape, own, grip, size, weight, mu = 1 } = thing, foot = footOf(thing), { x, y } = body.translation()
    const v = slipOf(sim, thing), speed = Math.abs(v)
    if (shape === 'box' && grip && speed > 0.2 && onEarth(foot)) {
      const ahead = foot.x === x ? x + (Math.sign(v) * size) / 2 : foot.x, behind = x - (Math.sign(v) * size) / 2
      const clouds = Math.floor((mu * weight * G * speed * DT) / 20 + Math.random())
      for (let i = 0; i < clouds; i++) fx.tear(Math.random() < 0.7 ? ahead : behind, foot.y, v)
      if (own === 'grip') CLAWS.forEach((at, i) => fx.furrow(i, x + at * size, Math.round(foot.y * 10) / 10))
    }
    return weight > 0 && y > 0 ? clip(speed / 2.5) * (grip ? 1 : 0.25) : 0
  }
  function things(sim) {
    let loudest = 0
    for (const thing of sim.things) {
      const { y } = thing.body.translation(), v = thing.body.linvel().y, last = falling.get(thing.body) ?? { y, v: 0 }
      falling.set(thing.body, { y, v })
      // What has fallen into the water is taken to the pipe out of its fall: it stops there and has struck nothing.
      const taken = y > last.y + 1
      if (last.v < -1.5 && v > last.v * 0.3 && !taken) knock(thing, -last.v)
      // A thing in free flight falls faster with every step and rubs against nothing.
      if (last.v - v < 0.1) loudest = Math.max(loudest, scrape(sim, thing))
    }
    return loudest
  }
  // The pads of the brake tear sparks from the rail as soon as they have come down on it: the faster, the more.
  // Returns how loud they squeal.
  function grind({ cart }) {
    const { state, braked, set, s, v } = cart, touching = state === 'run' && braked && s - set > v * 0.3
    if (touching) fx.glints(railAt(cart, s) - 0.15, CART.railY + 0.14, Math.floor(v * 0.36 + Math.random()), v, v * 0.2)
    if (state === 'run' && braked && !tripped) audio.play('trips')
    tripped = braked
    return touching ? clip(v / 7) * 0.4 : 0
  }
  // Every board that takes over the load creaks and lets some crumbs fall, the more the nearer the load is to the limit.
  function creak({ bridgeLoad, player }) {
    const { x } = player.translation(), now = bridgeLoad ? Math.floor((x - BRIDGE.x0) / 0.55) : null
    if (now !== null && now !== board) {
      audio.play('joint', bridgeLoad / BRIDGE_LIMIT)
      fx.crumbs(x, BRIDGE.top - 0.12, Math.round((bridgeLoad / BRIDGE_LIMIT) * 9), 0.3)
    }
    board = now
  }
  function snap(sim) {
    const { x } = heaviestOnBridge(sim).translation()
    for (let at = BRIDGE.x0 + 0.4; at < BRIDGE.x1; at += 0.8)
      fx.chips(at, BRIDGE.top, Math.round(3 + 12 / (0.7 + Math.abs(at - x))))
  }
  // `v` is the speed of the blow; a machine that its brake has stopped in time does not strike at all.
  function strike({ x, y, v }) {
    if (v < 0.2) return
    audio.play('land', clip(v / 3))
    fx.glints(x, y, Math.round(v * 5), -v * 1.6, v * 0.8)
    fx.crumbs(x + 0.05, y, Math.round(v * 4), 0.08)
  }
  // What answers to an event at once; `x, y` is the middle of the hero.
  const ANSWERS = {
    jump: (sim, { x, y }) => fx.puff(x, y - 0.55, 4, 0.8),
    break: snap,
    stop: (sim) => strike(BLOWS[area(sim)]?.(sim) ?? { v: 0 }),
    down: ({ drop }) => fx.crumbs(DROP.x + drop.weight.x, UPPER + DROP.hopper, 8, 0.1),
    strikes: ({ drop }) => fx.puff(DROP.x + drop.weight.x, UPPER, 9, 0.8, 0.15),
    thud: () => fx.puff(DROP.x + DROP.stone, UPPER, 7, 0.6, 0.15),
    // Splinters of ice come off the pole.
    slide: ({ star }, { y }) => fx.crumbs(STAR.x + star.side * STAR.far, y, 7, 0.06),
    held: ({ star }, { y }) => fx.crumbs(STAR.x + star.side * STAR.far, y + 0.2, 4, 0.05),
    hits: (sim, { x, y }) => fx.crumbs(x + Math.sign(x - STAR.x) * 0.2, y, 12, 0.1),
    // The dust rises round the drum and stays between the walls of the shaft.
    boom: () => fx.puff(DRUM.x, DRUM_FLOOR + 0.05, 14, 0.75, DRUM.half * 0.55),
    landed: () => fx.puff(DRUM.x, DRUM_FLOOR + 0.05, 4, 0.7, DRUM.half),
    slipped: (sim, { x, y }) => fx.scatter(x, y + 0.55, 8, 0.9),
    bough: (sim, { x, y }) => fx.scatter(x, y + 0.55, 6, 0.5),
  }
  return {
    begin() {
      falling = new Map()
      wet = new Map()
      board = null
      tripped = false
      hum.begin()
      fx.begin()
    },
    react(sim, event) {
      const p = sim.player.translation()
      ANSWERS[event]?.(sim, p)
      // Machines of two places may tell the same.
      for (const { id, answers } of LOOKS) if ((sim.told[event] ?? id) === id) answers[event]?.(sim, p, fx)
    },
    hush() {
      for (const name of ['scrape', 'belt', 'wheels', 'star']) audio.setLoop(name, 0)
    },
    // Call it once per step of the physics.
    step(sim) {
      splash(sim)
      dry(sim)
      audio.setLoop('scrape', Math.max(things(sim), grind(sim)))
      creak(sim)
      for (const { x, y } of hum.step(sim, sim.player.translation().x)) fx.puff(x, y + 0.04, 6, 1)
    },
  }
}
