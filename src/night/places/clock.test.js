import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { CLOCK, PEBBLE, TRIALS, createClock, ferryX, leanOf, loopOf, pebbleLean, startClock, stepClock } from '../clock.js'
import { calculate, goToTool, isPast, playNight, pull, setTo, startNight, walkOn } from '../solver.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { clock as TASK, periodOf } from '../tasks/clock.js'
import { DT } from '../units.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'

checkPlace('clock')

const use = (sim) => play(sim, () => ({ use: true }), () => true)
// Runs a clock alone until the hook has met the ferry or missed it.
function runs(q, set) {
  const clock = createClock({ q, set }), events = [], times = {}
  startClock(clock, set)
  for (let i = 0; i < 40 / DT && !['hooked', 'struck', 'passed'].includes(clock.state); i++) for (const event of stepClock(clock, true, DT)) {
    events.push(event)
    times[event] = clock.time
  }
  return { clock, events, times }
}
test('the hook falls when the law says and gets the ferry exactly when the task is won', () => {
  const random = randomFrom('clocks')
  for (const q of nightsOf('clock', 200)) {
    const set = anyOf(random, settings(TASK, q)), { clock, events, times } = runs(q, set), { time, late } = TASK.outcome(q, set), won = winsAt(TASK, q, set)
    assert.equal(clock.hook, time)
    assert.ok(Math.abs((times.hooks ?? times.claps) - time) <= DT + 1e-9)
    assert.equal(clock.state, won ? 'hooked' : late > 0 ? 'passed' : 'struck')
    assert.equal(events.filter((event) => event === 'swing').length, q.n - 1)
    if (won) assert.ok(Math.abs(clock.at - CLOCK.way) <= loopOf(clock) + 1e-9)
    else assert.ok(Math.abs(clock.at - CLOCK.way) > loopOf(clock) - 1e-9)
  }
})
test('the ferry goes evenly and is at the landing after exactly the measured time', () => {
  for (const q of nightsOf('clock', 30)) {
    const clock = createClock({ q, set: 5 })
    startClock(clock, 5)
    while (clock.time < q.t - DT) {
      stepClock(clock, true, DT)
      if (clock.time < q.t) assert.ok(Math.abs(clock.s - (CLOCK.way * clock.time) / q.t) < 1e-9)
    }
    assert.ok(CLOCK.way - clock.s < 2 * DT * (CLOCK.way / q.t))
  }
})
test('the pendulum starts from rest at the side and is there again after every counted swing', () => {
  const clock = Object.assign(createClock({ q: TASK.first[0], set: 2 }), { set: 2 })
  for (const n of [0, 1, 2]) assert.ok(Math.abs(leanOf({ ...clock, time: n * periodOf(2) }) + CLOCK.lean) < 1e-9)
  assert.ok(Math.abs(leanOf({ ...clock, time: periodOf(2) / 4 })) < 1e-9)
})
test('the bell shows the time of the ferry, and the cord gives only when the ferry is home', () => {
  const q = TASK.first[0], sim = startNight('clock', q)
  assert.throws(() => calculate(sim, 'clock'), /measured/)
  walkTo(sim, CLOCK.bell)
  use(sim)
  assert.equal(sim.clock.state, 'measures')
  walkTo(sim, CLOCK.cord)
  use(sim)
  assert.equal(sim.tasks.clock.state, 'set')
  assert.ok(play(sim, () => ({}), (s) => s.clock.known, q.t + 1))
  assert.equal(sim.clock.watch, q.t)
  assert.ok(play(sim, () => ({}), (s) => s.clock.state === 'home', 9))
  assert.equal(ferryX(sim.clock), CLOCK.landing - CLOCK.way)
  use(sim)
  assert.equal(sim.tasks.clock.state, 'runs')
})
test('whoever leaves the place does not learn the time', () => {
  const sim = startNight('clock', TASK.first[0])
  walkTo(sim, CLOCK.bell)
  use(sim)
  play(sim, () => ({ dir: -1 }), (s) => px(s) < CLOCK.x - 0.3, 9)
  assert.ok(play(sim, () => ({}), (s) => s.clock.state === 'stays', 20))
  assert.equal(sim.clock.known, false)
})
test('the pebble shows what the page promises: 2, 2, 2 and 1 seconds', () => {
  const sim = startNight('clock', TASK.first[0]), shown = []
  walkTo(sim, PEBBLE.hand)
  for (const { l, lean } of TRIALS) {
    use(sim)
    assert.ok(play(sim, () => ({}), (s) => s.clock.pebble.shown !== null, 5))
    const { pebble } = sim.clock
    assert.equal(pebble.shown, periodOf(l))
    assert.ok(lean <= (15 * Math.PI) / 180)
    assert.ok(Math.abs(pebbleLean({ ...pebble, time: pebble.shown }) + lean) < 1e-9)
    shown.push(Math.round(pebble.shown * 10) / 10)
  }
  assert.deepEqual(shown, [2, 2, 2, 1])
  assert.equal(sim.tasks.clock.state, 'set')
})
test('the usual mistakes lose the night', () => {
  for (const q of TASK.first.slice(0, 4)) for (const wrong of Object.values(TASK.wrong)) {
    const set = nearest(TASK, q, wrong(q))
    if (set !== null && !winsAt(TASK, q, set)) assert.equal(playNight('clock', q, () => set).over, 'night')
  }
})
test('nobody gets on the ferry before the hook holds it, not even while it lies at the landing', () => {
  const sim = startNight('clock', TASK.first[4])
  walkTo(sim, CLOCK.bell)
  use(sim)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), () => false, 16)
  assert.ok(px(sim) < CLOCK.end)
  assert.ok(!isPast(sim, 'clock') && !sim.over)
})
test('the hooked ferry carries the hero over, on foot too, and back again', () => {
  const q = TASK.first[0], sim = startNight('clock', q), set = winning('clock', q)
  goToTool(sim, 'clock')
  setTo(sim, 'clock', set)
  pull(sim, 'clock')
  assert.ok(play(sim, () => ({}), (s) => s.events.includes('lands'), 30))
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => px(s) > CLOCK.bank + 1, 12), `stands at ${px(sim)}`)
  assert.ok(play(sim, () => ({ dir: -1 }), (s) => px(s) < CLOCK.bell, 12), `stands at ${px(sim)}`)
  wait(sim, 0.2)
  assert.ok(walkOn(sim, 'clock'))
})
