import { lose } from './lose.js'
import { PLACES } from './places/index.js'
import { DT } from './units.js'
import { LEVER } from './world.js'

const FALL = -4, STUCK_TIME = 4
const bottomAt = (x) => PLACES.reduce((found, { bottom }) => bottom?.(x) ?? found, FALL)
// A thing at the bottom of a pit cannot be fetched any more, nor can one that has slid off the lever be put back on it.
// It matters only as long as the hero has not passed the place for which it is needed.
function watchThings({ things, player }) {
  const hero = player.translation().x
  return things.some(({ body, until, onLever }) => {
    const { x, y } = body.translation()
    return hero < until && (y < FALL || (onLever && Math.abs(x - LEVER.x) > LEVER.half + 0.3))
  })
}
// Places without a way out. Whoever hops there comes down in the same place.
const isShut = (sim, p) => (sim.grounded ? PLACES.some(({ shut }) => shut?.(sim, p)) : sim.stuck > 0)
export function watch(sim) {
  const hero = sim.player.translation()
  if (hero.y < bottomAt(hero.x)) lose(sim, 'died')
  sim.stuck = isShut(sim, hero) ? sim.stuck + DT : 0
  if (sim.stuck > STUCK_TIME || watchThings(sim)) lose(sim, 'lost')
}
