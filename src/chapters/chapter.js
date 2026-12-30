import { createWorld, step } from './physics.js'
import { createPlanet, stepPlanet, launch } from './planet.js'

export const CHAPTERS = {
  friction: { name: 'Трение', first: 'walk' },
  gravity: { name: 'Гравитация', first: 'jump' },
}
export const SLOPE_ANGLE = (20 * Math.PI) / 180
export const JUST_ENOUGH = 0.42
export const HOOP_HEIGHT = 3.4
const HOOP_TOLERANCE = 0.35
const LOST_HEIGHT = 20
const SETTLE_TIME = 1.5
const TRY_TIME = 1.2
const HINT_TIME = 25

const SLOPE = { angle: SLOPE_ANGLE, startX: 2, hasBall: false, frozen: true }
const DROPS = {
  startX: -1, hasBall: false,
  drops: [{ x: 1.4, y: 5.45, radius: 0.45, mass: 8 }, { x: 3, y: 5.2, radius: 0.2, mass: 0.5 }],
}
// A scene without a world here is a card over the frozen world of the scene before it.
const WORLDS = {
  walk: () => createWorld(0.8),
  noFriction: () => createWorld(0),
  slope: () => createWorld(0.1, SLOPE),
  free: () => createWorld(0.8),
  jump: () => createWorld(0.8, { hasBall: false }),
  noGravity: () => createWorld(0.8, { hasBall: false, g: 0 }),
  findG: () => createWorld(0.8, { hasBall: false }),
  predictDrop: () => createWorld(0.8, { ...DROPS, frozen: true }),
  drop: () => createWorld(0.8, DROPS),
  orbit: createPlanet,
  freeG: () => createWorld(0.8),
}
const AFTER_GUESS = { predict: 'noFriction', predictG: 'noGravity', predictDrop: 'drop' }

const landed = ({ world }) => world.jumps > 0 && world.hero.y === 0 && world.hero.vy === 0

// Each rule names the next scene, or nothing while the scene goes on.
const RULES = {
  walk: (ch) => ch.world.reached && 'predict',
  noFriction: (ch) => ch.world.reached && 'law',
  slope(ch) {
    const { world } = ch
    if (world.frozen || ch.result || ch.time <= SETTLE_TIME) return
    if (world.hero.v !== 0) ch.result = 'slid'
    else if (world.mu > JUST_ENOUGH) ch.result = 'tooMuch'
    else return 'slopeLaw'
  },
  jump: (ch) => landed(ch) && 'predictG',
  noGravity: (ch) => ch.world.hero.y > LOST_HEIGHT && 'findG',
  findG(ch) {
    const { world } = ch
    if (world.hero.y > LOST_HEIGHT) {
      setGravity(ch, world.g)
      ch.result = 'lost'
    } else if (landed(ch) && !ch.result) {
      const miss = world.apex - HOOP_HEIGHT
      if (Math.abs(miss) <= HOOP_TOLERANCE) return 'gLaw'
      ch.result = miss < 0 ? 'low' : 'high'
      ch.apex = world.apex
    }
  },
  drop(ch) {
    if (ch.world.drops.some((d) => d.y > d.radius)) ch.time = 0
    return ch.time > 0.5 && 'dropLaw'
  },
  orbit(ch) {
    ch.result = ch.world.result
    return ch.result === 'orbit' && 'orbitLaw'
  },
}

export function enter(scene, previous = {}) {
  const world = WORLDS[scene]?.() ?? previous.world
  if (!WORLDS[scene]) world.frozen = true
  return { scene, world, guess: previous.guess ?? null, time: 0, tried: 0, result: null, apex: 0 }
}
export const guess = (ch, answer) => ({ ...enter(AFTER_GUESS[ch.scene], ch), guess: answer })

// A new value of friction puts the hero back on the slope and holds them there.
export function setSlopeFriction(ch, mu) {
  ch.world = createWorld(mu, SLOPE)
  ch.result = null
}
export function release(ch) {
  setSlopeFriction(ch, ch.world.mu)
  ch.world.frozen = false
  ch.time = 0
}
export function setGravity(ch, g) {
  ch.world = createWorld(0.8, { hasBall: false, g })
  ch.result = null
}
export function throwAround(ch, speed) {
  ch.world = createPlanet()
  launch(ch.world, speed)
}

export const sawSlipping = (ch) => ch.tried > TRY_TIME
export const needsHint = (ch) => ch.scene === 'noFriction' && ch.time > HINT_TIME

// Moves the world by dt and returns the chapter to go on with: the same one, or the next scene.
export function tick(ch, input, dt) {
  if (ch.world.planet) stepPlanet(ch.world, dt)
  else step(ch.world, input, dt)
  ch.time += dt
  if (ch.world.hero.foot) ch.tried += dt
  const next = RULES[ch.scene]?.(ch)
  return next ? enter(next, ch) : ch
}
