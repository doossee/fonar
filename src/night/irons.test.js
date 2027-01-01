import test from 'node:test'
import assert from 'node:assert/strict'
import { RACK, createIrons, ironAt, ironHandle, isBeside, moveIron, stepIrons } from './irons.js'
import { IRONS } from './tasks/irons.js'

function stand(set = 0) {
  const at = { x: 50, y: 0.6 }, sim = { tasks: { haul: { set, state: 'set' } }, grounded: true, beside: null, player: { translation: () => at } }
  return { sim, at, row: createIrons('haul', 50, 0, sim.tasks.haul) }
}
test('E before an iron hooks it on and E once more takes it off, and the setting is the sum', () => {
  const { sim, at, row } = stand()
  let sum = 0
  IRONS.forEach((kg, i) => {
    at.x = ironAt(row, i) + 0.1
    assert.equal(ironHandle(sim, row), 'iron')
    moveIron(sim, row)
    assert.equal(sim.tasks.haul.set, sum += kg)
  })
  assert.equal(sum, 126)
  at.x = ironAt(row, 2)
  moveIron(sim, row)
  assert.equal(sim.tasks.haul.set, 118)
})
test('the row starts with the irons of the setting on the machine, and an iron takes its time to go over', () => {
  const { sim, at, row } = stand(36)
  assert.deepEqual(row.on, [0, 1, 0, 0, 1, 0])
  at.x = ironAt(row, 0)
  moveIron(sim, row)
  stepIrons(sim, row)
  assert.ok(row.on[0] > 0 && row.on[0] < 0.1)
  for (let i = 0; i < 60; i++) stepIrons(sim, row)
  assert.deepEqual(row.on, [1, 1, 0, 0, 1, 0])
})
test('the sum is said only beside the rack, and nothing can be moved once the machine runs', () => {
  const { sim, at, row } = stand()
  stepIrons(sim, row)
  assert.equal(sim.beside, 'haul')
  Object.assign(sim, { beside: null })
  at.x = 50 + RACK.half + 0.1
  stepIrons(sim, row)
  assert.ok(!isBeside(row, at) && sim.beside === null && ironHandle(sim, row) === null)
  at.x = 50
  sim.tasks.haul.state = 'runs'
  stepIrons(sim, row)
  assert.ok(sim.beside === null && ironHandle(sim, row) === null)
})
