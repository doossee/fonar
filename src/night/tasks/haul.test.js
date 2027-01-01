import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, pulled, whyOf, wordsOf } from '../pages/check.js'
import { haul as page } from '../pages/haul.js'
import { checkTask, nightsOf } from './check.js'
import { BUFFER, REACH, haul } from './haul.js'

checkTask(haul, { example: [1.5, 0.98, 2.48, 150, 70] })
checkPage(page, haul)

const nights = [...haul.first, ...nightsOf(haul, 1000)]
test('haul: without irons the wagon is past the hook, and never wilder than the picture bears', () => {
  for (const q of nights) {
    const { a, law } = haul.outcome(q, 0)
    assert.ok(law > q.d + REACH && Math.sqrt(2 * a * (q.d + BUFFER)) <= 9.5)
  }
})
test('haul: a wagon that friction holds does not move, and the page says so', () => {
  const q = nights.find((one) => !haul.outcome(one, 126).a)
  assert.equal(haul.outcome(q, 126).at, 0)
  assert.match(whyOf(page, haul, q, 126), /не тронулась.*трение было не слабее тяги/)
})
test('haul: the page tells a wagon that was too light from one that was too heavy', () => {
  const q = nights.find((one) => haul.outcome(one, 126).a)
  assert.match(whyOf(page, haul, q, 0), /слишком мала/)
  assert.match(whyOf(page, haul, q, 126), /слишком велика/)
})
test('haul: the acceleration that was needed is told only with the whole calculation', () => {
  const q = haul.example, told = (misses) => wordsOf(page.past(pulled(haul, q, 0, [], misses))).join(' ')
  assert.doesNotMatch(told(1), /Ускорение было нужно/)
  assert.match(told(3), /Ускорение было нужно 1,5 м\/с²/)
})
