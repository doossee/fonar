import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createAttempts, judge, turnDial } from './attempt.js'
import { createNights } from './nights.js'
import { TASKS } from './tasks/index.js'

// A made-up place with a crank and a second dial, and with a number far above the usual ones.
const trial = {
  id: 'trial', first: [{ F: 900 }], example: { F: 1000 }, sizes: { F: [500, 1500] }, given: [{ key: 'F', unit: {} }], wrong: {},
  draw: (r) => ({ F: r.from(600, 1400, 10) }),
  dial: { tool: 'crank', from: 0, to: () => 200, step: 10, unit: {} }, second: { from: 1, to: () => 7, step: 1 },
  method: ({ F }, round) => [{ sum: '{F} : 10', value: round(F / 10), unit: {}, answer: true }],
  outcome: ({ F }, set, hour = 3) => ({ gap: set - F / 10, hour }),
  wins: (q, { gap, hour }) => Math.abs(gap) <= 5 && hour === 3,
}
function withTrial(play) {
  TASKS.trial = trial
  try { play() } finally { delete TASKS.trial }
}
const shelf = () => {
  const saved = {}
  return { getItem: (key) => saved[key] ?? null, setItem: (key, value) => { saved[key] = value } }
}

test('both dials of a machine are moved by notches and judged together', () => withTrial(() => {
  const sim = { tasks: createAttempts(), events: [] }, attempt = sim.tasks.trial
  assert.deepEqual([attempt.set, attempt.second], [0, 1])
  assert.equal(turnDial(sim, 'trial', 9), true)
  assert.equal(judge(sim, 'trial'), 'missed')
  assert.equal(turnDial(sim, 'trial', 2, 'second'), true)
  assert.deepEqual([attempt.set, attempt.second], [90, 3])
  assert.equal(judge(sim, 'trial'), 'won')
  assert.equal(turnDial(sim, 'trial', 9, 'second') && turnDial(sim, 'trial', 1, 'second'), false)
  assert.equal(attempt.second, 7)
}))
test('a place with one dial has no second setting', () => {
  assert.ok(!('second' in createAttempts().cart))
})
test('the second setting of a night is kept, lost and won with the first', () => withTrial(() => {
  const store = shelf(), nights = createNights(store, 7), { q } = nights.tonight('trial')
  nights.pull('trial', q.F / 10, 4)
  nights.settle('trial')
  const lost = createNights(store, 1).past('trial')
  assert.deepEqual([lost.q, lost.set, lost.second, lost.outcome.hour], [q, q.F / 10, 4, 4])
  const next = nights.tonight('trial').q
  nights.pull('trial', Math.round(next.F / 100) * 10, 3)
  const won = createNights(store, 1).tonight('trial')
  assert.deepEqual([won.q, won.second], [next, 3])
  const { set, second, state } = createAttempts({ trial: won }).trial
  assert.deepEqual([set, second, state], [won.set, 3, 'won'])
}))
