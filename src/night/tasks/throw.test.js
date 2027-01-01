import { test } from 'node:test'
import assert from 'node:assert/strict'
import { throw as page } from '../pages/throw.js'
import { checkPage, plain, pulled, whyOf, wordsOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { checkTask } from './check.js'
import { SHIELD, throw as task } from './throw.js'

checkTask(task, { example: [9, 3, 7.5] })
checkPage(page, task)

const NIGHT = { h: 4, x: 5 }

test('the method of the throw is shown with its numbers', () => {
  assert.deepEqual(stepsOf(task, NIGHT).map(({ line }) => plain(line)), ['2 × 4 м : 9,8 м/с² ≈ 0,816 с²', '√(0,816 с²) ≈ 0,903 с', '5 м : 0,903 с ≈ 5,54 м/с'])
})
test('the box falls as long from a fast belt as from a slow one, and twice the speed carries it twice as far', () => {
  const slow = task.outcome(NIGHT, 3), fast = task.outcome(NIGHT, 6)
  assert.equal(slow.time, fast.time)
  assert.ok(Math.abs(fast.at - 2 * slow.at) < 1e-9)
})
test('the words about a lost box say where it came down', () => {
  assert.match(whyOf(page, task, NIGHT, 4), /в 3,61 м от края ленты, перед ковшом.*меньше, чем нужно/)
  assert.match(whyOf(page, task, NIGHT, 7), /за ковшом.*больше, чем нужно/)
  assert.match(whyOf(page, task, NIGHT, 11), /о щит.*пролетел бы.*больше, чем нужно/)
  assert.equal(task.outcome(NIGHT, 11).at, NIGHT.x + SHIELD)
})
test('the time of the fall is told from the third miss on, not before', () => {
  const told = (misses) => wordsOf(page.past(pulled(task, NIGHT, 4, [], misses))).join(' ')
  for (const misses of [1, 2]) assert.doesNotMatch(told(misses), /0,903/)
  assert.match(told(3), /Ящик падал 0,903 с.*вбок 5 м/)
})
