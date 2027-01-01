import { CHECKPOINTS } from './world.js'

const STORE = 'lantern.bookmark', REACHED = 'lantern.reached'

// The place where the player has left the game, the first one for whoever is new here.
export function bookmark() {
  try {
    return Math.max(0, CHECKPOINTS.findIndex(({ id }) => id === localStorage.getItem(STORE)))
  } catch {
    return 0
  }
}
const placeOf = (id) => CHECKPOINTS.findIndex((place) => place.id === id)
// Without a store the furthest place is known until the page is closed.
let furthest = 0
// The furthest place where the player has ever been. `solved` are the names of places that were solved before this was kept.
export function reached(solved = []) {
  try { furthest = placeOf(localStorage.getItem(REACHED)) } catch { /* see above */ }
  return Math.max(furthest, bookmark(), ...solved.map(placeOf))
}
// The place is kept by its name, because a new chapter shifts the numbers of all places after it.
export function keep(index) {
  furthest = Math.max(reached(), index)
  try {
    localStorage.setItem(REACHED, CHECKPOINTS[furthest].id)
    localStorage.setItem(STORE, CHECKPOINTS[index].id)
  } catch { /* without a store the game begins at the first place each time */ }
}
