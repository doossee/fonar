import { G } from './units.js'

// A belt throws a box off its end into a bucket hanging lower down. How long the box falls depends on the height
// alone, how far it flies on the speed of the belt as well.
const TOP = 1.9
export const THROW = {
  top: TOP, edge: 80.4, bank: 86.4, drop: 3.14, reach: 4, size: 0.42, drag: 0.7, home: 75.2, pipe: 5.4,
  bucket: { from: 3.71, to: 4.71, wall: 0.3, w: 0.08 }, bridge: { h: 0.2, speed: 0.4 }, lost: -3.4,
}
export const FALL_TIME = Math.sqrt((2 * THROW.drop) / G)
export const bucketFloor = TOP - THROW.drop
// There is nothing to stand on in the pit but the bucket.
export const inBucket = ({ x, y }) => x > THROW.edge && x < THROW.bank && y < 0
export const createThrow = () => ({ caught: 0, bridge: 0, flight: null, last: null })

// The bridge stands upright like a wall and comes down to the left over the pit.
export function bridgePose({ bridge }) {
  const angle = (Math.PI / 2) * (1 + bridge), half = (THROW.bank - THROW.edge) / 2
  const y = TOP - THROW.bridge.h / 2
  return { x: THROW.bank + Math.cos(angle) * half, y: y + Math.sin(angle) * half, angle }
}
// The bridge comes down when the box has come to rest in the bucket. `waits` tells that somebody stands where it ends:
// then it stays above their head.
export function lowerBridge(state, waits, dt) {
  const last = waits ? Math.max(state.bridge, 0.8) : 1
  if (state.caught > 0.5) state.bridge = Math.min(last, state.bridge + THROW.bridge.speed * dt)
}
// `box` is the middle of the box, `floats` tells that nothing holds it. `rider` tells that somebody stands in the bucket:
// a child weighs more than the box. Returns 'plate' when the bucket has got a load.
// The last flight stays written down until the next one begins.
export function stepThrow(state, box, v, floats, rider, dt) {
  const offset = THROW.edge + THROW.size / 2, floor = bucketFloor + THROW.size / 2
  if (floats && (!state.flight || state.flight.done) && box.x > THROW.edge && box.x < THROW.edge + 0.6 && box.y > floor + 1)
    state.flight = { time: 0, v: v.x, dots: [[box.x, box.y]] }
  const { flight } = state
  if (flight && !flight.done) {
    flight.time += dt
    if (flight.time >= flight.dots.length * 0.1 - 1e-6) flight.dots.push([box.x, box.y])
    if (!floats || box.y <= floor + 0.01) {
      flight.done = true
      state.last = { v: flight.v, time: flight.time, reach: box.x - offset }
    }
  }
  const { from, to } = THROW.bucket
  const inside = !floats && box.x > THROW.edge + from && box.x < THROW.edge + to && Math.abs(box.y - floor) < 0.1
  const before = state.caught
  state.caught = inside || rider ? before + dt : 0
  return before <= 0.5 && state.caught > 0.5 ? 'plate' : null
}
