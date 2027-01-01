import { allValues, exact, fill, rounded, winners } from '../tasks/draw.js'
import { read, written, writtenLine } from '../sum.js'

// What the pages of the places with a calculation are made of. A sheet is a list of pieces: ['p', text], ['head', text],
// ['rule', text] for a formula, ['terms', [[name, letter, unit, words]]], ['steps', [{ name, line }]], ['sketch', name]
// and ['own', lines of the slate].
export const metres = (value, digits = 2) => written({ value, unit: { m: 1 }, digits })
export const plain = (value) => written({ value: rounded(value) })
const near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.abs(b)
export const signOf = (value) => (near(value, rounded(value)) ? '=' : '≈')
// A setting with the unit of its dial.
export const settingOf = ({ dial }, set) => written({ value: set, unit: dial.unit, digits: 2 })

// The taught method with the numbers of a night in it, every result rounded to three digits.
export function stepsOf(task, q) {
  const values = allValues(task, q)
  return task.method(q, rounded).map(({ name, sum, value, unit }) => ({
    name, line: `${fill(sum, values, written)} ${signOf(read(sum, values).value)} ${written({ value, unit })}`,
  }))
}
// The same as the slate writes it, which keeps all digits from line to line: so the own lines of a lost night can be held against it.
export function slateSteps(task, q) {
  const values = allValues(task, q, exact)
  return task.method(q, exact).map(({ name, sum, value, unit }) => ({ name, line: writtenLine({ sum: fill(sum, values, written), value, unit }) }))
}
function rangeOf(task, q, any) {
  const all = winners(task, q)
  return all.length > 1 ? ` ${any} от ${settingOf(task, all[0])} до ${settingOf(task, all.at(-1))}.` : ''
}
// So many nights have to be lost before the notebook calculates one: till then it only tells what the setting has led to.
export const TELLS_AFTER = 3
const LEFT = { 1: 'следующего промаха', 2: 'ещё двух промахов' }
// The lost night of a place, all in whole sentences. `why` tells what has come of the setting and holds nothing that had to be
// calculated, `wanted` says what should have come, `any` begins the sentence about the settings that would have won.
export const pastSheet = (task, { q, slate, misses }, { given, happened, why, wanted, needed, check, any = 'Подходило любое место' }) => [
  ['head', 'Что было'], ['p', given], ['p', happened], ['p', why],
  ...(misses < TELLS_AFTER ? [
    ['own', slate],
    ['p', `${slate.length ? 'Найди, на каком шаге расчёт разошёлся с тем, что случилось. ' : ''}Полный расчёт появится здесь после ${LEFT[TELLS_AFTER - misses] ?? 'трёх промахов'}.`],
    ['p', 'Сегодня числа другие.'],
  ] : [
    ['head', 'Как считать'], ['steps', slateSteps(task, q)], ['p', `${wanted ? `${wanted} ` : ''}${needed}${rangeOf(task, q, any)}`],
    ['head', 'Проверка'], ['p', check],
    ['own', slate, true],
    ['p', 'Сегодня числа другие. Способ тот же.'],
  ]),
]

// The example of a page asks another question than the machine, so its lines do not lead to the setting by other numbers.
// `given` is { key: { name, value, unit } }, a step is { name, sum } with `{key}` for a given number and `{1}` for the first step.
export function workOut({ given, steps }) {
  const values = { ...given }
  return steps.map(({ name, sum }, i) => {
    const { value, unit, trouble } = read(sum, values)
    if (trouble) throw new Error(`${sum}: ${trouble}`)
    values[i + 1] = { value: rounded(value), unit }
    return { name, line: `${fill(sum, values, written)} ${signOf(value)} ${written(values[i + 1])}` }
  })
}
