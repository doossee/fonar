import test from 'node:test'
import assert from 'node:assert/strict'
import { TASKS } from '../tasks/index.js'
import { BUFFER, REACH } from '../tasks/haul.js'
import { randomFrom, settings, winsAt } from '../tasks/draw.js'
import { play, px, walkTo } from '../bot.js'
import { HAUL, createHaul, pullHaul, rideAt, seatOf, stepHaul, trySiding } from '../haul.js'
import { isPast, pull, setTo, startNight } from '../solver.js'
import { DT } from '../units.js'
import { GATE_HAUL, UPPER } from '../world.js'
import { HANDS } from './hands.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'

const id = 'haul', task = TASKS[id], first = task.first[0]
checkPlace(id)

const use = (sim) => play(sim, () => ({ use: true }), () => true)
const wagonStarts = (sim) => { HANDS[id].toCord(sim); use(sim) }

test('at the stroke the wagon is exactly where the law says, whatever the steps of the world', () => {
  const random = randomFrom('wagon rides')
  for (const [i, q] of nightsOf(id, 200).entries()) for (const dt of [DT, 0.0213]) {
    const set = i % 3 ? anyOf(random, settings(task, q)) : winning(id, q), haul = createHaul({ q, set: 0, outcome: null }), events = [], { law, buffer, a } = task.outcome(q, set)
    pullHaul(haul, set)
    for (let n = 0; haul.state === 'runs' && n < 4000; n++) events.push(...stepHaul(haul, dt))
    if (!buffer) assert.ok(Math.abs(rideAt(q, set, q.T).s - law) < 1e-9)
    assert.equal(events.filter((e) => e === 'strokes').length, 1)
    assert.equal(haul.hooked, winsAt(task, q, set))
    assert.equal(events.includes('halts'), haul.hooked)
    if (haul.hooked) assert.ok(Math.abs(haul.s - q.d - HAUL.drawn) < 1e-9 && !haul.hit)
    if (!a) assert.equal(haul.s, 0)
    assert.ok(haul.s <= q.d + BUFFER + 1e-6, `${JSON.stringify(q)} with ${set}: ${haul.s}`)
  }
})
test('the ride has no jumps in place or speed, and the buffer gives by a metre at most', () => {
  const random = randomFrom('smooth rides')
  for (const [i, q] of [...nightsOf(id, 60), ...task.first].entries()) {
    const set = i % 3 === 0 ? 0 : i % 3 === 1 ? winning(id, q) : anyOf(random, settings(task, q)), step = 1 / 600
    for (let t = step, was = rideAt(q, set, 0); t < 14; t += step) {
      const now = rideAt(q, set, t)
      assert.ok(Math.abs(now.s - was.s) < 9.6 * step + 0.002, `${JSON.stringify(q)} with ${set} at ${t}`)
      assert.ok(Math.abs(now.v - was.v) < 0.13, `${JSON.stringify(q)} with ${set} at ${t}: ${was.v} to ${now.v}`)
      assert.ok(now.s <= q.d + BUFFER + 1.02 && now.v < 9.55)
      was = now
    }
  }
})
test('the hook reaches the wagon within 0.2 m, and the buffer stays clear of the winch', () => {
  for (const q of nightsOf(id, 300)) {
    const { law } = task.outcome(q, winning(id, q))
    assert.ok(Math.abs(law - q.d) <= REACH + 1e-9)
    assert.ok(q.d + BUFFER + 1 + HAUL.half < HAUL.winch - 0.6)
    assert.ok(q.d > HAUL.beam[0] && q.d < HAUL.beam[1])
  }
})
test('the spring scale of the siding shows the friction and never more: twice the mass, twice the friction', () => {
  for (const q of nightsOf(id, 40)) {
    const haul = createHaul({ q, set: 0, outcome: null }), { side } = haul, speeds = new Set()
    for (const [round, kg] of [45, 90, 45].entries()) {
      const pull = q.mu * kg * 9.8
      assert.ok(trySiding(haul))
      assert.ok(!trySiding(haul))
      for (let i = 0; side.state !== 'ready' && i < 1200; i++) {
        stepHaul(haul, DT)
        assert.ok(side.pull <= pull + 1e-9 && pull < 200)
        if (side.state === 'draws' && side.v) {
          speeds.add(side.v)
          assert.ok(Math.abs(side.pull - pull) < 1e-9)
        }
      }
      assert.deepEqual([side.state, side.s, side.seen.length, side.seen.at(-1).kg], ['ready', 0, Math.min(2, round + 1), kg])
    }
    assert.deepEqual([...speeds], [HAUL.siding.v])
  }
})
test('the child rides on the wagon from the cord to the end and gets off only when the hook has it', () => {
  const sim = startNight(id, first)
  setTo(sim, id, winning(id, first))
  wagonStarts(sim)
  assert.equal(sim.tasks[id].state, 'runs')
  const dx = sim.hauled
  play(sim, (s) => ({ dir: 1, jump: s.grounded, use: true }), (s) => {
    if (s.hauled !== null) assert.ok(Math.abs(px(s) - seatOf(s.haul).x - dx) < 0.12)
    return s.hauled === null
  }, 20)
  assert.equal(sim.tasks[id].state, 'won')
  assert.ok(play(sim, HANDS[id].onwards, (s) => isPast(s, id), 20))
})
test('the experiment does not use up the night and opens nothing', () => {
  const sim = startNight(id, first)
  assert.ok(walkTo(sim, HAUL.x + HAUL.siding.post))
  use(sim)
  assert.equal(sim.haul.side.state, 'draws')
  wait(sim, 9)
  assert.deepEqual([sim.haul.side.state, sim.tasks[id].state, sim.gateHaul], ['ready', 'set', 0])
})
test('from the cord on the irons stay where they are', () => {
  const sim = startNight(id, first), set = setTo(sim, id, 6)
  pull(sim, id)
  play(sim, () => ({ use: true, dir: -1 }), () => false, 2)
  assert.equal(sim.tasks[id].set, set)
})
test('the closed gate behind the winch cannot be passed on foot', () => {
  const sim = startNight(id, first)
  sim.player.setTranslation({ x: GATE_HAUL.x - 2, y: UPPER + 0.6 }, true)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, id), 8)
  assert.ok(px(sim) < GATE_HAUL.x)
})
