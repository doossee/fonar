import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, whyOf } from '../pages/check.js'
import { couple as page } from '../pages/couple.js'
import { checkTask } from './check.js'
import { couple } from './couple.js'

checkTask(couple, { example: [4, 1.5, 225, 360, 135, 0.75] })
checkPage(page, couple)

test('the brake lets go at the blow, and a wagon that it has stopped never comes to the blow', () => {
  const night = { m1: 100, m2: 50, v: 4, d: 9, T: 6, F: 100 }, cutShort = couple.outcome(night, 3)
  assert.deepEqual([cutShort.held, cutShort.slowed].map((value) => +value.toFixed(9)), [2, 2])
  assert.match(whyOf(page, couple, night, 3), /удар случился раньше/)
  assert.deepEqual(couple.outcome({ ...night, F: 300 }, 2), { held: 4 / 3, slowed: 0, pair: 0, at: 0 })
  assert.match(whyOf(page, couple, { ...night, F: 300 }, 2), /остановилась раньше, чем доехала/)
})
