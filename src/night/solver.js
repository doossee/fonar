import { TASKS } from './tasks/index.js'
import { allValues, bring, exact, rightSecond, rounded } from './tasks/draw.js'
import { IRONS } from './tasks/irons.js'
import { read } from './sum.js'
import { AREA, beyond, play, walkTo } from './bot.js'
import { ironAt } from './irons.js'
import { HANDS } from './places/hands.js'
import { startSim } from './sim.js'

// Players for the tests: one who calculates with what can be read at the machine, and hands for whoever sets another number.
// `night` can hold `set` and `outcome` too.
export const startNight = (id, q, night) => startSim(AREA[id], { [id]: { q, ...night } })
export const wait = (sim, seconds) => play(sim, () => ({}), () => false, seconds)
const use = (sim) => play(sim, () => ({ use: true }), () => true)
const isKnown = (sim, id) => HANDS[id].known?.(sim) ?? true

// Goes through the lines of the taught method on the slate and keeps three digits of every result.
export function calculate(sim, id) {
  const task = TASKS[id], values = isKnown(sim, id) && Object.fromEntries(Object.entries(allValues(task, sim.tasks[id].q, exact)).filter(([key]) => isNaN(key)))
  if (!values) throw new Error(`something at ${id} is still to be measured`)
  let last
  task.method(sim.tasks[id].q, exact).forEach(({ sum }, i) => {
    last = read(sum, values)
    if (last.trouble) throw new Error(`${sum}: ${last.trouble}`)
    values[i + 1] = last = { ...last, value: rounded(last.value) }
  })
  return bring(task, sim.tasks[id].q, last.value)
}
export const goToTool = (sim, id) => HANDS[id].toTool(sim)
function hangIrons(sim, id, set) {
  const row = HANDS[id].irons(sim)
  IRONS.forEach((kg, i) => {
    if (!((sim.tasks[id].set ^ set) & kg)) return
    walkTo(sim, ironAt(row, i))
    wait(sim, 0.2)
    use(sim)
  })
  wait(sim, 0.6)
  return sim.tasks[id].set
}
// Sets the number with arrows alone: runs near it with a held arrow, then goes notch by notch. `part` is 'set' or 'second'.
export function setTo(sim, id, set, part = 'set') {
  const dial = part === 'set' ? TASKS[id].dial : TASKS[id].second, { way = 1 } = part === 'set' ? HANDS[id] : {}
  const steps = (s) => Math.round((set - s.tasks[id][part]) / dial.step) * way
  if (dial.tool === 'irons') return hangIrons(sim, id, set)
  use(sim)
  if (sim.hold?.id !== id) throw new Error(`the hands are not on the tool of ${id}`)
  if (Math.abs(steps(sim)) > 12) {
    const dir = Math.sign(steps(sim))
    play(sim, () => ({ dir }), (s) => steps(s) * dir < 6, 20)
    play(sim, () => ({}), () => true)
  }
  for (let i = 0; steps(sim) && i < 60; i++) {
    const dir = Math.sign(steps(sim))
    play(sim, () => ({ dir }), () => true)
    wait(sim, 0.05)
  }
  wait(sim, 0.5)
  use(sim)
  return sim.tasks[id][part]
}
export function pull(sim, id) {
  HANDS[id].toCord(sim)
  use(sim)
  // From further away the hero steps up to the tassel first.
  play(sim, () => ({}), (s) => !s.goes, 2)
}
// Whether the hero has left the place alive: at the next fire, or on the forest path behind it.
export const isPast = (sim, id) => sim.checkpoint > AREA[id] || beyond(id)(sim)
// Walks on once the machine has opened the way.
export const walkOn = (sim, id, seconds = 40) =>
  play(sim, (s) => HANDS[id].onwards?.(s) ?? { dir: 1, jump: s.grounded }, (s) => s.over || isPast(s, id), seconds)
// Solves the place in which the hero stands with the number that `choose(sim)` gives, and walks on if it was right. The second dial
// is set right, or as `second` says.
export function solve(sim, id, choose = (sim) => calculate(sim, id), second = rightSecond(TASKS[id], sim.tasks[id].q)) {
  play(sim, () => ({}), (s) => s.grounded, 3)
  HANDS[id].measure?.(sim)
  play(sim, () => ({}), (s) => isKnown(s, id), 20)
  const set = choose(sim)
  goToTool(sim, id)
  if (setTo(sim, id, set) !== set) throw new Error(`${id} stands at ${sim.tasks[id].set}, not at ${set}`)
  if (second !== undefined) {
    HANDS[id].toSecond(sim)
    if (setTo(sim, id, second, 'second') !== second) throw new Error(`the second dial of ${id} stands at ${sim.tasks[id].second}, not at ${second}`)
  }
  pull(sim, id)
  if (sim.tasks[id].state !== 'runs') throw new Error(`the cord of ${id} was not pulled`)
  play(sim, () => ({}), (s) => s.tasks[id].state !== 'runs', 40)
  play(sim, () => ({}), (s) => s.over || s.tasks[id].state === 'won', 5)
  if (sim.tasks[id].state === 'won') walkOn(sim, id)
  return sim
}
// Plays a whole night from the fire of the place.
export const playNight = (id, q, choose, second) => solve(startNight(id, q), id, choose, second)
