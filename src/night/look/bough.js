import { DRUM } from '../drum.js'
import { mix, smooth } from './ease.js'
import { random, rough } from './parts.js'
import { flowing } from './craft.js'
import { along, broken, steps } from './lines.js'
import { cushion, tufts } from './moss.js'
import { pathOf } from './shapes.js'

// The bough of the oak over the shaft: [−x, y of its middle, thickness] from the trunk to the tip. Where the hands go its underside
// is level, and over the cliff it rises, so that there is room under it for whoever stands there.
// The oak is built in metres of its own: there the axis of the drum stands at AXIS.
export const AXIS = 159.95
const HANDS = DRUM.low + DRUM.bough + 1.13
const level = (x, thick) => [-x, HANDS + thick / 2, thick]
const BOUGH = [
  [-163.35, 7.05, 0.62], [-162.95, 6.91, 0.45], [-162.6, 6.76, 0.36], [-162.25, 6.6, 0.3], [-161.95, 6.47, 0.25], [-161.65, 6.34, 0.2],
  [-161.38, 6.22, 0.155], [-161.15, 6.125, 0.136], level(160.95, 0.128), level(160.5, 0.12), level(160.1, 0.113), level(159.8, 0.102), [-159.55, 6.1, 0.078], [-159.3, 6.18, 0.05], [-159.1, 6.29, 0.026],
]
const FOOT = 162.9
export const GIVE = 0.045
// A bough bends most where its load hangs far out; beyond the load it stays straight.
function sag(x, load) {
  const far = Math.max(0, FOOT - x), arm = FOOT - load
  return ((far < arm ? far * far * (3 * arm - far) : arm * arm * (3 * far - arm)) / 2) * (GIVE / (FOOT - AXIS) ** 3)
}
// Without a load it lies as much higher as it gives way under the hands, so that these always hold it at one height.
const COUNT = 60, HEEL = 163.35, TIP = 159.1
const REST = steps(HEEL, TIP, COUNT).map((x) => {
  const [y, w] = along(BOUGH, -x)
  return { x, y: y + sag(x, Math.max(x, AXIS)), w }
})
export const placeOnBough = (x) => ((HEEL - x) / (HEEL - TIP)) * COUNT
// Returns a function that tells where a place on the bough is: it is counted in steps from the trunk, and across in shares of
// the thickness from the middle. `load` is where the hands hold it, `pull` how much of the weight hangs there.
function bent(load, pull) {
  const line = REST.map(({ x, y, w }) => ({ x, y: y - pull * sag(x, load), w }))
  return (at, side) => {
    const i = Math.min(COUNT - 1, Math.floor(at)), t = at - i, a = line[i], b = line[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), w = mix(a.w, b.w, t) * side
    return [mix(a.x, b.x, t) + ((b.y - a.y) / d) * w, mix(a.y, b.y, t) - ((b.x - a.x) / d) * w]
  }
}

const next = random(159)
const KNOBS = [[162.02, 0.2, 1.1], [160.72, 0.13, 0.9], [159.72, 0.14, 0.8], [161.5, 0.1, 1.4]].map(([x, out, long]) => [placeOnBough(x), out, long])
const top = (at) => 0.5 + rough(at * 0.43, 5) * 0.045 + KNOBS.reduce((sum, [knob, out, long]) => sum + out * Math.exp(-(((at - knob) / long) ** 2)), 0)
const low = (at) => -0.5 - rough(at * 0.5, 8) * mix(0.035, 0.012, smooth((at - 26) / 4))
const GRAIN = steps(-0.37, 0.37, 5).flatMap((across, k) =>
  broken(steps(Math.abs(across) < 0.2 ? 6 : 12, COUNT - 4, 80).map((at) => [at, across + 0.05 * Math.sin(at * 0.8 + k * 2.4) + rough(at * 0.35, k * 3) * 0.05]), 20, 5, next))
// What is left of a branch that broke off.
const STUB = [[-1.15, 0.4], [-0.6, 0.62], [-0.32, 0.8], [-0.12, 1.02], [0, 1.22], [0.1, 1.12], [0.2, 1.34], [0.33, 1.16], [0.46, 1.28], [0.6, 1.05], [0.66, 0.85], [0.8, 0.66], [1.2, 0.4]]
  .map(([at, side]) => [at + placeOnBough(162.02), side])
const MOSS = [[13.2, 1.1], [15.4, 1.8], [22, 1.5], [25.6, 0.9], [33.5, 1.3], [36.4, 0.7], [43.5, 1.2]].flatMap(([middle, half]) => cushion(middle, half, Math.round(half * 26), next))
const HEEL_AT = 12
function dress(put) {
  const all = steps(0, COUNT, COUNT * 2), upper = all.map((at) => put(at, top(at))), under = all.map((at) => put(at, low(at)))
  return {
    put, moss: pathOf(tufts(MOSS, (at) => put(at, top(at) - 0.04))), body: pathOf([[...upper, ...under.reverse()], STUB.map(([at, side]) => put(at, side))], true),
    edge: pathOf([upper.slice(HEEL_AT * 2).map(([x, y]) => [x, y - 0.006])]), grain: flowing(GRAIN.map((line) => line.map(([at, side]) => put(at, side)))),
  }
}
// Where a place on the bough is as long as nothing hangs there, and where the bough comes out of the wood of the trunk.
const boughAt = bent(AXIS, 0)
export const heel = { over: boughAt(HEEL_AT, top(HEEL_AT)), under: boughAt(HEEL_AT - 2, low(HEEL_AT - 2)) }
const STILL = dress(boughAt)
export const boughWith = (load, pull) => (Math.abs(pull) < 0.002 ? STILL : dress(bent(load, pull)))
