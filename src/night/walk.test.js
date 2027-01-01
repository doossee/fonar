import test from 'node:test'
import assert from 'node:assert/strict'
import { AREA } from './bot.js'
import { CROSSINGS } from './crossings.js'
import { solve } from './solver.js'
import { WAY } from './way.js'
import { night } from './tasks/draw.js'
import { TASKS } from './tasks/index.js'
import { startSim } from './sim.js'

// From the first fire to the light in one world, as a player walks who never leaves the game.
export function walkAll(seed, tape) {
  const nights = Object.fromEntries(Object.keys(TASKS).map((id) => [id, { q: night(TASKS[id], seed, 0) }]))
  const sim = Object.assign(startSim(0, nights), { tape }), places = []
  for (const id of WAY) {
    places.push({ id, from: tape?.length })
    if (id in TASKS) solve(sim, id)
    else CROSSINGS[id](sim)
    assert.equal(sim.over, null, `${id}, seed ${seed}`)
    if (id in TASKS) assert.equal(sim.tasks[id].state, 'won', `${id}, seed ${seed}`)
  }
  return { sim, nights, places }
}
for (const seed of [1, 2, 3]) test(`the whole way can be walked in one go, seed ${seed}`, () => {
  const { sim } = walkAll(seed)
  assert.ok(sim.finished)
  assert.equal(sim.checkpoint, AREA.end)
})
