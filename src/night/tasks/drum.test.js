import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, whyOf } from '../pages/check.js'
import { drum as page } from '../pages/drum.js'
import { LIMITS, bestRule, checkTask, nightsOf, shareOf } from './check.js'
import { drum } from './drum.js'

checkTask(drum, { example: [1.96, 1.4, 84, 1.6, 52.5, 20] })
checkPage(page, drum)

test('equal masses only change their speeds, and a drum of three times the child stops', () => {
  assert.deepEqual(drum.outcome({ h: 1, own: 35 }, 0), { times: 1, left: -1, rise: 1 })
  assert.deepEqual(drum.outcome({ h: 1, own: 35 }, 70), { times: 2, left: 0, rise: 4 })
  assert.match(whyOf(page, drum, { h: 1.2, own: 40 }, 0), /слишком лёгким/)
  assert.match(whyOf(page, drum, { h: 1.2, own: 40 }, 126), /слишком тяжёлым/)
})
test('neither a mass that only falls with the height nor the last night brought over to tonight wins often', () => {
  const nights = nightsOf(drum, 6000), { share, constant } = bestRule(drum, nights, ({ h, own }, c) => c / h - own, 60, 250)
  assert.ok(share <= LIMITS.rule, `${constant} : h wins ${share}`)
  const scaled = shareOf(drum, nights, ({ h, own }, last, right) => ((right + last.own) * last.h) / h - own)
  assert.ok(scaled <= LIMITS.scaled, `${scaled}`)
})
