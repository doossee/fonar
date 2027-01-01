import { LANDS } from './lands/index.js'
import { UPPER } from './way.js'

// Where everything stands and what it weighs, put together from the lands of all places.
export { BUTTON, CORRIDOR, GATE0, LOG } from './lands/belts.js'
export { GATE_MEET } from './lands/meet.js'
export { GATE_DROP } from './lands/drop.js'
export { GATE_HAUL } from './lands/haul.js'
export { GATE_WHEEL } from './lands/wheel.js'
export { CRATE_BANK } from './lands/crate.js'
export { BOULDER, BRIDGE, BRIDGE_LIMIT, GATE, LEDGE, SHAFT } from './lands/weight.js'
export { GATE1 } from './lands/push.js'
export { DRUM_FLOOR } from './lands/drum.js'
export { GATE2, LEVER } from './lands/lever.js'
export { END_X } from './lands/end.js'
export { UPPER }
export const PLAYER = { half: 0.35, radius: 0.22, mass: 35, speed: 2.6, jump: 4.8, force: 300, power: 300 }
export const OPEN_TIME = 5
// Two pieces that meet at a seam may be a hair apart, because their places are sums.
const HAIR = 1e-6
// Moving belts lie level with the ground; `speed` is in m/s, positive to the right.
export const BELTS = LANDS.flatMap(({ id, belts }) => belts.map((belt) => ({ place: id, top: 0, ...belt })))
export const GROUND = LANDS.flatMap(({ id, ground }) => ground.map((piece) => ({ place: id, ...piece }))).filter(({ x0, x1 }) => x1 - x0 > HAIR)
const WATER = LANDS.flatMap(({ water }) => water)
// Where the land breaks off there is a pit with black water in it.
export const LAND = [...GROUND, ...BELTS].sort((a, b) => a.x0 - b.x0)
export const PITS = LAND.slice(1).map((next, i) => ({ x0: LAND[i].x1, x1: next.x0, top: Math.min(LAND[i].top, next.top) }))
  .filter(({ x0, x1 }) => x1 - x0 > HAIR).map((pit) => ({ ...pit, water: WATER.find(({ x }) => Math.abs(x - pit.x0) < HAIR)?.y ?? -2.5 }))
export const pitAt = (x) => PITS.find(({ x0, x1 }) => x > x0 - 0.2 && x < x1 + 0.2)
export const waterAt = (x) => pitAt(x)?.water ?? -Infinity
export const CHECKPOINTS = LANDS.filter(({ start }) => start).map(({ id, start }) => ({ id, ...start }))
// The place where the hero is. It can be an earlier one than the last they have reached, when they have gone back to it.
const BACK = 0.8
export function area(sim) {
  const { x } = sim.player.translation()
  let i = sim.checkpoint
  while (i > 0 && x < CHECKPOINTS[i].x - BACK) i--
  return CHECKPOINTS[i].id
}

// `gift` is the property the lantern can take: the grip of a surface, the weight in kilograms or the speed of a belt.
// `until` is the place that the hero has to pass before the thing may be lost. A `guided` thing
// touches nothing and goes only where a hand moves it.
export const THINGS = LANDS.flatMap(({ things }) => things)
