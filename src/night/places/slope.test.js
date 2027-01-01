import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { PLANK, SLOPE, createLift, releaseLift, stepLift } from '../slope.js'
import { goToTool, isPast, playNight, pull, setTo, startNight, walkOn } from '../solver.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { SOFT, slope as TASK } from '../tasks/slope.js'
import { DT } from '../units.js'
import { CHECKPOINTS } from '../world.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'

checkPlace('slope')

const alone = { needed: true, free: 1 }
function ride(q, set) {
  const lift = createLift({ q, set })
  releaseLift(lift, set)
  let event = null, time = 0
  for (; !event && time < 30; time += DT) event = stepLift(lift, alone, DT)
  return { lift, event, time }
}
test('the cabin arrives when and as fast as the law says, or does not move at all', () => {
  const random = randomFrom('cabins')
  for (const q of nightsOf('slope', 200)) {
    const set = anyOf(random, settings(TASK, q)), { lift, event, time } = ride(q, set), { hit, acceleration } = TASK.outcome(q, set)
    if (hit === null) assert.deepEqual([event, lift.s, lift.state], ['stuck', 0, 'stuck'])
    else {
      assert.equal(event, hit > SOFT ? 'crash' : 'stop')
      assert.deepEqual([lift.s, lift.hit], [SLOPE.rise, hit])
      assert.ok(Math.abs(time - Math.sqrt((2 * SLOPE.rise) / acceleration)) <= DT + 1e-9)
    }
  }
})
test('in exact balance the cabin stays below', () => {
  const q = { M: 50, m: 30, H: 3 }
  assert.equal(TASK.outcome(q, 4).hit, null)
  assert.equal(ride(q, 4).event, 'stuck')
})
test('on the right notch the cabin comes softly within 13 seconds', () => {
  for (const q of [...TASK.first, ...nightsOf('slope', 100, 3)]) {
    const { event, time } = ride(q, winning('slope', q))
    assert.ok(event === 'stop' && time < 13.1, `${JSON.stringify(q)}: ${event} after ${time}`)
  }
})
test('the usual mistakes lose the night', () => {
  for (const q of TASK.first.slice(0, 4)) for (const wrong of Object.values(TASK.wrong)) {
    const set = nearest(TASK, q, wrong(q))
    if (set !== null && !winsAt(TASK, q, set)) assert.equal(playNight('slope', q, () => set).over, 'night')
  }
})
test('the little cart is held at either height by the weight that the law asks for', () => {
  const sim = startNight('slope', TASK.first[0])
  walkTo(sim, PLANK.winch)
  wait(sim, 0.3)
  for (const height of [PLANK.high, PLANK.low]) {
    play(sim, () => ({ use: true }), () => true)
    assert.ok(play(sim, () => ({}), (s) => s.lift.plank.h === height, 4))
  }
  assert.equal(sim.tasks.slope.state, 'set')
  assert.equal(PLANK.cart * PLANK.high / PLANK.long, 2)
  assert.equal(PLANK.cart * PLANK.low / PLANK.long, 1)
})
test('nobody gets up to the bank without the cabin', () => {
  const sim = startNight('slope', TASK.first[0])
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, 'slope'), 14)
  assert.ok(!isPast(sim, 'slope'))
  assert.ok(sim.player.translation().y < SLOPE.floor + 2.4)
})
test('whoever rides stays in the cabin, unhurt, until it is dark', () => {
  const q = TASK.first[0], sim = startNight('slope', q)
  goToTool(sim, 'slope')
  setTo(sim, 'slope', 2)
  pull(sim, 'slope')
  play(sim, () => ({ dir: 1, jump: true }), (s) => s.over, 12)
  assert.equal(sim.over, 'night')
  assert.ok(Math.abs(px(sim) - SLOPE.liftX) < SLOPE.half)
  assert.ok(sim.player.translation().y > SLOPE.floor + SLOPE.rise)
})
test('the cabin of a solved night comes down again for whoever has gone back, and rides once more', () => {
  const q = TASK.first[0], set = winning('slope', q), sim = startNight('slope', q, { set, outcome: TASK.outcome(q, set) })
  Object.assign(sim.lift, { s: SLOPE.rise, state: 'stopped', time: 0, hit: 0.5 })
  walkTo(sim, SLOPE.topX - 1)
  assert.ok(play(sim, () => ({}), (s) => s.lift.state === 'ready', 12))
  assert.ok(walkOn(sim, 'slope'))
})
test('the cabin that comes down waits above a head and lets one out', () => {
  const q = TASK.first[0], set = winning('slope', q), sim = startNight('slope', q, { set, outcome: TASK.outcome(q, set) })
  Object.assign(sim.lift, { s: SLOPE.rise, state: 'back', hit: 0.5 })
  sim.player.setTranslation({ x: SLOPE.liftX, y: CHECKPOINTS[sim.checkpoint].y + 0.6 }, true)
  wait(sim, 5)
  assert.ok(sim.lift.s > 1.2 && Math.abs(px(sim) - SLOPE.liftX) < 0.02)
  assert.ok(play(sim, (s) => ({ dir: -1, jump: s.grounded }), (s) => px(s) < SLOPE.liftX - 1.4, 4))
  assert.ok(play(sim, () => ({}), (s) => s.lift.state === 'ready', 6))
})
