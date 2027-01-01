import { test } from 'node:test'
import assert from 'node:assert/strict'
import { tangentAt, wheel as page } from '../pages/wheel.js'
import { checkPage, plain, pulled, whyOf, wordsOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { endOf, wheel } from './wheel.js'
import { checkTask, nightsOf } from './check.js'
import { nearest, winners, winsAt } from './draw.js'
checkTask(wheel, { example: [60, 8.4, 28.2, 38, 2280] })
checkPage(page, wheel)

const RIDE = { bucket: 15, H: 2, up: 3 }
const told = (q, set, hour) => wordsOf(page.past({ q, set, second: hour, outcome: wheel.outcome(q, set, hour), slate: [] })).slice(1, 5).join(' ')

test('the method of the wheel is shown with its numbers', () => {
  assert.deepEqual(stepsOf(wheel, wheel.example).map(({ line }) => plain(line)), [
    '25 кг + 35 кг = 60 кг', '√(2 × 9,8 м/с² × 3,6 м) = 8,4 м/с', '(8,4 м/с)² : 2,5 м ≈ 28,2 м/с²', '28,2 м/с² + 9,8 м/с² = 38 м/с²', '60 кг × 38 м/с² = 2280 Н',
  ])
})
test('a weak catch lets go too early or too low, a strong one too fast for the hands', () => {
  const end = (set, hour) => endOf(RIDE, wheel.outcome(RIDE, set, hour))
  assert.deepEqual([400, 900, 1280, 1700].map((set) => end(set)), ['early', 'low', 'bar', 'high'])
  assert.deepEqual([end(1280, 12), end(1700, 12), end(400, 12)], ['aside', 'aside', 'early'])
})
test('the height alone or the force alone does not give the setting', () => {
  const nights = nightsOf(wheel, 3000), best = (guess, from, to, step) => {
    let most = 0
    for (let c = from; c <= to; c += step) most = Math.max(most, nights.filter((q) => winsAt(wheel, q, nearest(wheel, q, guess(q, c)))).length)
    return most / nights.length
  }
  assert.ok(best(({ bucket }, c) => (bucket + 35) * c, 15, 45, 0.25) < 0.15)
  assert.ok(best(({ H }, c) => c * 9.8 * (1 + (2 * H) / 2.5), 38, 72, 0.5) < 0.15)
})
test('the rider never has to rise faster than the wheel can turn safely, and never sits loose at the top', () => {
  for (const q of nightsOf(wheel, 1000)) for (const set of winners(wheel, q)) {
    const { v } = wheel.outcome(q, set)
    assert.ok(v > Math.sqrt(9.81 * 2.5) && v < 8.1)
  }
})
test('the words about a lost ride tell what has happened', () => {
  assert.match(whyOf(page, wheel, RIDE, 400), /ещё стояло.*без движения.*меньше/)
  assert.doesNotMatch(whyOf(page, wheel, RIDE, 400), /490/)
  assert.match(wordsOf(page.past(pulled(wheel, RIDE, 400))).join(' '), /Без движения на защёлку давило 490 Н/)
  assert.match(whyOf(page, wheel, RIDE, 900), /высоты не хватило.*слишком маленькой/)
  assert.match(whyOf(page, wheel, RIDE, 1700), /слишком быстро.*слишком большой/)
})
test('the words about a wrong hour tell where the flight went, on all hours, and which hour was needed', () => {
  for (const hour of [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const words = told(RIDE, 1280, hour)
    assert.match(words, /смотрит (влево|вправо|вверх и|вниз|прямо вниз).*нужен у цифры 3/)
    assert.doesNotMatch(words, /undefined|NaN/)
  }
  assert.match(told(RIDE, 1280, 1), /у цифры 1\. Там касательная смотрит вверх и влево/)
})
test('a wheel that turns with the clock throws everybody the other way', () => {
  for (const up of [3, 9]) for (let hour = 1; hour <= 12; hour++) assert.equal(tangentAt({ up }, hour) === 'прямо вверх', hour === up)
  const other = { ...RIDE, up: 9 }
  assert.ok(winsAt(wheel, other, 1280, 9) && !winsAt(wheel, other, 1280, 3))
  assert.match(told(other, 1280, 12), /смотрит вправо.*нужен у цифры 9/)
})
test('neither side of the wheel wins on most nights, so the hook cannot be left where it was', () => {
  const nights = nightsOf(wheel, 3000), share = nights.filter(({ up }) => up === 3).length / 3000
  assert.ok(share > 0.45 && share < 0.55, `${share}`)
  assert.ok(wheel.first.filter(({ up }) => up === 3).length === 24)
})
test('the stone on the scales of the experiment weighs what the page says', () => {
  assert.ok(Math.abs(1 * (2 ** 2 / 0.4 + 9.8) - 19.8) < 1e-9)
})
test('a force without the part against gravity ends 1.25 m too low, and one without the two at half the height, as the page says', () => {
  const nights = nightsOf(wheel, 200), close = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} ${b}`)
  const riseOf = ({ bucket }, force) => ((force / (bucket + 35) - 9.8) * 2.5) / 19.6
  for (const q of nights) {
    close(riseOf(q, wheel.wrong.gravityForgotten(q)), q.H - 1.25)
    close(riseOf(q, wheel.wrong.noTwo(q)), q.H / 2)
  }
})
