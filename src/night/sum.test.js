import test from 'node:test'
import assert from 'node:assert/strict'
import { read, sameUnit, troubleWords, written, writtenLine } from './sum.js'

const M = { m: 1 }, S = { s: 1 }, A = { m: 1, s: -2 }
const shown = (line, values) => {
  const result = read(line, values)
  return result.trouble ? result.trouble : written(result).replace(/\u00a0/g, ' ')
}
const whyOf = (line) => read(line).why

test('the method of the cart keeps its units', () => {
  assert.equal(shown('2 м/с² : (1,2 м/с² + 2 м/с²)'), '0,625')
  assert.equal(shown('16 м × 0,625'), '10 м')
  assert.equal(shown('{D} × {b} : ({a} + {b})', { D: { value: 16, unit: M }, a: { value: 1.2, unit: A }, b: { value: 2, unit: A } }), '10 м')
  assert.equal(shown('16 м : (1,2 м/с² + 2 м/с²)'), '5 с²')
})
test('the method of the drop keeps its units', () => {
  assert.equal(shown('5 м : 2 с'), '2,5 м/с')
  assert.equal(shown('2 × 2,4 м : 9,8 м/с²'), '0,4898 с²')
  assert.equal(shown('√(0,49 с²)'), '0,7 с')
  assert.equal(shown('3 м/с × 0,7 с'), '2,1 м')
})
test('an earlier result keeps its full precision', () => {
  const third = read('1 м : 3')
  assert.equal(written(third), '0,3333\u00a0м')
  assert.equal(read('{0} × 3', [third]).value, 1)
})
test('signs go in their usual order', () => {
  assert.equal(shown('2 + 3 × 4'), '14')
  assert.equal(shown('12 : 2 × 3'), '18')
  assert.equal(shown('10 − 2 − 3'), '5')
  assert.equal(shown('(2 + 3) × (4 − 1)'), '15')
  assert.equal(shown('−3²'), '−9')
  assert.equal(shown('(−3)²'), '9')
  assert.equal(shown('√3² + √(16)'), '7')
  assert.equal(shown('2 × π'), '6,283')
})
test('a square of a known value squares its unit, a unit with a square stays as it is', () => {
  assert.equal(shown('{0}²', [{ value: 3, unit: M }]), '9 м²')
  assert.equal(shown('3 м²'), '3 м²')
})
test('keys of a computer and marks of the page setting are read too', () => {
  assert.equal(shown('1.5*4/3-1'), '1')
  assert.equal(shown('6\u00a0м/\u2060с × 2\u00a0с'), '12 м')
  assert.equal(shown('16 м/4'), '4 м')
})
test('different units do not add up', () => {
  assert.deepEqual(read('2 м + 3 с'), { trouble: 'units', sign: '+', left: M, right: S })
  assert.equal(troubleWords(read('2 м + 3 с')), 'Метры и секунды не складываются.')
  assert.equal(troubleWords(read('2,4 м − 3 м/с')), 'Вычитать можно только одинаковые единицы, а здесь метры и метры в секунду.')
  assert.equal(troubleWords(read('2 м + 3')), 'Метры и число без единиц не складываются.')
})
test('zero and roots below zero are refused', () => {
  assert.equal(shown('1 : 0'), 'zero')
  assert.equal(shown('1 : (3 − 1,2 − 1,8)'), 'zero')
  assert.equal(shown('√(2 − 3)'), 'root')
  assert.equal(shown('0 : 5'), '0')
})
test('a number without room is refused', () => {
  assert.equal(shown('9999999999²'), 'size')
  assert.equal(shown(`1${'0'.repeat(400)}`), 'size')
  assert.equal(shown(`1${'0'.repeat(400)} − 1${'0'.repeat(400)}`), 'size')
  assert.equal(shown('1 : 9999999999 : 9999999'), 'size')
})
test('a broken line says what is missing', () => {
  const lines = {
    '': 'empty', '2 +': 'end', '2 + × 3': 'signs', '5 − − 3': 'signs', '2 3': 'sign', '2 (3)': 'sign', '(2 3)': 'sign', '(2 + 3': 'open',
    '2 + 3)': 'extra', '()': 'number', '(2 +) 3': 'number', '1,2,3': 'comma', '2 × м': 'strange', '{x}': 'strange', '5 мм': 'strange',
  }
  for (const [line, why] of Object.entries(lines)) assert.equal(whyOf(line), why, line)
})
test('every trouble has words, and no line throws', () => {
  const signs = ['2', '3,5', ',', '+', '−', '×', ':', '²', '√', '(', ')', 'π', ' м', ' с', '{0}', '0'], values = [{ value: 2, unit: A }]
  let seed = 7
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647
  for (let i = 0; i < 20000; i++) {
    const line = Array.from({ length: 1 + Math.floor(random() * 9) }, () => signs[Math.floor(random() * signs.length)]).join('')
    const result = read(line, values)
    if (result.trouble) assert.ok(troubleWords(result), line)
    else assert.ok(Number.isFinite(result.value) && written(result), line)
  }
})
test('numbers are written short, with a comma and a unit', () => {
  const cases = [[13.4567, '13,46'], [0.489796, '0,4898'], [123456.7, '123457'], [999.96, '1000'], [100, '100'], [-2.5, '−2,5'], [0, '0']]
  for (const [value, text] of cases) assert.equal(written({ value }), text)
  assert.equal(written({ value: 18, unit: M, digits: 1 }), '18\u00a0м')
  assert.equal(written({ value: 5, unit: { kg: 1, m: 1, s: -1 } }), '5\u00a0кг·м/с')
  assert.equal(written({ value: 2, unit: { m: 0.5 } }), '2\u00a0√м')
  assert.equal(written({ value: 2, unit: { s: -1 } }), '2 ×\u00a01/с')
})
test('a force is read and written in newtons', () => {
  assert.equal(shown('35 кг × 9,8 м/с²'), '343 Н')
  assert.equal(shown('1960 Н/м × 0,35 м'), '686 Н')
  assert.equal(shown('98 Н : 0,1 м'), '980 Н/м')
  assert.equal(shown('490 Н : 9,8 м/с²'), '50 кг')
  assert.equal(shown('180 Н × 0,75 с'), '135 кг·м/с')
  assert.equal(shown('3 кг·м/с² + 2 Н'), '5 Н')
  assert.equal(troubleWords(read('5 Н − 2 кг')), 'Вычитать можно только одинаковые единицы, а здесь ньютоны и килограммы.')
})
test('a finished line tells an exact result from a rounded one', () => {
  assert.equal(writtenLine({ sum: '2 : 4', value: 0.5, unit: {} }), '2 : 4 = 0,5')
  assert.equal(writtenLine({ sum: '2 : 3', value: 2 / 3, unit: {} }), '2 : 3 ≈ 0,6667')
})
test('a missing unit and an empty one are the same', () => {
  assert.ok(sameUnit(null, {}) && sameUnit({ m: 0 }, undefined) && !sameUnit(M, {}))
})
