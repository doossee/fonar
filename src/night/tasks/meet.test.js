import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, plain, whyOf } from '../pages/check.js'
import { meet as page } from '../pages/meet.js'
import { checkTask, nightsOf } from './check.js'
import { givenValues, settings } from './draw.js'
import { meet } from './meet.js'

checkTask(meet, { example: [1.4, 3, 5, 7] })
checkPage(page, meet)

const early = (q) => settings(meet, q)[0], late = (q) => settings(meet, q).at(-1), [q] = meet.first
test('meet: a box from too near comes too early, one from too far too late, and the page says which', () => {
  assert.ok(meet.outcome(q, early(q)).late < 0 && meet.outcome(q, late(q)).late > 0)
  assert.match(whyOf(page, meet, q, early(q)), /раньше.*ещё не открылся/)
  assert.match(whyOf(page, meet, q, late(q)), /позже.*уже закрылся/)
})
test('meet: the time on the second belt is the same from every place', () => {
  assert.equal(meet.outcome(q, early(q)).second, meet.outcome(q, late(q)).second)
})
test('meet: the speed that has to be measured is not given', () => {
  const values = givenValues(meet, { v: 1.3, L: 6, u: 2, T: 8 })
  assert.ok(Object.values(values).every(({ value }) => value !== 1.3))
})
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ${b}`)
test('meet: the wrong results that the page names are off by the time on the second belt, once or twice', () => {
  for (const night of nightsOf(meet, 200)) {
    const second = night.L / night.u
    near(meet.outcome(night, meet.wrong.secondForgotten(night)).late, second)
    near(meet.outcome(night, meet.wrong.timesAdded(night)).late, 2 * second)
  }
})
test('meet: an early miss does not tell the time on a single belt', () => {
  const night = { v: 1.4, L: 7.5, u: 2.5, T: 8 }
  assert.match(plain(whyOf(page, meet, night, 4.2)), /Весь путь занял 6 с\./)
  assert.doesNotMatch(plain(whyOf(page, meet, night, 4.2)), /(?<![\d,])[35] с(?!\p{L})/u)
})
