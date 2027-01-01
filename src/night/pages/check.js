import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answer, night, rounded, settings, winners } from '../tasks/draw.js'
import { read, sameUnit } from '../sum.js'
import { copyist } from './copying.js'
import { slateSteps, stepsOf, TELLS_AFTER, workOut } from './parts.js'
import { NEWS } from './signs.js'

// What the page of every place with a calculation has to pass. A new place calls `checkPage(page, task)` in its test file.
const HEADS = ['Что есть что', 'Опыт', 'Почему', 'Пример с другим вопросом', 'Проверь себя', 'У машины']
// Letters in a sheet, without its calculated lines: no page is longer than that of the cart.
const LONGEST = 4000
const LOST_NIGHTS = 300
// No way to copy the example line by line, with the numbers of tonight in it, may win more often than a fraction of a given number does.
const COPIED = 0.13, COPIED_NIGHTS = 400
// A number of the calculation may stand in the words after an early miss by chance, but not as a rule.
const BY_CHANCE = 0.25

export const flat = (value) => (typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(flat) : [])
export const plain = (text) => text.replace(/[\u00a0\u2060]/g, ' ')
const numbersIn = (texts) => texts.flatMap((text) => text.match(/\d+(,\d+)?/g) ?? []).map((n) => Number(n.replace(',', '.')))
const holds = (text, number) => new RegExp(`(?<![\\d,])${String(number).replace('.', ',')}(?![\\d]|,\\d)`).test(text)
export const wordsOf = (sheet) => sheet.filter(([kind]) => kind === 'p').map(([, text]) => plain(text))
// A pull as the world and the store hand it to a page. Without a `second` setting it is the right one.
export const pulled = (task, q, set, slate = [], misses = TELLS_AFTER) => ({ q, set, outcome: task.outcome(q, set), slate, misses })
const lawAt = (page, task, q) => page.law({ tasks: { [task.id]: pulled(task, q, answer(task, q)) } })

// Every «3 × 2 = 6» in the texts, with units or without, as its parts.
export const sumsIn = (texts) => texts.map(plain)
  .flatMap((text) => text.match(/(?<![\p{L}²] [×:+−=] |[\d,])[\d√(](?:[\d :×+−()²√π=≈]|,(?=\d)|(?:кг·м(?:\/с)?|Н·м|м²\/с²|м\/с|Н\/м|кг|[мсН])(?!\p{L}))*/gu) ?? [])
  .map((line) => line.trimEnd().split(/ [=≈] /)).filter((parts) => parts.length > 1)
export function assertTrue(lines, tolerance = 0.001) {
  for (const parts of lines) {
    const [first, ...rest] = parts.map((text) => read(text))
    for (const { trouble, value, unit } of rest) {
      assert.ok(!first.trouble && !trouble && Math.abs(value - first.value) <= tolerance * Math.abs(value) && sameUnit(unit, first.unit), parts.join(' = '))
    }
  }
}
export function assertManner(texts) {
  for (const text of texts) {
    assert.doesNotMatch(text, /[—–]/)
    assert.doesNotMatch(text, /(?<!\p{L})ты (?:не )?\p{L}+л[аи]?(?!\p{L})/iu, text)
  }
}
function assertWhole(texts) {
  for (const text of texts) {
    assert.ok(text.trim(), 'an empty text')
    assert.doesNotMatch(text, /NaN|undefined|null|Infinity|\[object|[{}]|[-−]\d/, text)
  }
}

export function checkPage(page, task) {
  const { id, first, example, dial } = task, drawn = (count) => [...first, ...Array.from({ length: count }, (_, n) => night(task, 5, n + 1))]
  const missesOf = (q) => {
    const wins = winners(task, q)
    return settings(task, q).filter((set) => !wins.includes(set))
  }
  // From the shortest miss to the longest, a few for every night and others for the next one.
  const lost = drawn(LOST_NIGHTS).flatMap((q, n) => missesOf(q).filter((_, i, all) => i === 0 || i === all.length - 1 || i % 23 === n % 23).map((set) => ({ q, set })))

  test(`${id}: the page has a task, four hints and all its parts`, () => {
    const { title, sheet, hints } = page
    assert.ok(page.task && title)
    assert.equal(hints.length, 4)
    // The third hint asks for what has to be found next, and leaves the calculation to the player.
    assert.match(hints[2], /\?/)
    for (const head of HEADS) assert.ok(sheet.some(([kind, text]) => kind === 'head' && text.startsWith(head)), head)
    assert.ok(sheet.some(([kind]) => kind === 'sketch'), 'a sketch')
  })
  test(`${id}: the page is not longer than a page should be`, () => {
    const letters = page.sheet.filter(([kind]) => !['steps', 'sketch'].includes(kind)).flatMap(flat).join('').length
    assert.ok(letters <= LONGEST, `${letters} letters`)
  })
  test(`${id}: neither the task nor a hint nor the words after a lost night hold a setting that wins`, () => {
    const numbers = numbersIn([page.task, NEWS, ...page.hints])
    for (const q of drawn(1000)) for (const n of numbers) assert.ok(!winners(task, q).includes(n), `${n} ${JSON.stringify(q)}`)
  })
  test(`${id}: the example of rounding to a notch is right and never wins`, () => {
    const text = wordsOf(page.sheet).find((words) => words.includes('на доске вышло'))
    assert.ok(text, 'a sentence «если на доске вышло, например, …»')
    const [out, notch] = numbersIn([text.slice(text.indexOf('на доске вышло'))]), notches = (out - dial.from) / dial.step
    const right = dial.from + dial.step * (task.round === 'down' ? Math.floor(notches) : Math.round(notches))
    assert.ok(Math.abs(right - notch) < 1e-9 && out !== notch, text)
    for (const q of drawn(1000)) for (const n of numbersIn([text])) assert.ok(!winners(task, q).includes(n), `${n} ${JSON.stringify(q)}`)
  })
  test(`${id}: the example of the page is the same on every night and is worked out`, () => {
    assert.ok(Array.isArray(page.sheet))
    const shown = page.sheet.filter(([kind]) => kind === 'steps')
    assert.deepEqual(shown, [['steps', workOut(page.example)]])
    assertTrue(shown[0][1].map(({ line }) => plain(line).split(/ [=≈] /)), 0.0051)
  })
  test(`${id}: whoever copies the example line by line wins too seldom to pay`, () => {
    const { share, way } = copyist(task, page.example, drawn(COPIED_NIGHTS).slice(first.length))
    assert.ok(share <= COPIED, `${share} ${JSON.stringify(way)}`)
  })
  test(`${id}: every line that is shown can be put on the slate as it stands and gives the value beside it, with its unit`, () => {
    for (const q of [example, ...drawn(200)]) for (const { line } of stepsOf(task, q)) {
      const [, sum, sign, result] = line.match(/^(.*) ([=≈]) (.*)$/), left = read(sum), right = read(result)
      assert.ok(!left.trouble && !right.trouble, line)
      assert.ok(sameUnit(left.unit, right.unit), line)
      assert.equal(rounded(left.value), right.value, line)
      assert.equal(sign === '=', Math.abs(left.value - right.value) < 1e-9 * Math.abs(right.value), line)
    }
  })
  test(`${id}: the lines after a lost night are those that the slate writes, give or take the last digit`, () => {
    for (const q of drawn(200)) for (const { line } of slateSteps(task, q)) {
      const [, sum, result] = line.match(/^(.*) [=≈] (.*)$/), left = read(sum), right = read(result)
      assert.ok(!left.trouble && !right.trouble && sameUnit(left.unit, right.unit), line)
      // In a difference the rounding of the larger numbers counts.
      assert.ok(Math.abs(left.value - right.value) <= 0.002 * Math.max(...numbersIn([line])), line)
    }
  })
  test(`${id}: every calculation written in the page is true`, () => {
    const lines = sumsIn(flat(page.sheet.filter(([kind]) => kind !== 'steps')))
    assert.ok(lines.length > 3, `${lines.length} calculations`)
    assertTrue(lines)
  })
  test(`${id}: a lost night is told with its own numbers, the method and the setting that was needed`, () => {
    const slate = [{ sum: '2 × 2', value: 4, unit: {} }]
    for (const { q, set } of lost) {
      const sheet = page.past(pulled(task, q, set, slate)), words = wordsOf(sheet)
      assert.ok(holds(words[1], set), `${set}: ${words[1]}`)
      assert.ok(words.some((text) => /нуж(ен|на|но|ны)(?!\p{L})/u.test(text) && holds(text, answer(task, q))), words.join('\n'))
      assert.deepEqual(sheet.find(([kind]) => kind === 'steps')[1], slateSteps(task, q))
      assert.equal(sheet.find(([kind]) => kind === 'own')[1], slate)
      assert.match(words.at(-1), /Сегодня числа другие/)
      assertWhole(flat(sheet))
    }
  })
  test(`${id}: until the third miss the notebook tells what has happened and keeps the calculation back`, () => {
    const slate = [{ sum: '2 × 2', value: 4, unit: {} }], told = task.method(example, rounded).map(() => 0)
    for (const { q, set } of lost) for (let misses = 0; misses < TELLS_AFTER; misses++) {
      const sheet = page.past(pulled(task, q, set, slate, misses)), words = wordsOf(sheet)
      assert.ok(!sheet.some(([kind]) => kind === 'steps'))
      assert.equal(sheet.find(([kind]) => kind === 'own')[1], slate)
      assert.ok(holds(words[1], set), `${set}: ${words[1]}`)
      assert.match(words.at(-2), /Полный расчёт появится/)
      assertWhole(flat(sheet))
      if (!misses) task.method(q, rounded).forEach(({ value }, i) => { told[i] += holds(words.slice(1, 3).join(' '), value) })
    }
    told.forEach((count, i) => assert.ok(count <= BY_CHANCE * lost.length, `${task.method(example, rounded)[i].name}: ${count} of ${lost.length}`))
  })
  test(`${id}: every calculation in a lost night is true to three digits`, () => {
    for (const { q, set } of lost) assertTrue(sumsIn(flat(page.past(pulled(task, q, set)))), 0.0051)
  })
  test(`${id}: the law is whole on every night and holds no calculation`, () => {
    for (const q of drawn(LOST_NIGHTS)) {
      const law = lawAt(page, task, q)
      assertWhole(['title', 'text', 'formula', 'note'].map((part) => law[part]))
      // The law of a solved place can be opened at every later one: a calculation in it could be copied there.
      assert.deepEqual(sumsIn([law.formula]), [])
    }
  })
  test(`${id}: no text guesses the gender of the player or holds a long dash`, () => {
    assertManner([...flat(page), ...flat(lawAt(page, task, first[0])), ...lost.slice(0, 60).flatMap(({ q, set }) => flat(page.past(pulled(task, q, set))))])
  })
}
// What the notebook says of one lost night: what has happened, and why.
export const whyOf = (page, task, q, set) => wordsOf(page.past(pulled(task, q, set))).slice(1, 3).join(' ')
