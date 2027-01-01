import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cart } from './cart.js'
import { answer, bring, cut, fair, isMeasured, isSound, isTieFair, nearest, rightSecond, rounded, settings, winners, winsAt } from './draw.js'
import { drop } from './drop.js'
import { IRONS, hung, ironDial } from './irons.js'

test('three digits are kept as the notebook says', () => {
  assert.deepEqual([13.46, 0.4898, 2.1, 100, 0].map(rounded), [13.5, 0.49, 2.1, 100, 0])
  assert.deepEqual([13.46, 0.4898, 2.1, 100, 0].map(cut), [13.4, 0.489, 2.1, 100, 0])
})
test('a value beyond the ends of the rail or the ruler cannot be set', () => {
  assert.equal(nearest(drop, { h: 2, v: 2 }, 6.2), null)
  assert.equal(nearest(drop, { h: 2, v: 2 }, NaN), null)
  assert.equal(nearest(drop, { h: 2, v: 2 }, 1.775), 1.8)
  assert.equal(nearest(cart, { D: 15, a: 2, b: 3 }, 11.6), 11.6)
})

// A made-up place: the setting has to be near the sum, and the second dial has to stand on 3.
const twoDials = {
  id: 'twoDials', example: { a: 2, b: 3 }, given: [{ key: 'a', unit: {} }, { key: 'b', unit: {} }], wrong: {},
  dial: { tool: 'crank', from: 0, to: () => 5, step: 0.5, unit: {} }, second: { from: 1, to: () => 7, step: 1 },
  method: ({ a, b }, round) => [{ sum: '{a} + {b}', value: round(a + b), unit: {}, answer: true }],
  outcome: (q, set, hour = 3) => ({ set, hour }),
  wins: ({ a, b }, { set, hour }) => Math.abs(set - a - b) < 0.3 && hour === 3,
}
test('a sum just between two notches is fair only if both of them win', () => {
  assert.equal(isTieFair(twoDials, { a: 1.05, b: 2.2 }), true)
  assert.equal(isTieFair({ ...twoDials, wins: ({ a, b }, { set }) => Math.abs(set - a - b) < 0.2 }, { a: 1.05, b: 2.2 }), false)
})
test('a second setting is taken to be right as long as nobody names another', () => {
  const q = { a: 2, b: 3 }
  assert.deepEqual(settings({ dial: twoDials.second }, q), [1, 2, 3, 4, 5, 6, 7])
  assert.deepEqual([winsAt(twoDials, q, 5), winsAt(twoDials, q, 5, 3), winsAt(twoDials, q, 5, 4)], [true, true, false])
  assert.deepEqual(winners(twoDials, q), [5])
  assert.equal(rightSecond(twoDials, q), 3)
})
test('a place that rounds down takes the notch below, but never one below the dial', () => {
  const down = { round: 'down', dial: { from: 2, to: () => 9, step: 0.1 } }
  assert.deepEqual([3.69, 3.6, 2, 9, 9.05, 1.99, 9.2, NaN].map((value) => bring(down, {}, value)), [3.6, 3.6, 2, 9, 9, null, null, null])
})
test('the irons give every even mass up to 126 kg in one way', () => {
  const all = settings({ dial: ironDial }, {})
  assert.equal(all.length, 64)
  for (const set of all) assert.equal(hung(set).reduce((sum, iron) => sum + iron, 0), set)
  assert.deepEqual(hung(126), IRONS)
  assert.deepEqual(hung(50), [2, 16, 32])
})
test('measured values become known together or one by one', () => {
  assert.deepEqual([isMeasured(true, 'v'), isMeasured(false, 'v'), isMeasured(undefined, 'v')], [true, false, false])
  assert.deepEqual([isMeasured({ v: true }, 'v'), isMeasured({ v: true }, 'T')], [true, false])
})
test('a place says itself which numbers are too large or too small for it', () => {
  const task = { example: { F: 700 } }
  assert.equal(isSound(task, { F: 700 }), false)
  assert.equal(isSound({ ...task, sizes: { F: [200, 1200] } }, { F: 700 }), true)
  assert.equal(isSound({ ...task, sizes: { F: [200, 1200] } }, {}), false)
})
