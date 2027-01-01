import { TASKS } from './tasks/index.js'
import { same, settings } from './tasks/draw.js'
import { lose } from './lose.js'
import { DT } from './units.js'

// One pull, one night. A place with a calculation is set at leisure, its cord starts the machine once, and what `wins` says of
// the outcome decides: { q, set, state, outcome }, where `state` goes set -> runs -> won or missed. A place whose task has a `second`
// dial holds that setting as `second`.
const SHOWN = 1.4

// `nights` holds for every place the numbers `q`, and `set` and `outcome` too where it has been solved. Without them the places
// have their first numbers. A shoe waits at the far end of its rail, everything else at the near end, unless the dial says where it `parks`.
export const createAttempts = (nights = {}) => Object.fromEntries(Object.entries(TASKS).map(([id, task]) => {
  const { q, set, second, outcome = null } = nights[id] ?? { q: task.first[0] }
  const parked = settings(task, q).at((task.dial.parks ?? (task.dial.tool === 'rail' ? 'far' : 'near')) === 'far' ? -1 : 0)
  const other = task.second && { second: second ?? settings({ dial: task.second }, q)[0] }
  return [id, { q, set: set ?? parked, ...other, state: outcome ? 'won' : 'set', outcome, shown: 0 }]
}))
// Whether two attempts stand before the same night. The numbers come out of the store anew, so they are compared one by one.
export const sameNight = (a, b) => same(a.q, b.q)
// Moves a setting, `set` or `second`, by whole notches as far as its ends. Returns whether it has moved.
export function turnDial(sim, id, notches, part = 'set') {
  const attempt = sim.tasks[id], task = TASKS[id], places = settings(part === 'set' ? task : { dial: task.second }, attempt.q), now = places.indexOf(attempt[part])
  attempt[part] = places[Math.max(0, Math.min(places.length - 1, now + notches))]
  return attempt[part] !== places[now]
}
export function pullCord(sim, id) {
  sim.tasks[id].state = 'runs'
  sim.tried = id
  sim.events.push('pulled')
}
export function judge(sim, id) {
  const attempt = sim.tasks[id], { outcome, wins } = TASKS[id]
  attempt.outcome = outcome(attempt.q, attempt.set, attempt.second)
  attempt.state = wins(attempt.q, attempt.outcome) ? 'won' : 'missed'
  sim.events.push(attempt.state)
  return attempt.state
}
// What has come of a miss stays in view for a moment, then the night is over.
export function endLostNight(sim) {
  for (const attempt of Object.values(sim.tasks)) {
    if (attempt.state !== 'missed') continue
    attempt.shown += DT
    if (attempt.shown > SHOWN) lose(sim, 'night')
  }
}
