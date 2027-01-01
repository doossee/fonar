import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, pulled, whyOf, wordsOf } from '../pages/check.js'
import { winch as page } from '../pages/winch.js'
import { checkTask } from './check.js'
import { winch } from './winch.js'

checkTask(winch, { example: [40, 0.6, 392, 24, 416] })
checkPage(page, winch)

test('the words about a lost ride tell a cabin that stood, came too late and shot past', () => {
  const night = { cabin: 25, h: 2.5, T: 2.5 }
  assert.match(whyOf(page, winch, night, 588), /не тронулась с места/)
  assert.match(whyOf(page, winch, night, 610), /слишком медленно/)
  assert.match(whyOf(page, winch, night, 646), /слишком быстро/)
  assert.match(whyOf(page, winch, night, 1000), /остановил мягкий упор/)
})
test('the force that only holds the cabin is told only with the whole calculation', () => {
  const q = { cabin: 25, h: 2.5, T: 2.5 }, told = (misses) => wordsOf(page.past(pulled(winch, q, 588, [], misses))).join(' ')
  assert.doesNotMatch(told(1), /держать кабину|588 Н.*588 Н/)
  assert.match(told(3), /чтобы держать кабину, нужно 588 Н/)
})
