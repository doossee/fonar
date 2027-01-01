import { test } from 'node:test'
import assert from 'node:assert/strict'
import { slope as page } from '../pages/slope.js'
import { checkPage, plain, whyOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { checkTask } from './check.js'
import { answer, bring, winners, winsAt } from './draw.js'
import { SOFT, slope, timeFor } from './slope.js'
import { nightsOf } from './check.js'

checkTask(slope, { example: [5, 21, 4.58] })
checkPage(page, slope)

const NIGHT = { M: 140, m: 60, H: 3 }

test('the method of the slope is shown with its numbers', () => {
  assert.deepEqual(stepsOf(slope, NIGHT).map(({ line }) => plain(line)), ['140 кг × 3 м : 60 кг = 7 м', '(7 м)² − (3 м)² = 40 м²', '√(40 м²) ≈ 6,32 м'])
  assert.equal(answer(slope, NIGHT), 6.2)
})
test('one notch farther than the answer the cabin stays where it is, and in balance too', () => {
  for (const q of [...slope.first, ...nightsOf(slope, 500)]) assert.equal(slope.outcome(q, Math.max(...winners(slope, q)) + 0.2).hit, null)
  assert.equal(slope.outcome({ M: 50, m: 30, H: 3 }, 4).hit, null)
})
test('the right cabin is up in thirteen seconds and comes softly', () => {
  for (const q of [...slope.first, ...nightsOf(slope, 500)]) {
    const { hit, acceleration } = slope.outcome(q, Math.max(...winners(slope, q)))
    assert.ok(hit <= SOFT && timeFor(acceleration) <= 13.001)
  }
})
test('neither the length of the slope alone nor a height that is remembered gives the setting', () => {
  const nights = nightsOf(slope, 2000), best = (guess, from, to, step) => {
    let most = 0
    for (let c = from; c <= to; c += step) most = Math.max(most, nights.filter((q) => winsAt(slope, q, bring(slope, q, guess(q, c)))).length)
    return most / nights.length
  }
  assert.ok(best(({ M, m, H }, c) => (M * H) / m - c, 0, 2, 0.05) < 0.3)
  assert.ok(best(({ M, m }, c) => c * Math.sqrt((M / m) ** 2 - 1), 3, 5, 0.1) < 0.2)
})
test('the words about a lost cabin say whether the slope was too steep or too flat', () => {
  assert.match(whyOf(page, slope, NIGHT, 7), /не тронулась.*Это меньше.*слишком пологий/)
  assert.match(whyOf(page, slope, NIGHT, 4), /ударилась о верх.*Это больше.*слишком крутой/)
})
