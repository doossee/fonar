import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { isPast, pull, startNight, walkOn } from '../solver.js'
import { SPRING, createSpring, releaseSpring, stepSpring } from '../spring.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { CHILD, EMPTY } from '../tasks/push.js'
import { DT } from '../units.js'
import { WAGONS, createWagons, isPushing, momentsOf, otherX, ownX, startWagons, stepWagons, timeFor } from '../wagons.js'
import { UPPER } from '../way.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'
import { hands } from './push.hands.js'
import { ridesWagon } from './push.js'

checkPlace('push')

const Q = { own: 45, gate: 9, bell: 6 }, SET = 80
const spring = (seconds, one, each = () => {}) => {
  const events = []
  for (let t = 0; t < seconds; t += DT) {
    events.push(stepSpring(one, DT))
    each()
  }
  return events.filter(Boolean)
}

test('both wagons go as the law says, whatever the masses', () => {
  const random = randomFrom('wagons roll')
  for (const q of nightsOf('push', 200)) {
    const set = anyOf(random, settings(TASKS.push, q)), wagons = createWagons({ q, set, outcome: null }), sides = [q.own + CHILD, set + EMPTY]
    startWagons(wagons, set, 0)
    const { gate, bell } = momentsOf(q, set)
    let judged = null
    for (let i = 0; judged === null && i < 60 * 60; i++) {
      const events = stepWagons(wagons, DT), { own, other, time } = wagons
      // As long as both are free, mass by way and mass by speed are equal on the two sides.
      if (time > 0 && time < Math.min(gate, bell)) {
        assert.ok(Math.abs(sides[0] * own.s - sides[1] * other.s) < 1e-9)
        assert.ok(Math.abs(sides[0] * own.v - sides[1] * other.v) < 1e-9)
      }
      if (events.includes('judged')) judged = wagons.state
    }
    assert.equal(judged, winsAt(TASKS.push, q, set) ? 'opens' : 'missed', `${JSON.stringify(q)}, set ${set}`)
    // The other wagon is where the task says when the hero touches the gate.
    const { at } = TASKS.push.outcome(q, set)
    assert.ok(Math.abs(timeFor([sides[1], sides[0]], WAGONS, at) - gate) < 1e-9)
  }
})
test('both hooks are up together exactly in a won night', () => {
  for (const q of nightsOf('push', 60, 7)) for (const set of settings(TASKS.push, q)) {
    const { gate, bell, hook } = momentsOf(q, set), together = Math.abs(gate - bell) <= hook + 1e-9
    assert.equal(together, winsAt(TASKS.push, q, set), `${JSON.stringify(q)}, set ${set}`)
  }
})
test('the bumpers stop both wagons within a few centimetres', () => {
  for (const q of nightsOf('push', 40, 9)) for (const set of [0, 126]) {
    const wagons = createWagons({ q, set, outcome: null })
    startWagons(wagons, set, 0)
    let own = 0, other = 0
    for (let i = 0; i < 60 * 40; i++) {
      stepWagons(wagons, DT)
      own = Math.max(own, wagons.own.s)
      other = Math.max(other, wagons.other.s)
    }
    assert.ok(own - q.gate < 0.26 && other - q.bell < 0.16, `${JSON.stringify(q)}, set ${set}: ${own - q.gate} and ${other - q.bell}`)
  }
})
test('the spring shows what the page promises: twice the mass, half the way', () => {
  const one = createSpring()
  for (const [kg, left] of [[1, 2], [2, 1], [1, 2]]) {
    assert.ok(releaseSpring(one))
    assert.ok(!releaseSpring(one))
    let apart = 0
    const events = spring(6, one, () => { if (one.state === 'rolls') apart = Math.max(apart, Math.abs(kg * one.left.s - one.right.s)) })
    assert.deepEqual(events, ['pegs', 'cocked'])
    assert.ok(apart < 1e-9)
    assert.deepEqual(one.seen.at(-1), { kg, left, right: SPRING.way })
    assert.equal(one.state, 'ready')
  }
})
test('the experiment can be repeated and costs nothing', () => {
  const sim = startNight('push', Q)
  walkTo(sim, SPRING.x)
  wait(sim, 0.4)
  for (let i = 0; i < 3; i++) {
    play(sim, () => ({ use: true }), () => true)
    assert.equal(sim.spring.state, 'rolls')
    play(sim, () => ({}), (s) => s.spring.state === 'ready', 8)
  }
  assert.equal(sim.spring.seen.length, 2)
  assert.equal(sim.tasks.push.state, 'set')
  assert.equal(sim.over, null)
})
test('the hero pushes with the hands on the handle, rides to the gate and walks through it', () => {
  const sim = startNight('push', Q, { set: SET })
  pull(sim, 'push')
  let held = 0
  play(sim, () => ({ dir: -1, jump: true, use: true }), (s) => {
    if (s.hands) {
      held++
      assert.ok(s.hands.gap > 0.1 && s.hands.gap < 0.75, `${s.hands.gap}`)
    }
    if (s.carried) assert.ok(Math.abs(px(s) - ownX(s.wagons)) < WAGONS.half + 0.05)
    assert.ok(!s.hands || isPushing(s.wagons))
    return s.wagons.state === 'open'
  }, 30)
  assert.ok(held * DT > 0.5)
  assert.equal(sim.tasks.push.state, 'won')
  assert.equal(sim.carried, null)
  assert.ok(ridesWagon(sim))
  assert.ok(walkOn(sim, 'push'))
  assert.equal(sim.over, null)
})
test('the cord hangs only over the wagon of the hero, and the irons are locked after it', () => {
  const sim = startNight('push', Q, { set: SET })
  walkTo(sim, otherX(sim.wagons) - 1.4)
  play(sim, () => ({ use: true }), () => true)
  assert.equal(sim.tasks.push.state, 'set')
  sim.tasks.push.set = SET
  pull(sim, 'push')
  play(sim, () => ({ use: true }), () => false, 1)
  assert.equal(sim.tasks.push.set, SET)
  assert.equal(sim.tasks.push.state, 'runs')
})
test('a wrong idea about the masses loses the night', () => {
  const { dial, wrong } = TASKS.push, tried = {}
  for (const q of nightsOf('push', 60, 3)) for (const [name, idea] of Object.entries(wrong)) {
    const set = nearest(TASKS.push, q, idea(q)), to = settings(TASKS.push, q).at(-1)
    if (set < dial.from || set > to || winning('push', q) === set) continue
    tried[name] = [...(tried[name] ?? []), winsAt(TASKS.push, q, set)]
  }
  assert.ok(Object.keys(tried).length >= 4)
  for (const [name, wins] of Object.entries(tried)) assert.ok(wins.filter(Boolean).length <= 0, name)
})
test('nobody gets past the shut gate from the wagons or from the ground', () => {
  for (const climbs of [true, false]) {
    const sim = startNight('push', Q)
    if (climbs) hands.toCord(sim)
    play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, 'push'), 15)
    assert.ok(!isPast(sim, 'push'))
    assert.ok(sim.player.translation().y < UPPER + 2.4)
  }
})
