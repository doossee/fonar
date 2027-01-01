import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { LESSONS } from '../lessons.js'
import { ROUTE } from '../route.js'
import { nightsOf } from '../tasks/check.js'
import { rounded } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { assertManner, assertTrue, flat, sumsIn } from './check.js'
import { copyist } from './copying.js'
import { PAGES } from './index.js'
import { NEWS, SIGNS } from './signs.js'

test('every place with a calculation has its page, its lesson and its own tests', () => {
  assert.deepEqual(Object.keys(PAGES).sort(), Object.keys(TASKS).sort())
  for (const [id, task] of Object.entries(TASKS)) {
    assert.equal(task.id, id)
    assert.equal(LESSONS[id], PAGES[id])
    assert.ok(existsSync(new URL(`../tasks/${id}.test.js`, import.meta.url)), id)
  }
})
test('every place of the way has hints', () => {
  for (const { lessons } of ROUTE) for (const id of lessons) assert.ok(LESSONS[id].hints.length, id)
})
test('the page about signs and units holds true calculations and no long dash', () => {
  const lines = sumsIn(flat(SIGNS.sheet))
  assert.ok(lines.length > 5)
  assertTrue(lines)
  assertManner([NEWS, ...flat(SIGNS)])
})
// Otherwise the test of the pages would say nothing.
test('the copyist wins at every place where the example asks the question of the machine', () => {
  for (const task of Object.values(TASKS)) {
    const { share } = copyist(task, { steps: task.method(task.example, rounded) }, nightsOf(task, 60))
    assert.ok(share > 0.9, `${task.id}: ${share}`)
  }
})
