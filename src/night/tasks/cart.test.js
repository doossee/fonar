import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cart as page } from '../pages/cart.js'
import { checkPage, plain, whyOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { BUFFER, cart } from './cart.js'
import { checkTask, nightsOf } from './check.js'
import { nearest, winsAt } from './draw.js'

checkTask(cart, { example: [0.6, 9] })
checkPage(page, cart)

const RIDE = { D: 16, a: 1.2, b: 2 }

test('the method of the cart is shown with its numbers', () => {
  const lines = (q) => stepsOf(cart, q).map(({ line }) => plain(line))
  assert.deepEqual(lines(RIDE), ['2 м/с² : (1,2 м/с² + 2 м/с²) = 0,625', '16 м × 0,625 = 10 м'])
  assert.deepEqual(lines(cart.example), ['3 м/с² : (2 м/с² + 3 м/с²) = 0,6', '15 м × 0,6 = 9 м'])
})
test('the answer that has won at the cart for so long, two parts to one, wins no more', () => {
  for (const q of [...cart.first, ...nightsOf(cart, 3000)]) assert.ok(!winsAt(cart, q, nearest(cart, q, (q.D * 2) / 3)))
})
test('a wagon that passes the hook is stopped by the buffer', () => {
  assert.deepEqual(cart.outcome(RIDE, 12), { at: 16 + BUFFER, law: 12 * 1.6, buffer: true })
  assert.ok(Math.abs(cart.outcome(RIDE, 8.2).at - 13.12) < 1e-9)
})
test('the words about a lost ride say which way it went wrong', () => {
  assert.match(whyOf(page, cart, RIDE, 8.2), /встала на 13,12 м.*слишком рано/)
  assert.match(whyOf(page, cart, RIDE, 10.2), /встала на 16,32 м.*слишком поздно/)
  assert.match(whyOf(page, cart, RIDE, 12), /остановил упор.*слишком поздно/)
})
test('parts of the way that are mixed up miss by the factor that the page names', () => {
  for (const q of nightsOf(cart, 200)) assert.ok(Math.abs(cart.outcome(q, cart.wrong.upsideDown(q)).law / q.D - q.a / q.b) < 1e-9)
})
