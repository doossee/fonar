import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sling as page } from '../pages/sling.js'
import { checkPage, plain, whyOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { checkTask } from './check.js'
import { sling, topOf } from './sling.js'
import { nightsOf } from './check.js'

checkTask(sling, { example: [0.8, 0.6, 0.96, 14] })
checkPage(page, sling)

const NIGHT = { l: 2, a: 1.6, b: 1.2, R: 9.6 }

test('the method of the sling is shown with its numbers', () => {
  assert.deepEqual(stepsOf(sling, NIGHT).map(({ line }) => plain(line)),
    ['1,6 м : 2 м = 0,8', '1,2 м : 2 м = 0,6', '2 × 0,8 × 0,6 = 0,96', '√(9,6 м × 9,8 м/с² : 0,96) ≈ 9,9 м/с'])
})
test('every gutter is a right-angled triangle, and the bundle stays in the picture on the right night', () => {
  for (const q of [sling.example, ...sling.first, ...nightsOf(sling, 500)]) {
    assert.ok(Math.abs(q.a ** 2 + q.b ** 2 - q.l ** 2) < 1e-9)
    if (q !== sling.example) assert.ok(topOf(q) <= 4.4)
  }
})
test('a steep gutter needs the same speed as a flat one with the same sides', () => {
  const steep = { ...NIGHT, a: 1.2, b: 1.6 }
  assert.ok(Math.abs(sling.outcome(NIGHT, 9.9).at - sling.outcome(steep, 9.9).at) < 1e-9)
  assert.ok(sling.outcome(steep, 9.9).time > sling.outcome(NIGHT, 9.9).time)
})
test('the words about a lost bundle say on which side of the net it came down', () => {
  assert.match(whyOf(page, sling, NIGHT, 8), /в 6,26 м от жёлоба, не долетев.*слишком мало/)
  assert.match(whyOf(page, sling, NIGHT, 12), /уже за ней.*слишком много/)
})
