import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px } from '../bot.js'
import { COUPLE, LEAN, LONG, SIDING, createCouple, hillOf, lowered, markOf, pairSpeed, planOf, pullCouple, rideAt, riseAt, stepCouple, trySiding } from '../couple.js'
import { isPast, playNight, pull, setTo, startNight, walkOn } from '../solver.js'
import { MARK, REACH, ROOM, crawls } from '../tasks/couple.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { DT, G } from '../units.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'
import { ownSeat, place } from './couple.js'
import { besideWagon, hands, toSiding } from './couple.hands.js'

const id = 'couple', task = TASKS[id], first = task.first[0]
checkPlace(id)

const use = (sim) => play(sim, () => ({ use: true }), () => true)

test('when the bridge is level the pair is exactly where the law says, whatever the steps of the world', () => {
  const random = randomFrom('coupled rides')
  for (const [i, q] of nightsOf(id, 150).entries()) for (const dt of [DT, 0.0213]) {
    const set = i % 3 ? anyOf(random, settings(task, q)) : winning(id, q), couple = createCouple({ q, set: 0, outcome: null }), events = [], { at, slowed, pair, held } = task.outcome(q, set)
    pullCouple(couple, set)
    for (let n = 0; couple.state === 'runs' && n < 4000; n++) events.push(...stepCouple(couple, dt))
    const count = (name) => events.filter((event) => event === name).length, plan = planOf(q, set)
    const meets = slowed && !crawls(q, task.outcome(q, set))
    assert.deepEqual([count('level'), count('couples'), count('stands')], meets ? [1, 1, 0] : [0, 0, 1])
    assert.equal(count('halts'), winsAt(task, q, set) ? 1 : 0)
    if (!meets) continue
    assert.ok(Math.abs(rideAt(q, set, plan.blow).v - pair) < 1e-9)
    assert.ok(Math.abs(rideAt(q, set, plan.blow - 1e-7).v - slowed) < 1e-5)
    assert.ok(Math.abs(rideAt(q, set, plan.blow - 1e-7).c + LONG + COUPLE.half) < 1e-5)
    assert.ok(plan.loose - plan.grip - held < 1e-9)
    if (at < q.d - COUPLE.stop || couple.latched) assert.ok(Math.abs(rideAt(q, set, plan.level).f - at) < 1e-9)
    if (couple.latched) assert.ok(Math.abs(couple.f - q.d - COUPLE.bridge - COUPLE.rest) < 1e-9 && couple.bridge === LEAN)
    else assert.ok(couple.f <= q.d + 1e-9)
  }
})
test('nothing on the rails jumps, and no wheel goes over the edge but on the latched bridge', () => {
  const random = randomFrom('smooth pairs')
  for (const q of [...nightsOf(id, 40), ...task.first]) for (const set of [0, winning(id, q), anyOf(random, settings(task, q))]) {
    const step = 1 / 400, plan = planOf(q, set)
    for (let t = step, was = rideAt(q, set, 0); t < 30; t += step) {
      const now = rideAt(q, set, t), blow = was.clock === null && now.clock !== null
      assert.ok(Math.abs(now.c - was.c) < 4.6 * step && Math.abs(now.f - was.f) < 4 * step, `${JSON.stringify(q)} with ${set} at ${t}`)
      if (!blow) assert.ok(Math.abs(now.v - was.v) < 0.07, `${JSON.stringify(q)} with ${set} at ${t}: ${was.v} to ${now.v}`)
      if (!plan.won) assert.ok(now.f < q.d)
      was = now
    }
  }
})
test('the buffer is down for everyone who comes in time and up for everyone who comes too early', () => {
  for (const q of nightsOf(id, 200)) for (const set of settings(task, q)) {
    const { pair, at, won } = planOf(q, set), comes = (q.d - COUPLE.stop) / pair
    if (won) assert.ok(comes >= lowered(q) - 1e-9 && comes < q.T)
    else if (at > q.d + REACH) assert.ok(comes < lowered(q))
  }
})
test('the test ride passes the mark after two seconds, comes home by itself and uses up no night', () => {
  for (const q of [...nightsOf(id, 12), ...task.first.slice(0, 6)]) {
    const sim = startNight(id, q)
    hands.measure(sim)
    assert.equal(sim.couple.state, 'trial')
    let zero = null, seen = null, most = -Infinity
    play(sim, () => ({}), (s) => {
      const { couple } = s, front = couple.c + COUPLE.half
      if (zero === null && front >= COUPLE.zero) zero = couple.time - (front - COUPLE.zero) / couple.v
      if (s.events.includes('marked')) seen = { time: couple.time - zero, front }
      most = Math.max(most, front)
      return couple.state === 'ready'
    }, 25)
    assert.ok(Math.abs(seen.time - MARK) < 2 * DT && Math.abs(seen.front - markOf(q)) < 0.12, JSON.stringify([q, seen]))
    assert.ok(most < -LONG - 0.2, `${JSON.stringify(q)}: ${most}`)
    assert.deepEqual([sim.couple.known, sim.tasks[id].state, sim.over], [true, 'set', null])
    assert.ok(Math.abs(px(sim) - besideWagon) < 0.3)
  }
})
test('the hill is as high as the speed of the night needs and falls all the way', () => {
  for (const q of nightsOf(id, 60)) {
    assert.ok(Math.abs(riseAt(q, COUPLE.plank) - (q.v ** 2) / (2 * G)) < 1e-9 && hillOf(q) < 1.05)
    for (let x = COUPLE.plank; x < COUPLE.zero; x += 0.05) assert.ok(riseAt(q, x + 0.05) <= riseAt(q, x) + 1e-12)
    assert.equal(riseAt(q, COUPLE.zero - COUPLE.half + 0.25), 0)
  }
})
test('at the siding the pair goes half as fast as one wagon, and with 100 kg a third as fast, by turns', () => {
  const couple = createCouple({ q: first, set: 0, outcome: null }), { side } = couple, seen = []
  assert.deepEqual([0, 1].map(pairSpeed), [1.5, 1])
  for (let round = 0; round < 4; round++) {
    assert.ok(trySiding(side))
    assert.ok(!trySiding(side))
    let before = 0
    for (let i = 0; side.state !== 'ready' && i < 1500; i++) {
      const events = stepCouple(couple, DT)
      if (side.state === 'rolls' && !side.together) before = Math.max(before, side.v)
      if (events.includes('clacks')) seen.push([before, side.v, SIDING.other[side.heavy]])
      assert.ok(side.b < SIDING.room + 0.15)
    }
    assert.deepEqual([side.a, side.b, side.state], [0, 0, 'ready'])
  }
  assert.deepEqual(seen, [[3, 1.5, 50], [3, 1, 100], [3, 1.5, 50], [3, 1, 100]])
})
test('the experiment opens nothing and does not use up the night', () => {
  const sim = startNight(id, first)
  toSiding(sim)
  use(sim)
  assert.equal(sim.couple.side.state, 'rolls')
  wait(sim, 6)
  assert.deepEqual([sim.couple.state, sim.couple.known, sim.tasks[id].state, sim.couple.latched], ['ready', false, 'set', false])
})
test('the child rides from the cord to the far side and gets off only there', () => {
  const sim = startNight(id, first)
  hands.toTool(sim)
  setTo(sim, id, winning(id, first))
  pull(sim, id)
  assert.equal(sim.tasks[id].state, 'runs')
  const on = () => px(sim) - ownSeat(sim.couple).x, dx = on()
  play(sim, (s) => ({ dir: 1, jump: s.grounded, use: true }), (s) => {
    if (s.coupled !== null) assert.ok(Math.abs(on() - dx) < 0.13)
    return s.coupled === null
  }, 40)
  assert.equal(sim.tasks[id].state, 'won')
  assert.ok(px(sim) > COUPLE.x + first.d)
  assert.ok(walkOn(sim, id) && isPast(sim, id))
})
test('a wagon that the brake has stopped, a late and an early pair end the night softly', () => {
  for (const set of [3, nearest(task, first, winning(id, first) + 0.4), 0]) {
    const sim = playNight(id, first, () => set)
    assert.deepEqual([sim.tasks[id].state, sim.over], ['missed', 'night'])
    assert.ok(px(sim) < COUPLE.x + first.d)
  }
})
test('nobody gets over the ravine before the bridge lies in its latch', () => {
  for (const q of task.first.slice(0, 5)) {
    const sim = startNight(id, q)
    sim.player.setTranslation({ x: COUPLE.x + 4, y: COUPLE.y + 0.6 }, true)
    let furthest = -Infinity
    play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > COUPLE.x + q.d - 0.25 }), (s) => {
      if (s.player.translation().y > COUPLE.y) furthest = px(s)
      return s.over
    }, 10)
    assert.equal(sim.over, 'died')
    assert.ok(furthest < COUPLE.x + q.d + COUPLE.bridge - 0.8)
  }
})
test('the room before the empty wagon is long enough for every brake of the dial', () => {
  for (const q of nightsOf(id, 200)) {
    const { held, slowed } = task.outcome(q, winning(id, q)), b = q.F / q.m1
    assert.ok(slowed > 0 && !crawls(q, { held, slowed }) && q.v * held - (b * held * held) / 2 <= ROOM + 1e-9)
  }
})
test('whoever has measured and falls before the cord finds the mark of the test ride in the same night, and no mark in another', () => {
  const was = startNight(id, first), again = (q) => {
    const sim = startNight(id, q)
    place.keep(sim, was)
    return sim.couple.known
  }
  assert.equal(again({ ...first }), false)
  hands.measure(was)
  assert.ok(play(was, () => ({}), hands.known, 20))
  assert.ok(play(was, (s) => ({ dir: 1, jump: s.grounded }), (s) => s.over, 30))
  assert.equal(was.over, 'died')
  assert.equal(again({ ...first }), true)
  assert.equal(again(task.first[1]), false)
})
