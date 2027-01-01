import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { allValues, answer, bring, cut, exact, fair, fill, givenValues, isSound, nearest, night, rounded, settings, winners, winsAt } from './draw.js'
import { read, sameUnit, written } from '../sum.js'

// What every place with a calculation has to pass. A new place calls `checkTask(task, options)` in a test file of its own.

// Every guesser below is taken to know the `second` setting already, where there is one.
// `rule` is for half of a law with the best of all constants in it, `scaled` for the last night's answer brought over to tonight.
export const LIMITS = { blind: 0.05, fixed: 0.12, fraction: 0.13, halving: 0.08, lastMiss: 0.08, feel: 0.13, feelWithIrons: 0.12, rule: 0.25, scaled: 0.2 }
const LEAST_FIRST_NIGHTS = 40

export function nightsOf(task, count, seed = 11) {
  const all = []
  for (let n = 1; n <= count; n++) all.push(night(task, seed, n, all.at(-1)))
  return all
}
const mean = (list, share) => list.reduce((sum, item) => sum + share(item), 0) / list.length
const clamp = (list, value) => Math.min(list.at(-1), Math.max(list[0], value))
const middle = (list) => (list[0] + list.at(-1)) / 2
const rowsOf = (task, nights) => nights.map((q) => ({ q, all: settings(task, q), wins: winners(task, q) }))

// The setting that wins most often if it never changes.
function bestFixed(rows) {
  const wins = new Map()
  for (const row of rows) for (const set of row.wins) wins.set(set, (wins.get(set) ?? 0) + 1)
  const [set, count] = [...wins].reduce((best, one) => (one[1] > best[1] ? one : best), [null, 0])
  return { set, share: count / rows.length }
}
// The fraction of a number in «Дано» that wins most often. No fraction is left out: every setting that wins is won by a stretch
// of fractions, and the most stretches that lie over each other are counted.
function bestFraction({ dial }, rows, valueOf) {
  const ends = []
  for (const { q, wins } of rows) for (const set of wins) {
    const value = valueOf(q)
    ends.push([(set - dial.step / 2) / value + 1e-9, 1], [(set + dial.step / 2) / value - 1e-9, -1])
  }
  ends.sort((a, b) => a[0] - b[0])
  let now = 0, most = 0, fraction = null
  for (const [at, step] of ends) {
    now += step
    if (now > most) [most, fraction] = [now, at]
  }
  return { fraction, share: most / rows.length }
}
// Halves the rest after every miss, told each time on which side the right setting was.
function halving(task, rows) {
  let count = 0, low = null, high = null
  for (const { q, all, wins } of rows) {
    if (low === null || high - low < 2 * task.dial.step) [low, high] = [all[0], all.at(-1)]
    const set = nearest(task, q, clamp(all, (low + high) / 2))
    if (wins.includes(set)) {
      count++
      low = null
    } else if (set < middle(wins)) low = set
    else high = set
  }
  return count / rows.length
}
// Sets what would have won the last time.
function lastMiss(task, rows) {
  const count = rows.slice(1).filter(({ q, all, wins }, i) => wins.includes(nearest(task, q, clamp(all, middle(rows[i].wins))))).length
  return count / (rows.length - 1)
}
// A hand that comes within a quarter of the right value, but no nearer.
const byFeel = (task, rows) => mean(rows, ({ q, all, wins }) => {
  const right = answer(task, q), zone = all.filter((set) => set >= right * 0.75 - 1e-9 && set <= right * 1.25 + 1e-9)
  return zone.filter((set) => wins.includes(set)).length / zone.length
})
// How often those win who do not calculate, as shares of the nights.
export function guesses(task, nights) {
  const rows = rowsOf(task, nights)
  return {
    blind: mean(rows, ({ all, wins }) => wins.length / all.length),
    fixed: bestFixed(rows),
    fractions: Object.fromEntries(Object.keys(givenValues(task, nights[0])).map((key) => [key, bestFraction(task, rows, (q) => givenValues(task, q)[key].value)])),
    halving: halving(task, rows),
    lastMiss: lastMiss(task, rows),
    feel: byFeel(task, rows),
  }
}

// How often a rule wins that somebody could make up instead of the law: `guess(q, last, right)` may look at the numbers of the last night
// and at what would have won there.
export const shareOf = (task, nights, guess) =>
  nights.filter((q, i) => i && winsAt(task, q, nearest(task, q, guess(q, nights[i - 1], answer(task, nights[i - 1]))))).length / (nights.length - 1)
// The same for a rule with one constant in it, `guess(q, c)`, with the one that wins most often. They go up by one part in a hundred.
export function bestRule(task, nights, guess, from, to) {
  let best = { share: 0, constant: null }
  for (let c = from; c <= to; c *= 1.01) {
    const share = shareOf(task, nights, (q) => guess(q, c))
    if (share > best.share) best = { share, constant: c }
  }
  return best
}

// `example` are the results of the method for the example of the page, as they are written there. `nights` may be fewer
// where an outcome takes long to work out.
export function checkTask(task, { example, nights: count = 3000 }) {
  const { id, dial, first } = task, nights = nightsOf(task, count), every = [...first, ...nights], some = [...first, ...nights.slice(0, 300)]
  const told = (q) => `${id} ${JSON.stringify(q)}`, atMost = (share, limit, words = '') => assert.ok(share <= limit, `${words} ${share} > ${limit}`)
  const guessed = guesses(task, nights)

  test(`${id}: the method wins on every night, exactly, rounded and cut to three digits`, () => {
    for (const q of [task.example, ...every]) for (const round of [exact, rounded, cut]) {
      assert.ok(winsAt(task, q, answer(task, q, round)), told(q))
    }
    for (const q of every) assert.ok(fair(task, q), told(q))
  })
  test(`${id}: the slate gets every line of the method with its unit, from the chips and from the written numbers`, () => {
    for (const q of [task.example, ...some]) {
      const values = allValues(task, q)
      for (const { sum, value, unit } of task.method(q, rounded)) for (const line of [read(sum, values), read(fill(sum, values, written))]) {
        assert.ok(!line.trouble, `${sum} ${line.trouble}`)
        assert.equal(rounded(line.value), value, sum)
        assert.ok(sameUnit(line.unit, unit), sum)
      }
    }
  })
  test(`${id}: the slate wins as well when it keeps all digits from line to line`, () => {
    for (const q of some) {
      const values = { ...givenValues(task, q) }, steps = task.method(q, exact)
      steps.forEach(({ sum }, i) => { values[i + 1] = read(sum, values) })
      assert.ok(winsAt(task, q, bring(task, q, values[steps.length].value)), told(q))
    }
  })
  test(`${id}: only the last line of the method is the answer, and it has the unit of the dial`, () => {
    const steps = task.method(task.example, rounded)
    assert.deepEqual(steps.filter((step) => step.answer), [steps.at(-1)])
    assert.ok(sameUnit(steps.at(-1).unit, dial.unit))
  })
  test(`${id}: neither a wrong idea nor a number that stands at the place wins, nor the answer of the page's example`, () => {
    for (const q of every) {
      const values = Object.entries(givenValues(task, q)).map(([key, { value }]) => [key, value]), ideas = Object.entries(task.wrong).map(([name, idea]) => [name, idea(q)])
      for (const [name, value] of [...ideas, ...values, ['example', answer(task, task.example)]]) {
        for (const to of [nearest, bring]) assert.ok(!winsAt(task, q, to(task, q, value)), `${name} ${told(q)}`)
      }
    }
  })
  test(`${id}: the example of the page comes out as it is written there, and no wrong idea or given number does`, () => {
    const q = task.example, right = answer(task, q)
    assert.deepEqual(task.method(q, rounded).map(({ value }) => value), example)
    for (const [name, idea] of Object.entries(task.wrong)) assert.ok(!winsAt(task, q, nearest(task, q, idea(q))), name)
    for (const [key, { value }] of Object.entries(givenValues(task, q))) assert.notEqual(value, right, key)
    for (const other of every) assert.notDeepEqual(other, q)
  })
  test(`${id}: a given number is painted with one digit after the comma, or as many as its \`digits\` say`, () => {
    for (const q of nights) {
      const values = givenValues(task, q)
      for (const { key, digits = 1 } of task.given) assert.equal(values[key].value, +values[key].value.toFixed(digits), `${key} ${told(q)}`)
    }
  })
  test(`${id}: every night can be kept in the store`, () => {
    for (const q of [task.example, ...every]) assert.ok(isSound(task, q), `give the task wider \`sizes\`: ${told(q)}`)
  })
  test(`${id}: a night never comes twice in a row, and there are hundreds of them`, () => {
    nights.slice(1).forEach((q, i) => assert.notDeepEqual(q, nights[i]))
    assert.ok(new Set(nights.map((q) => JSON.stringify(q))).size > Math.min(300, count / 3))
    assert.ok(new Set(nights.map((q) => answer(task, q))).size > Math.min(40, settings(task, nights[0]).length / 3))
  })
  test(`${id}: the first nights are many, no two are the same, and no setting wins too many of them`, () => {
    assert.ok(first.length >= LEAST_FIRST_NIGHTS, `${first.length} first nights`)
    first.forEach((q, i) => assert.ok(!first.slice(0, i).some((other) => isDeepStrictEqual(other, q)), `twice: ${told(q)}`))
    const { set, share } = bestFixed(rowsOf(task, first))
    atMost(share, LIMITS.fixed, set)
  })

  test(`${id}: a blind pull wins too seldom to pay`, () => atMost(guessed.blind, LIMITS.blind))
  test(`${id}: the best setting that never changes wins too seldom to pay`, () => atMost(guessed.fixed.share, LIMITS.fixed, guessed.fixed.set))
  test(`${id}: the best fixed fraction of a given number wins too seldom to pay`, () => {
    for (const [key, { fraction, share }] of Object.entries(guessed.fractions)) atMost(share, LIMITS.fraction, `${fraction} of ${key}`)
  })
  test(`${id}: halving the rest after every miss wins too seldom to pay`, () => atMost(guessed.halving, LIMITS.halving))
  test(`${id}: the last miss corrected exactly wins too seldom to pay`, () => atMost(guessed.lastMiss, LIMITS.lastMiss))
  test(`${id}: a hand that is right within a quarter wins too seldom to pay`, () => atMost(guessed.feel, dial.tool === 'irons' ? LIMITS.feelWithIrons : LIMITS.feel))

  if (task.second) test(`${id}: nothing wins with another second setting`, () => {
    for (const q of some) {
      const others = settings({ dial: task.second }, q), wins = others.filter((second) => settings(task, q).some((set) => winsAt(task, q, set, second)))
      assert.equal(wins.length, 1, `${wins} ${told(q)}`)
      assert.notEqual(wins[0], others[0], 'the machine is parked at the right second setting')
    }
  })
}
