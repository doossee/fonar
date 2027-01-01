import { read } from '../sum.js'
import { bring, givenValues, nearest, winners } from '../tasks/draw.js'

// A player who understands nothing and copies the lines of the example, with the numbers of tonight in the places of its own.
// Every way to put them there is tried, also with the wrong units, and every line may be taken for the answer.
const MOST_WAYS = 20000
const SCREENED = 40, FOLLOWED = 30
const plain = (values) => Object.fromEntries(Object.entries(values).map(([key, { value }]) => [key, { value, unit: {} }]))

function waysOf(slots, keys) {
  let ways = [{}]
  for (const slot of slots) ways = ways.flatMap((way) => keys.filter((key) => !Object.values(way).includes(key)).map((key) => ({ ...way, [slot]: key })))
  return ways
}
const slotsOf = ({ steps }) => [...new Set(steps.flatMap(({ sum }) => [...sum.matchAll(/\{([^\d{}]\w*)\}/g)].map(([, key]) => key)))]
// Units are left out here, so no line is refused.
function copied(example, tonight, way) {
  const values = Object.fromEntries(Object.entries(way).map(([slot, key]) => [slot, tonight[key]])), lines = []
  example.steps.forEach(({ sum }, i) => {
    const { value, trouble } = read(sum, values)
    values[i + 1] = { value: trouble ? NaN : value, unit: {} }
    lines.push(trouble ? NaN : value)
  })
  return lines
}

// How often the best copyist wins, as a share of the nights, and how this one puts the numbers.
export function copyist(task, example, nights) {
  const rows = nights.map((q) => ({ q, tonight: plain(givenValues(task, q)), wins: new Set(winners(task, q)) }))
  // A constant of the example keeps its place: everybody knows g when it stands there.
  const keys = Object.keys(rows[0].tonight), slots = slotsOf(example), fixed = slots.filter((slot) => keys.includes(slot) && task.given.find(({ key }) => key === slot).how === 'constant')
  const free = slots.filter((slot) => !fixed.includes(slot)), others = keys.filter((key) => !fixed.includes(key))
  // Where the example knows more numbers than the night has, the lines up to there can still be copied.
  const ways = waysOf(free.slice(0, others.length), others).slice(0, MOST_WAYS).map((way) => ({ ...way, ...Object.fromEntries(fixed.map((key) => [key, key])) }))
  const sharesOf = (way, part) => {
    const counts = example.steps.map(() => 0)
    for (const { q, tonight, wins } of part) copied(example, tonight, way).forEach((value, i) => { if ([nearest, bring].some((to) => wins.has(to(task, q, value)))) counts[i]++ })
    return Math.max(...counts) / part.length
  }
  const screened = ways.map((way) => ({ way, share: sharesOf(way, rows.slice(0, SCREENED)) })).sort((a, b) => b.share - a.share).slice(0, FOLLOWED)
  return screened.map(({ way }) => ({ way, share: sharesOf(way, rows) })).reduce((best, one) => (one.share > best.share ? one : best), { share: 0 })
}
