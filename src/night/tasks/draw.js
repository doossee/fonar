// Numbers that look random and are the same again for the same words.
export function randomFrom(words) {
  let state = 2166136261
  for (const letter of words) state = Math.imul(state ^ letter.codePointAt(0), 16777619)
  const next = () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const below = (n) => Math.floor(next() * n)
  return { below, pick: (list) => list[below(list.length)], from: (a, b, step) => clean(a + step * below(Math.round((b - a) / step) + 1)) }
}
// 0.1 + 0.2 is 0.3 here.
const clean = (value) => +value.toFixed(4)

export const exact = (value) => value
// To three digits, as the page asks, or cut off after three digits, as a hurried hand does.
export const rounded = (value) => +value.toPrecision(3)
export const cut = (value) => {
  if (value === 0) return 0
  const unit = 10 ** (Math.floor(Math.log10(Math.abs(value))) - 2)
  return +(Math.trunc(value / unit + Math.sign(value) * 1e-9) * unit).toPrecision(3)
}

// Every setting of the dial of a place, from its lower end to the upper one.
export function settings({ dial }, q) {
  const count = Math.round((dial.to(q) - dial.from) / dial.step) + 1
  return Array.from({ length: count }, (_, i) => clean(dial.from + i * dial.step))
}
// The setting next to a calculated number, or null if it lies beyond the ends.
export function nearest({ dial }, q, value) {
  if (!(value >= dial.from - dial.step / 2 && value <= dial.to(q) + dial.step / 2)) return null
  const last = Math.round((dial.to(q) - dial.from) / dial.step)
  return clean(dial.from + dial.step * Math.min(last, Math.max(0, Math.round((value - dial.from) / dial.step + 1e-9))))
}
// The setting to take for a calculated number: the next one, or with `round: 'down'` the one below it.
export function bring(task, q, value) {
  if (task.round !== 'down') return nearest(task, q, value)
  const { from, step } = task.dial
  return nearest(task, q, from + step * Math.floor((value - from) / step + 1e-6))
}
// Whoever names no `second` setting is taken to have the right one, so `outcome` has it as its default.
export const winsAt = (task, q, set, second) => set !== null && task.wins(q, task.outcome(q, set, second))
export const winners = (task, q) => settings(task, q).filter((set) => winsAt(task, q, set))
export const answer = (task, q, round = rounded) => bring(task, q, task.method(q, round).at(-1).value)
// Where the second dial has to stand, or undefined where a place has one dial only.
export const rightSecond = (task, q) => task.second && settings({ dial: task.second }, q).find((second) => winsAt(task, q, answer(task, q), second))

// Numbers of a size that the machine can be drawn with: a damaged store may hold any. `sizes` widens the usual bounds of a number.
const USUAL = [0.1, 100]
export const isSound = ({ example, sizes }, q) => Object.keys(example).every((key) => {
  const [least, most] = sizes?.[key] ?? USUAL
  return q[key] >= least && q[key] <= most
})

// Whether a measured value has been measured: `known` is true for all of them, or { key: true } for some.
export const isMeasured = (known, key) => known === true || Boolean(known?.[key])
// What stands in «Дано», with units: the values that `{D}` or `{g}` mean in a line of the method.
export const givenValues = (task, q) => Object.fromEntries(
  task.given.map(({ key, unit, of = () => q[key] }) => [key, { value: clean(of(q)), unit }]))
// The same with the results of the method: `{1}` is its first line.
export const allValues = (task, q, round = rounded) => ({
  ...givenValues(task, q),
  ...Object.fromEntries(task.method(q, round).map(({ value, unit }, i) => [i + 1, { value, unit }])),
})
// A line of the method with its numbers in it: `write` makes a text of `{ value, unit }`.
export const fill = (sum, values, write) => sum.replace(/\{(\w+)\}/g, (_, key) => write(values[key]))

const MOST_WINNERS = 5
// A range without fair nights must not hang the game or its tests.
const MOST_DRAWS = 20000
export const same = (p, q) => Boolean(p && q) && Object.keys(p).every((key) => p[key] === q[key])
// Whoever calculates 603 and has only even numbers may take 602 as well as 604: both have to win.
export function isTieFair(task, q) {
  if (task.round) return true
  const { from, step } = task.dial, notches = (task.method(q, rounded).at(-1).value - from) / step, low = Math.floor(notches + 1e-6)
  return Math.abs(notches - low - 0.5) > 1e-6 || [low, low + 1].every((notch) => winsAt(task, q, clean(from + notch * step)))
}
// A night that calculation wins, and neither a wrong idea nor a number copied from a tag or from the example of the page.
export function fair(task, q) {
  if (task.allowed && !task.allowed(q)) return false
  if (![exact, rounded, cut].every((round) => winsAt(task, q, answer(task, q, round))) || !isTieFair(task, q)) return false
  const ideas = [...Object.values(task.wrong).map((idea) => idea(q)), ...Object.values(givenValues(task, q)).map(({ value }) => value), answer(task, task.example)]
  if (ideas.some((value) => [nearest, bring].some((to) => winsAt(task, q, to(task, q, value))))) return false
  return winners(task, q).length <= MOST_WINNERS
}

// Night 0 comes from the chosen ones with short numbers, all others are drawn. `previous` are the numbers that must not come twice in a row;
// a task with `differs(q, previous)` asks for more than that.
export function night(task, seed, n, previous = null) {
  const random = randomFrom(`${seed}/${task.id}/${n}`)
  if (n === 0) return { ...task.first[random.below(task.first.length)] }
  for (let draws = 0; draws < MOST_DRAWS; draws++) {
    const q = task.draw(random)
    if (fair(task, q) && !same(q, task.example) && !same(q, previous) && !(previous && task.differs?.(q, previous) === false)) return q
  }
  throw new Error(`${task.id}: no fair night in ${MOST_DRAWS} draws`)
}
