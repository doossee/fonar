import { test } from 'node:test'
import assert from 'node:assert/strict'
import { clock as page } from '../pages/clock.js'
import { checkPage, plain, pulled, whyOf, wordsOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { LIMITS, bestRule, checkTask, nightsOf, shareOf } from './check.js'
import { clock, periodOf } from './clock.js'

checkTask(clock, { example: [2.5, 6.25, 1.55] })
checkPage(page, clock)

const NIGHT = { t: 12, n: 4 }

test('the method of the clock is shown with its numbers', () => {
  assert.deepEqual(stepsOf(clock, NIGHT).map(({ line }) => plain(line)), ['12 с : 4 = 3 с', '(3 с)² = 9 с²', '9,8 м/с² × 9 с² : 39,5 ≈ 2,23 м'])
})
test('a rope four times as long swings twice as slowly, and the experiment of the page is true', () => {
  assert.ok(Math.abs(periodOf(4) - 2 * periodOf(1)) < 1e-9)
  assert.ok(Math.abs(periodOf(1) - 2) < 0.01 && Math.abs(periodOf(0.25) - 1) < 0.01)
  assert.ok(Math.abs(4 * Math.PI ** 2 - 39.5) < 0.03)
})
test('the words about a lost ferry say whether the hook was early or late', () => {
  assert.match(whyOf(page, clock, NIGHT, 1.5), /раньше парома.*короткая, и часы спешили/)
  assert.match(whyOf(page, clock, NIGHT, 3.5), /уже прошёл.*длинная, и часы отстали/)
})
test('whoever leaves out the number of swings wins too seldom to pay', () => {
  const nights = nightsOf(clock, 6000), { share, constant } = bestRule(clock, nights, ({ t }, c) => c * t * t, 0.003, 0.05)
  assert.ok(share <= LIMITS.rule, `${constant} × t² wins ${share}`)
  const scaled = shareOf(clock, nights, ({ t }, last, right) => right * (t / last.t) ** 2)
  assert.ok(scaled <= LIMITS.scaled, `${scaled}`)
  nights.slice(1).forEach((q, i) => assert.notEqual(q.n, nights[i].n))
})
test('the period that was needed is told only together with the calculation', () => {
  const words = (misses) => wordsOf(page.past(pulled(clock, NIGHT, 1.5, [], misses))).join(' ')
  assert.doesNotMatch(words(1), /должно было длиться/)
  assert.match(words(3), /Одно качание должно было длиться 3 с/)
})
test('the wrong lengths that the page names give the times that it says', () => {
  for (const { t, n } of nightsOf(clock, 200)) {
    const T = t / n, share = (length) => (n * Math.sqrt((39.5 * length) / 9.8)) / t
    assert.ok(Math.abs(share(T * T) - 2) < 0.01)
    assert.ok(Math.abs(share((39.5 * T * T) / 9.8) - 4) < 0.05)
    assert.ok(share((9.8 * T) / 39.5) < 0.7)
  }
})
