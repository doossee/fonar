import { test } from 'node:test'
import assert from 'node:assert/strict'
import { drop as page } from '../pages/drop.js'
import { checkPage, plain, whyOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { G } from '../units.js'
import { checkTask, nightsOf } from './check.js'
import { drop } from './drop.js'

checkTask(drop, { example: [2, 9, 3, 6] })
checkPage(page, drop)

const FALL = { h: 2.4, v: 3 }

test('the method of the drop is shown with its numbers', () => {
  const lines = (q) => stepsOf(drop, q).map(({ line }) => plain(line))
  assert.deepEqual(lines(FALL), ['6 м : 2 с = 3 м/с', '2 × 2,4 м : 9,8 м/с² ≈ 0,49 с²', '√(0,49 с²) = 0,7 с', '3 м/с × 0,7 с = 2,1 м'])
  assert.deepEqual(lines(drop.example), ['4 м : 2 с = 2 м/с', '2 × 44,1 м : 9,8 м/с² = 9 с²', '√(9 с²) = 3 с', '2 м/с × 3 с = 6 м'])
})
test('a weight that is let go late comes down behind the wagon', () => {
  assert.ok(Math.abs(drop.outcome(FALL, 1.5).at - 0.6) < 0.005)
  assert.ok(drop.outcome(FALL, 3).at < 0)
})
test('the words about a lost weight say which way it went wrong', () => {
  assert.match(whyOf(page, drop, FALL, 1.5), /на 0,6 м позади вагонетки.*ушла вперёд/)
  assert.match(whyOf(page, drop, FALL, 3), /на 0,9 м впереди вагонетки.*не доехала/)
})
test('a forgotten two gives half the height, as the page says', () => {
  for (const q of nightsOf(drop, 200)) assert.ok(Math.abs((G * (drop.wrong.noTwo(q) / q.v) ** 2) / 2 - q.h / 2) < 1e-9)
})
test('an early miss does not tell the time of the fall', () => {
  assert.doesNotMatch(plain(whyOf(page, drop, FALL, 1.5)), /0,7 с|2,1 м/)
})
