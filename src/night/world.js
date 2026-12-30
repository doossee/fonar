import { WAGONS } from './wagons.js'
import { THROW } from './throw.js'
import { SLOPE } from './slope.js'
import { CART } from './cart.js'
import { WHEEL } from './wheel.js'
import { STAR } from './star.js'
import { DRUM } from './drum.js'

// Where everything stands and what it weighs.
export const PLAYER = { half: 0.35, radius: 0.22, mass: 35, speed: 2.6, jump: 4.8, force: 300, power: 300 }
export const BRIDGE_LIMIT = 120
export const PLATE_LIMIT = 200
export const UPPER = 1.9
// Moving belts lie level with the ground; `speed` is in m/s, positive to the right.
export const BELTS = [
  { id: 'against', x0: -76, x1: -70, speed: -3 },
  { id: 'helper', x0: -66.5, x1: -62.5, speed: 1.5 },
  { id: 'corridor', x0: -59.9, x1: -43.6, speed: 0 },
  { id: 'slow', x0: 63.4, x1: 65.2, speed: 2, top: UPPER },
  { id: 'fast', x0: 67, x1: 68.8, speed: 4, top: UPPER },
  { id: 'middle', x0: 70.6, x1: 72.4, speed: 3, top: UPPER },
  { id: 'thrower', x0: THROW.edge - 4, x1: THROW.edge, speed: 0, top: UPPER },
].map((b) => ({ top: 0, ...b }))
export const BUTTON = { x: -60.6, w: 1 }
export const OPEN_TIME = 5
export const GATE0 = { x: -43.1, w: 0.35, h: 3.4, bottom: 0 }
export const CORRIDOR = GATE0.x - (BUTTON.x + BUTTON.w / 2)
// The wall behind the big wheel comes down in steps on its other side.
const WALL = WHEEL.x + WHEEL.wall, STEP = 1.1, STAIRS = [WHEEL.y + WHEEL.ledge, UPPER + 3.5, UPPER + 2.3, UPPER + 1.15]
const BEHIND = WALL + 2.6 + STEP * 3
// The pit in which the star hangs, and the shaft of the drum: its floor carries the springs, and the cliff behind it is as
// high as the child has to fly.
const PIT = [STAR.x - STAR.wall, STAR.x + STAR.wall], SHAFT = [DRUM.x - DRUM.shaft, DRUM.x + DRUM.shaft]
const CLIFF = { x0: SHAFT[1], x1: SHAFT[1] + 4.1, top: DRUM.low + DRUM.bough }, DOWN = 1.25
export const DRUM_FLOOR = DRUM.low - DRUM.tall - DRUM.under
// The lever and the end of the way stand so much further than at first: there are three chapters before them.
const LATER = 53.85
export const GROUND = [
  { x0: -86, x1: -76, top: 0 },
  { x0: -70, x1: -66.5, top: 0 },
  { x0: -62.5, x1: -59.9, top: 0 },
  { x0: -43.6, x1: -19, top: 0 },
  { x0: -19, x1: -14, top: UPPER },
  { x0: -14, x1: -4, top: 0 },
  { x0: -2.8, x1: 10, top: 0 },
  { x0: 11.3, x1: 22, top: 1.9 },
  { x0: 27, x1: 39, top: UPPER },
  { x0: 39, x1: 42, top: UPPER + 0.5 },
  { x0: 42, x1: 51, top: UPPER - 0.35 },
  { x0: 60.95, x1: 63.4, top: UPPER },
  { x0: 65.2, x1: 67, top: UPPER },
  { x0: 68.8, x1: 70.6, top: UPPER },
  { x0: 72.4, x1: THROW.edge - 4, top: UPPER },
  { x0: THROW.bank, x1: 98, top: UPPER },
  { x0: 98, x1: 99.9, top: UPPER - SLOPE.h - 0.03 },
  { x0: 99.9, x1: 103, top: UPPER + SLOPE.rise },
  { x0: 103, x1: 105, top: UPPER + SLOPE.rise / 2 },
  { x0: 105, x1: 110.9, top: UPPER },
  { x0: 119.2, x1: WALL, top: UPPER },
  { x0: WALL, x1: WALL + 2.6, top: STAIRS[0] },
  ...STAIRS.slice(1).map((top, i) => ({ x0: WALL + 2.6 + STEP * i, x1: WALL + 2.6 + STEP * (i + 1), top })),
  { x0: BEHIND, x1: PIT[0], top: UPPER },
  { x0: PIT[1], x1: SHAFT[0], top: UPPER },
  { x0: SHAFT[0], x1: SHAFT[1], top: DRUM_FLOOR },
  CLIFF,
  { x0: CLIFF.x1, x1: CLIFF.x1 + DOWN, top: UPPER + 2 },
  { x0: CLIFF.x1 + DOWN, x1: CLIFF.x1 + DOWN * 2, top: UPPER + 1 },
  { x0: CLIFF.x1 + DOWN * 2, x1: 172 + LATER, top: UPPER },
]
export const [CRATE_BANK, LEDGE] = GROUND.slice(6)
export const LOG = { x: -79, y: 0.2, w: 1.5, h: 0.4 }
export const BRIDGE = { x0: 22, x1: 27, top: 1.9, h: 0.16 }
// Where the land breaks off there is a pit with black water in it. Under the rope bridge the water stands high;
// the bucket and the swing go deep into their pits, and in the pit of the star nobody can see the bottom.
export const LAND = [...GROUND, ...BELTS].sort((a, b) => a.x0 - b.x0)
export const PITS = LAND.slice(1).map((next, i) => ({ x0: LAND[i].x1, x1: next.x0, top: Math.min(LAND[i].top, next.top) }))
  .filter(({ x0, x1 }) => x1 > x0).map((pit) => ({ ...pit, water: pit.x0 === BRIDGE.x0 ? pit.top - 1.2 : pit.x0 === PIT[0] ? STAR.y - STAR.deep - 1 : -2.5 }))
export const pitAt = (x) => PITS.find(({ x0, x1 }) => x > x0 - 0.2 && x < x1 + 0.2)
export const waterAt = (x) => pitAt(x)?.water ?? -Infinity
export const PLATE = { x: 29.6, w: 1.4, top: 1.98 }
export const GATE = { x: 32.4, w: 0.35, h: 3.4, bottom: 1.9 }
// Two posts side by side let a child through and keep a box: so one can always get behind it and push it back.
export const POSTS = { x: 31.5, w: 0.12, h: 0.5 }
export const TERRACE = { x0: 40.2, x1: WAGONS.otherX - WAGONS.half - 0.05, top: UPPER + 1.05, h: 0.15 }
export const GATE1 = { ...GATE, x: 61.15 }
// `stakes` tells where two stakes stand on the plank: they keep the load as the posts keep the box.
export const LEVER = { x: 126 + LATER, y: 2.5, half: 4.3, h: 0.16, stone: 130, stoneAt: -1, stoneSize: 0.6, tilt: 0.12, stakes: -0.16 }
export const GATE2 = { ...GATE, x: 133 + LATER }
export const END_X = 144.5 + LATER
export const CHECKPOINTS = [
  { id: 'belts', x: -83, y: 0 },
  { id: 'cart', x: -41.6, y: 0 },
  { id: 'forest', x: -17.8, y: UPPER },
  { id: 'crate', x: -1.8, y: 0 },
  { id: 'weight', x: 12.2, y: UPPER },
  { id: 'push', x: 34, y: UPPER },
  { id: 'throw', x: 62.4, y: UPPER },
  { id: 'slope', x: 88, y: UPPER },
  { id: 'swing', x: 106.5, y: UPPER },
  { id: 'wheel', x: 120, y: UPPER },
  { id: 'star', x: 139.4, y: UPPER },
  { id: 'drum', x: 154.6, y: UPPER },
  { id: 'lever', x: 120 + LATER, y: UPPER },
  { id: 'end', x: 134.6 + LATER, y: UPPER },
]
// The place where the hero is. It can be an earlier one than the last they have reached, when they have gone back to it.
const BACK = 0.8
export function area(sim) {
  const { x } = sim.player.translation()
  let i = sim.checkpoint
  while (i > 0 && x < CHECKPOINTS[i].x - BACK) i--
  return CHECKPOINTS[i].id
}

// `gift` is the property the lantern can take: the grip of a surface, the weight in kilograms or the speed of a belt.
// `until` is the place that the hero has to pass before the thing may be lost. The shoe cannot get lost in its groove.
export const THINGS = [
  { id: 'shoe', shape: 'box', size: 0.5, mass: 20, upright: true, x: CART.x + 4, y: 0.25 },
  { id: 'crate', shape: 'box', size: 1.1, mass: 120, x: 2.6, y: 0.55, gift: { kind: 'grip' }, until: LEDGE.x0 },
  { id: 'boulder', shape: 'ball', size: 1.2, mass: 300, x: 17, y: 2.5, gift: { kind: 'weight', amount: 300 }, until: GATE.x },
  { id: 'box', shape: 'box', size: 0.6, mass: 15, x: 29.6, y: 2.28, until: GATE.x },
  ...[41.4, 43.4, 45.5].map((x, i) => ({
    id: `ballast${i}`, ballast: true, shape: 'box', size: 0.42, mass: 50, mu: 0.5, upright: true, x, y: TERRACE.top + 0.22, until: GATE1.x,
  })),
  { id: 'cargo', shape: 'box', size: THROW.size, mass: 30, mu: 0, upright: true, x: THROW.home, y: UPPER + THROW.size / 2, until: THROW.bank },
  { id: 'foot', shape: 'box', size: 0.5, mass: 40, mu: 0.5, upright: true, x: SLOPE.topX - SLOPE.start, y: UPPER + 0.25, until: SLOPE.topX },
  { id: 'load', shape: 'box', size: 0.6, mass: 40, mu: 0.5, onLever: 0.75, until: GATE2.x },
]
