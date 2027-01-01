import { IRONS } from './tasks/irons.js'
import { DT, towards } from './units.js'

// The six irons of a place. They stand in a row on a rack, the lightest on the left; the hero walks along it and E hooks the iron
// before them on the machine or takes it off again. The setting of the task is the sum, so nothing else has to be kept.
export const GAP = 0.62
export const RACK = { half: (GAP * (IRONS.length - 1)) / 2 + 0.36 }
// `x` is the middle of the rack, `y` the ground. `on` tells of each iron how far it is on the machine, 0 to 1.
export const createIrons = (id, x, y, { set }) => ({ id, x, y, on: IRONS.map((iron) => (set & iron ? 1 : 0)) })
export const ironAt = ({ x }, i) => x + (i - (IRONS.length - 1) / 2) * GAP
export const isBeside = ({ x, y }, p) => Math.abs(p.x - x) < RACK.half && Math.abs(p.y - y - 0.6) < 0.7
export const nearestIron = (row, x) => Math.max(0, Math.min(IRONS.length - 1, Math.round((x - ironAt(row, 0)) / GAP)))

// For `handles` of the place: 'iron' while the hero stands at one and nothing has been started.
export const ironHandle = (sim, row) => (sim.tasks[row.id].state === 'set' && isBeside(row, sim.player.translation()) ? 'iron' : null)
// For `work` of the place.
export function moveIron(sim, row) {
  const attempt = sim.tasks[row.id]
  row.last = nearestIron(row, sim.player.translation().x)
  attempt.set ^= IRONS[row.last]
}
// For `run` of the place: the irons fly over, and `sim.beside` tells whose sum is said over the hero.
const SECONDS = 0.45
export function stepIrons(sim, row) {
  const { set, state } = sim.tasks[row.id]
  row.on = row.on.map((on, i) => towards(on, set & IRONS[i] ? 1 : 0, DT / SECONDS))
  if (state === 'set' && sim.grounded && isBeside(row, sim.player.translation())) sim.beside = row.id
}
