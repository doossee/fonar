import test from 'node:test'
import assert from 'node:assert/strict'
import { px, play } from './bot.js'
import { AT_HAND, CORDS } from './cords.js'
import { HANDS } from './places/hands.js'
import { nearMachine } from './sim.js'
import { startNight } from './solver.js'
import { TASKS } from './tasks/index.js'

const still = (sim, seconds) => play(sim, () => ({}), () => false, seconds)
test('every place with a cord that hangs over the ground or on a wagon knows where it hangs', () => {
  assert.deepEqual(Object.keys(TASKS).filter((id) => !(id in CORDS)), ['star'])
})
for (const id of Object.keys(CORDS)) test(`${id}: the cord is pulled only when the hand is at the tassel`, () => {
  const sim = startNight(id, TASKS[id].first[0])
  play(sim, () => ({}), (s) => s.grounded, 3)
  HANDS[id].measure?.(sim)
  play(sim, () => ({}), (s) => HANDS[id].known?.(s) ?? true, 20)
  HANDS[id].toCord(sim)
  // In small steps as far to the left as the cord can still be reached from with E.
  const step = (dir) => {
    play(sim, () => ({ dir }), () => false, 0.06)
    still(sim, 0.25)
  }
  for (let i = 0; i < 12 && nearMachine(sim) === 'cord'; i++) step(-1)
  for (let i = 0; i < 12 && nearMachine(sim) !== 'cord'; i++) step(1)
  assert.equal(nearMachine(sim), 'cord')
  play(sim, () => ({ use: true }), () => true)
  play(sim, () => ({}), (s) => s.tasks[id].state !== 'set', 2)
  assert.notEqual(sim.tasks[id].state, 'set')
  // The hand needs so long to get there, and the hero stops meanwhile.
  still(sim, 0.25)
  const away = Math.abs(px(sim) - CORDS[id](sim))
  assert.ok(away <= AT_HAND + 0.05, `pulled from ${away} m`)
})
