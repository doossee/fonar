import { CHECKPOINTS } from './world.js'

const STORE = 'lantern.bookmark'

// The place where the player has left the game, the first one for whoever is new here.
export function bookmark() {
  try {
    return Math.max(0, CHECKPOINTS.findIndex(({ id }) => id === localStorage.getItem(STORE)))
  } catch {
    return 0
  }
}
// The place is kept by its name, because a new chapter shifts the numbers of all places after it.
export function keep(index) {
  try { localStorage.setItem(STORE, CHECKPOINTS[index].id) } catch { /* without a store the game begins at the first place each time */ }
}
