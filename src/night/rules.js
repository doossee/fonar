import { STAR } from './star.js'
import { inBucket } from './throw.js'
import { DT } from './units.js'
import { GATE2, LEVER, UPPER } from './world.js'

// When one has to begin again at the last fire.
const FALL = -4, bottomAt = (x) => (Math.abs(x - STAR.x) < STAR.wall + 0.5 ? STAR.y - STAR.deep : FALL)
const STUCK_TIME = 4

export function lose(sim, reason) {
  if (sim.over) return
  sim.over = reason
  sim.events.push(reason)
}
// A thing at the bottom of a pit cannot be fetched any more, nor can one that has slid off the lever be put back on it.
// It matters only as long as the hero has not passed the place for which it is needed.
function watchThings({ things, player }) {
  const hero = player.translation().x
  return things.some(({ body, until, onLever }) => {
    const { x, y } = body.translation()
    return hero < until && (y < FALL || (onLever && Math.abs(x - LEVER.x) > LEVER.half + 0.3))
  })
}
// Places without a way out.
function isShut(sim) {
  const { x, y } = sim.player.translation()
  // Whoever hops there comes down in the same place.
  if (!sim.grounded) return sim.stuck > 0
  // Between the gate and the raised end of the plank.
  const behind = x > LEVER.x + 2 && x < GATE2.x && !sim.groundThing && sim.groundBody?.handle !== sim.lever.handle && sim.gate2 < 0.3
  // On the track bed, from which nothing can be climbed, or in the bucket.
  return behind || (x > 42 && x < 51 && y < UPPER + 0.4) || inBucket({ x, y })
}
export function watch(sim) {
  const hero = sim.player.translation()
  if (hero.y < bottomAt(hero.x)) lose(sim, 'died')
  sim.stuck = isShut(sim) ? sim.stuck + DT : 0
  if (sim.stuck > STUCK_TIME || watchThings(sim)) lose(sim, 'lost')
}
