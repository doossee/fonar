import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { MEET, boxAt, createMeet, layChip, pullMeet, stepMeet } from '../meet.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { MARK, REACH } from '../tasks/meet.js'
import { calculate, goToTool, isPast, playNight, pull, setTo, startNight } from '../solver.js'
import { DT } from '../units.js'
import { GATE_MEET } from '../world.js'
import { anyOf, checkPlace, held, nightsOf, wait } from './check.js'

checkPlace('meet')

const task = TASKS.meet, [q0] = task.first
const use = (sim) => play(sim, () => ({ use: true }), () => true)
// Runs a night to its end and tells when what has happened.
function runTo(q, set, seconds = 40) {
  const meet = createMeet({ q, set, outcome: null }), told = {}
  pullMeet(meet, set)
  for (let i = 1; i < seconds / DT && meet.state !== 'done'; i++) for (const event of stepMeet(meet, DT)) told[event] ??= i * DT
  return { meet, told }
}
const isAbout = (value, goal, words) => assert.ok(Math.abs(value - goal) < 1.5 * DT, `${words}: ${value}, not ${goal}`)

test('the box is at the seam and at the hatch exactly when the law says', () => {
  const random = randomFrom('box rides')
  for (const q of nightsOf('meet', 150)) {
    const set = anyOf(random, settings(task, q)), outcome = task.outcome(q, set), meet = createMeet({ q, set, outcome: null })
    pullMeet(meet, set)
    let before = boxAt(meet), reached = null
    for (let i = 1; reached === null && i < 60 * 30; i++) {
      const events = stepMeet(meet, DT), x = boxAt(meet)
      if (events.includes('seam')) isAbout(i * DT, outcome.first, `${JSON.stringify(q)}, seam`)
      if (before < MEET.x && x >= MEET.x) reached = i * DT
      before = x
    }
    isAbout(reached, outcome.first + outcome.second, `${JSON.stringify(q)}, hatch from ${set} m`)
  }
})
test('the hatch opens and shuts around the painted time, and the machine ends as the task says', () => {
  const random = randomFrom('hatch')
  for (const q of nightsOf('meet', 60)) for (const set of [anyOf(random, settings(task, q)), nearest(task, q, task.method(q, (x) => x).at(-1).value)]) {
    const { meet, told } = runTo(q, set), wins = winsAt(task, q, set)
    isAbout(told.lid, q.T - REACH, 'lid')
    if (!wins) isAbout(told.lidshut, q.T + REACH, 'lid shuts')
    assert.deepEqual([meet.pressed, meet.box.y < 0, 'pan' in told, 'straw' in told], [wins, wins, wins, !wins], `${JSON.stringify(q)} from ${set}`)
    assert.equal(meet.state, 'done')
  }
})
test('a box that comes by far too late is given up two seconds after the hatch has shut', () => {
  const { told } = runTo({ v: 0.8, L: 6, u: 2, T: 5 }, 10)
  isAbout(told.decided, 5 + REACH + 2, 'decided')
  assert.ok(told.straw > told.decided)
})
test('the chip is known only when it has passed the mark, and the brush takes it at the seam', () => {
  const meet = createMeet({ q: q0, set: 1, outcome: null }), told = {}
  assert.ok(layChip(meet))
  for (let i = 1; i < 60 * 20; i++) {
    for (const event of stepMeet(meet, DT)) told[event] ??= i * DT
    assert.equal(meet.known, i * DT >= MARK - 1e-6)
    if (i * DT < MARK) assert.equal(layChip(meet), false)
  }
  isAbout(told.marked, MARK, 'mark')
  isAbout(told.swept, (-MEET.chip - q0.L - 0.12) / q0.v, 'brush')
  assert.equal(meet.chips.length, 0)
  assert.ok(layChip(meet))
})
test('a chip never comes near the seam before its mark, whatever the night', () => {
  assert.ok(MEET.chip + MARK * 1.8 < -8 - 1)
  for (const q of nightsOf('meet', 200)) assert.ok(-q.L - 10 - MEET.half > MEET.from)
})
test('the experiment does not use up the night, and nobody can calculate without it', () => {
  const sim = startNight('meet', q0), events = []
  assert.throws(() => calculate(sim, 'meet'))
  walkTo(sim, MEET.x + MEET.basket)
  use(sim)
  assert.equal(sim.worked, 'meet')
  play(sim, () => ({}), (s) => { events.push(...s.events); return false }, MARK + 0.3)
  assert.ok(events.includes('marked') && !events.includes('pulled'))
  assert.equal(sim.tasks.meet.state, 'set')
  assert.ok(Math.abs(calculate(sim, 'meet') - (q0.T - q0.L / q0.u) * q0.v) < 0.1)
})
test('from the basket one still gets hold of a box at the far end of its rail', () => {
  const sim = startNight('meet', { ...q0, L: 8 }, { set: 10 })
  goToTool(sim, 'meet')
  use(sim)
  assert.equal(sim.hold?.id, 'meet')
  use(sim)
  walkTo(sim, MEET.x + MEET.basket)
  use(sim)
  assert.equal(sim.meet.chips.length, 1)
})
test('the belts give the lantern nothing', () => {
  for (const x of [MEET.x - 15, MEET.x - 1.2]) {
    const sim = startNight('meet', q0)
    sim.player.setTranslation({ x, y: 0.6 }, true)
    wait(sim, 0.3)
    use(sim)
    assert.equal(sim.lantern, null)
  }
})
test('the setting is locked once the cord has been pulled', () => {
  const sim = startNight('meet', q0)
  goToTool(sim, 'meet')
  setTo(sim, 'meet', 5)
  pull(sim, 'meet')
  walkTo(sim, boxAt(sim.meet), 4)
  use(sim)
  assert.equal(sim.hold, null)
  assert.equal(sim.tasks.meet.set, 5)
})
test('every wrong idea of the page loses the night', () => {
  for (const q of nightsOf('meet', 4, 9)) for (const [name, idea] of Object.entries(task.wrong)) {
    const set = nearest(task, q, idea(q))
    if (set === null) continue
    assert.equal(playNight('meet', q, () => set).over, 'night', `${name} at ${JSON.stringify(q)}`)
  }
})
test('the closed gate behind the hatch cannot be passed on foot', () => {
  const sim = startNight('meet', q0)
  sim.player.setTranslation({ x: GATE_MEET.x - 1.5, y: 0.6 }, true)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, 'meet'), 8)
  assert.ok(!isPast(sim, 'meet') && px(sim) < GATE_MEET.x)
})
test('held by its box the hero goes along with it to both ends of the rail', () => {
  const sim = held('meet')
  for (const [dir, end] of [[-1, 10], [1, 1]]) {
    assert.ok(play(sim, () => ({ dir }), (s) => s.tasks.meet.set === end, 20))
    wait(sim, 1)
    assert.ok(sim.hold && Math.abs(px(sim) - boxAt(sim.meet)) < 0.7, `${px(sim)} beside ${boxAt(sim.meet)}`)
  }
})
