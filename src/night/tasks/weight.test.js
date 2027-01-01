import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, whyOf } from '../pages/check.js'
import { weight as page } from '../pages/weight.js'
import { checkTask, nightsOf } from './check.js'
import { winsAt } from './draw.js'
import { SCALES, weight } from './weight.js'

checkTask(weight, { example: [686, 490, 50] })
checkPage(page, weight)

const [q] = weight.first
test('weight: too much is as wrong as too little, and the page says which it was', () => {
  assert.ok(!winsAt(weight, q, 0) && !winsAt(weight, q, 126))
  assert.match(whyOf(page, weight, q, 0), /меньше.*Гирь не хватило/)
  assert.match(whyOf(page, weight, q, 126), /больше.*слишком тяжёлыми/)
})
test('weight: even the lightest boulder is too much for the bridge together with the child', () => {
  for (const { k, x } of [...weight.first, ...nightsOf(weight, 1000)]) assert.ok((k * x) / 9.8 + 35 > 90)
})
test('weight: the plate never has to sink deeper than its shaft before the gate opens', () => {
  for (const { F, k } of [...weight.first, ...nightsOf(weight, 1000)]) assert.ok(F / k <= 0.7)
})
test('weight: the scales of the experiment show round numbers', () => {
  for (const { mass, way } of SCALES.irons) assert.ok(Math.abs((mass * 9.8) / SCALES.k - way) < 1e-9)
})
