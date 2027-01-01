import { test } from 'node:test'
import assert from 'node:assert/strict'
import { beam as page } from '../pages/beam.js'
import { checkPage, plain, pulled, whyOf, wordsOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { beam } from './beam.js'
import { checkTask, nightsOf } from './check.js'
checkTask(beam, { example: [24, 36, 60, 1.5] })
checkPage(page, beam)

const HUNG = { m1: 20, l1: 0.5, m2: 15, l2: 3, m3: 55 }

test('the method of the beam is shown with its numbers', () => {
  assert.deepEqual(stepsOf(beam, beam.example).map(({ line }) => plain(line)), ['20 кг × 1,2 м = 24 кг·м', '15 кг × 2,4 м = 36 кг·м', '24 кг·м + 36 кг·м = 60 кг·м', '60 кг·м : 40 кг = 1,5 м'])
})
test('the beam is level where the turning of both sides is the same, and one notch there is always one that wins', () => {
  assert.deepEqual(beam.outcome(HUNG, 1), { left: 55, right: 55, more: 0 })
  for (const { m3 } of nightsOf(beam, 500)) assert.ok((m3 * beam.dial.step) / 2 <= 1.5)
})
test('the words about a lost beam say which side has gone down', () => {
  assert.match(whyOf(page, beam, HUNG, 0.8), /сторона пошла вверх.*слабее.*коротким/)
  assert.match(whyOf(page, beam, HUNG, 1.5), /сторона пошла вниз.*сильнее.*длинным/)
})
test('the experiment on the page is true: the small beam is level on the pegs that it names', () => {
  const words = wordsOf(page.sheet).join(' ')
  assert.match(words, /6 кг на плече 20 см.*На 60 см брус встал ровно.*1 кг на плече 40 см.*плечо 80 см/)
  assert.equal(6 * 20, 2 * 60)
  assert.equal(6 * 20 + 1 * 40, 2 * 80)
})
test('what the left side gives is told only together with the calculation', () => {
  const words = (misses) => wordsOf(page.past(pulled(beam, HUNG, 0.8, [], misses))).join(' ')
  assert.doesNotMatch(words(1), /55 кг·м/)
  assert.match(words(3), /Слева масса × плечо было 55 кг·м/)
})
