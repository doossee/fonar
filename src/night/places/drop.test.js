import test from 'node:test'
import assert from 'node:assert/strict'
import { DROP, STONE_FALL, armPeg, createDrop, dropStone, stepDrop } from '../drop.js'
import { TASKS } from '../tasks/index.js'
import { randomFrom, settings, winsAt } from '../tasks/draw.js'
import { MARK, STONE } from '../tasks/drop.js'
import { play, px, walkTo } from '../bot.js'
import { calculate, goToTool, isPast, pull, setTo, startNight } from '../solver.js'
import { DT } from '../units.js'
import { CHECKPOINTS, GATE_DROP } from '../world.js'
import { anyOf, checkPlace, held, nightsOf, wait } from './check.js'

checkPlace('drop')

test('the weight comes down exactly where the law says, whenever the cord is pulled', () => {
  const random = randomFrom('weight falls')
  for (const q of nightsOf('drop', 200)) {
    const set = anyOf(random, settings(TASKS.drop, q)), drop = createDrop({ q, set, outcome: null }), { at } = TASKS.drop.outcome(q, set)
    for (let i = random.below(900); i > 0; i--) stepDrop(drop, true, DT)
    armPeg(drop, set)
    let passed = null
    for (let i = 0; !passed && i < 60 * 40; i++) {
      const was = drop.wagon.x
      if (stepDrop(drop, true, DT).includes('down')) passed = [was, drop.wagon.x]
    }
    assert.ok(passed && at >= passed[0] - 1e-9 && at <= passed[1] + 1e-9, `${JSON.stringify(q)}, peg ${set}: ${at} is not in ${passed}`)
    assert.equal(drop.state === 'caught' || drop.state === 'done', winsAt(TASKS.drop, q, set))
  }
})
test('a weight that has missed falls to the ground beside the wagon and strikes once', () => {
  for (const set of [0.5, 5]) {
    const drop = createDrop({ q: { h: 2.4, v: 3 }, set, outcome: null }), strikes = []
    armPeg(drop, set)
    let high = null
    for (let i = 0; i < 60 * 12; i++) {
      strikes.push(...stepDrop(drop, true, DT).filter((event) => event === 'strikes'))
      if (drop.weight.state === 'astray') {
        assert.ok(high === null || drop.weight.y < high)
        high = drop.weight.y
      }
    }
    assert.deepEqual([strikes.length, drop.weight.state, drop.weight.y], [1, 'lies', -DROP.hopper])
  }
})
test('the falling stone passes its marks after half a second and after one second', () => {
  const drop = createDrop({ q: { h: 2, v: 2 }, set: 0, outcome: null }), at = []
  assert.ok(dropStone(drop))
  let thud = null
  for (let t = DT; thud === null && t < 3; t += DT) {
    if (stepDrop(drop, false, DT).includes('thud')) thud = t
    if (drop.stone.marks > at.length) at.push(t)
  }
  assert.equal(at.length, 2)
  STONE.forEach(({ time }, i) => assert.ok(Math.abs(at[i] - time) < 0.03, `${at}`))
  assert.ok(Math.abs(thud - 1) < 0.03)
  assert.equal(drop.stone.way, STONE_FALL)
})
test('the way of the wagon is known only after somebody has seen it roll for two seconds', () => {
  const q = { h: 2.4, v: 3 }, sim = startNight('drop', q)
  wait(sim, MARK - 0.1)
  assert.equal(sim.drop.known, false)
  assert.throws(() => calculate(sim, 'drop'))
  wait(sim, 0.2)
  assert.equal(sim.drop.known, true)
  const far = startNight('cart', TASKS.cart.first[0])
  wait(far, 20)
  assert.equal(far.drop.known, false)
})
test('an arrow that is still down from walking up turns nothing', () => {
  const sim = startNight('drop', TASKS.drop.first[0])
  play(sim, () => ({ dir: 1 }), (s) => px(s) > DROP.x + DROP.crank - 0.4, 20)
  play(sim, () => ({ dir: 1, use: true }), () => true)
  play(sim, () => ({ dir: 1 }), () => false, 1)
  assert.equal(sim.tasks.drop.set, 0)
})
test('the setting is locked once the cord has been pulled', () => {
  const q = TASKS.drop.first[0], sim = startNight('drop', q)
  goToTool(sim, 'drop')
  setTo(sim, 'drop', 1)
  pull(sim, 'drop')
  goToTool(sim, 'drop')
  play(sim, () => ({ use: true }), () => true)
  assert.equal(sim.hold, null)
  assert.equal(sim.tasks.drop.set, 1)
})
test('a tap that is over before the next step of the world still counts', () => {
  const sim = held('drop')
  play(sim, () => ({ dir: 0, press: -1 }), () => true)
  assert.equal(sim.tasks.drop.set, TASKS.drop.dial.step)
})
test('the experiment does not use up the night and opens nothing', () => {
  const sim = startNight('drop', TASKS.drop.first[0]), events = []
  walkTo(sim, DROP.x + DROP.stone)
  play(sim, () => ({ use: true }), () => true)
  assert.ok(play(sim, () => ({}), (s) => { events.push(...s.events); return s.drop.stone.state === 'lies' }, 5))
  wait(sim, 6)
  assert.ok(!events.includes('pulled'))
  assert.equal(sim.tasks.drop.state, 'set')
  assert.equal(sim.gateDrop, 0)
})
test('the closed gate behind the mast cannot be passed on foot', () => {
  for (const x of [GATE_DROP.x - 2]) {
    const sim = startNight('drop', TASKS.drop.first[0])
    sim.player.setTranslation({ x, y: CHECKPOINTS[sim.checkpoint].y + 0.6 }, true)
    play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, 'drop'), 8)
    assert.ok(!isPast(sim, 'drop'))
  }
})
test('at the crank the hero stands still', () => {
  const sim = held('drop'), stood = px(sim)
  play(sim, () => ({ dir: -1 }), () => false, 3)
  assert.ok(Math.abs(px(sim) - stood) < 0.05)
})
