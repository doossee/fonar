import test from 'node:test'
import assert from 'node:assert/strict'
import { TASKS } from '../tasks/index.js'
import { randomFrom, settings, winsAt } from '../tasks/draw.js'
import { SCALES } from '../tasks/weight.js'
import { play, px, thing, tx, walkTo } from '../bot.js'
import { calculate, isPast, pull, setTo, startNight } from '../solver.js'
import { nearest, useLantern } from '../sim.js'
import { DT } from '../units.js'
import { WEIGHT, boulderMass, createWeight, dropBar, forceOn, hangMore, isPressed, stepWeight } from '../weight.js'
import { BRIDGE, BRIDGE_LIMIT, CHECKPOINTS, GATE, PLAYER, UPPER } from '../world.js'
import { HANDS } from './hands.js'
import { place } from './weight.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'

const id = 'weight', task = TASKS[id], first = task.first[0]
checkPlace(id)

const run = (machine, loaded, seconds, seen = () => {}) => { for (let i = 0; i < seconds / DT; i++) seen(stepWeight(machine, loaded, DT)) }
// A night with the boulder on the plate.
function measured(q = first) {
  const sim = startNight(id, q)
  HANDS[id].measure(sim)
  assert.ok(play(sim, () => ({}), () => isPressed(sim.weight), 12))
  return sim
}

test('the plate comes to rest exactly where the law says, and the lock opens for the winning settings alone', () => {
  const random = randomFrom('plate sinks')
  for (const [i, q] of nightsOf(id, 200).entries()) {
    const set = i % 2 ? anyOf(random, settings(task, q)) : winning(id, q), machine = createWeight({ q, set, outcome: null }), events = []
    run(machine, true, 5)
    assert.ok(isPressed(machine) && machine.known)
    assert.equal(machine.plate.at, q.x)
    assert.ok(dropBar(machine, set))
    run(machine, true, 12, (now) => events.push(...now))
    assert.deepEqual(events, ['taut', 'tries'], JSON.stringify(q))
    assert.ok(Math.abs(forceOn(machine) - task.outcome(q, set).force) < 1e-6)
    assert.equal(machine.opened, winsAt(task, q, set))
  }
})
test('the boulder is too heavy for the bridge with the child, and the child alone is not', () => {
  for (const q of [...nightsOf(id, 200), ...task.first]) assert.ok(boulderMass(q) + PLAYER.mass > BRIDGE_LIMIT + 1, JSON.stringify(q))
  assert.ok(PLAYER.mass < BRIDGE_LIMIT)
})
test('the small scales show what the page says, however often one looks', () => {
  const machine = createWeight({ q: first, set: 0, outcome: null })
  for (const way of [...SCALES.irons.map((iron) => iron.way), 0, SCALES.irons[0].way]) {
    hangMore(machine)
    run(machine, false, 4)
    assert.equal(machine.scales.spring.at, way)
  }
  for (const { mass, way } of SCALES.irons) assert.ok(Math.abs(SCALES.k * way - mass * 9.8) < 1e-9)
})
test('how far the boulder presses the spring is known only when it lies still with its gravity', () => {
  const sim = startNight(id, first)
  walkTo(sim, tx(sim, 'boulder') - 1.2)
  useLantern(sim)
  play(sim, () => ({ dir: 1 }), (s) => tx(s, 'boulder') > WEIGHT.x - 0.02, 25)
  wait(sim, 3)
  assert.equal(sim.weight.known, false)
  assert.equal(sim.weight.plate.at, 0)
  assert.throws(() => calculate(sim, id))
  useLantern(sim)
  wait(sim, 6)
  assert.equal(sim.weight.known, true)
  assert.ok(Math.abs(UPPER + 0.6 - thing(sim, 'boulder').body.translation().y - first.x) < 1e-6)
})
test('the lantern can take the gravity back, and the boulder comes up and rolls again', () => {
  const sim = measured()
  walkTo(sim, WEIGHT.x - 1)
  useLantern(sim)
  assert.equal(sim.lantern.kind, 'weight')
  wait(sim, 4)
  assert.equal(sim.onPlate, false)
  play(sim, () => ({}), () => true)
  play(sim, () => ({ dir: 1 }), () => false, 1)
  assert.ok(tx(sim, 'boulder') < WEIGHT.x + 0.05)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => px(s) > WEIGHT.x + 1.4, 6)
  assert.ok(play(sim, () => ({ dir: -1 }), (s) => tx(s, 'boulder') < WEIGHT.x - 2, 8), `${tx(sim, 'boulder')}`)
})
test('the hero passes the boulder on the footboard and never presses on the plate', () => {
  const sim = measured(), sink = sim.weight.plate.at
  for (const x of [WEIGHT.x + 1.6, WEIGHT.x - 1.6, WEIGHT.x]) {
    assert.ok(walkTo(sim, x, 6))
    assert.equal(sim.weight.plate.at, sink)
    assert.ok(Math.abs(sim.player.translation().y - UPPER - 0.57) < 0.07)
  }
})
test('the cord does nothing until the boulder presses on the plate', () => {
  const sim = startNight(id, first)
  sim.player.setTranslation({ x: WEIGHT.x + WEIGHT.cord, y: UPPER + 0.6 }, true)
  wait(sim, 0.3)
  play(sim, () => ({ use: true }), () => true)
  assert.equal(sim.tasks[id].state, 'set')
  assert.equal(sim.weight.state, 'waits')
})
test('from the cord on the irons and the gravity of the boulder stay where they are', () => {
  const sim = measured(), set = setTo(sim, id, 6)
  pull(sim, id)
  walkTo(sim, WEIGHT.x + 0.8)
  assert.notEqual(nearest(sim)?.id, 'boulder')
  play(sim, () => ({ use: true }), () => true)
  assert.equal(sim.tasks[id].set, set)
  assert.equal(thing(sim, 'boulder').gifts.length, 1)
})
test('the experiment does not use up the night and opens nothing', () => {
  const sim = startNight(id, first)
  walkTo(sim, WEIGHT.scales)
  for (let i = 0; i < 4; i++) {
    play(sim, () => ({ use: true }), () => true)
    wait(sim, 1.5)
  }
  assert.equal(sim.weight.scales.count, 1)
  assert.deepEqual([sim.tasks[id].state, sim.gate, sim.weight.known], ['set', 0, false])
})
test('the closed gate behind the irons cannot be passed on foot', () => {
  const sim = startNight(id, first)
  sim.player.setTranslation({ x: GATE.x - 2, y: CHECKPOINTS[sim.checkpoint].y + 0.6 }, true)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, id), 8)
  assert.ok(px(sim) < GATE.x)
})
// What a new try takes over from the last one, as the game does it.
const tryAgain = (was) => {
  const sim = startNight(id, first)
  place.keep(sim, was, { boulder: thing(was, 'boulder').body.translation() })
  return sim
}
test('whoever breaks the bridge finds the boulder at its first place again, wherever it has drifted in the gorge', () => {
  const home = tx(startNight(id, first), 'boulder'), was = startNight(id, first)
  assert.ok(play(was, () => ({ dir: 1 }), (s) => s.broken, 20))
  for (let i = 0; i < 20 && tx(was, 'boulder') < BRIDGE.x1; i++) wait(was, 0.5)
  // The worst that the water can do.
  thing(was, 'boulder').body.setTranslation({ x: BRIDGE.x1 + 0.4, y: UPPER - 3 }, true)
  const sim = tryAgain(was)
  assert.ok(sim.bridge && Math.abs(tx(sim, 'boulder') - home) < 0.01)
})
test('whoever has brought the boulder over the bridge finds it on this side of it', () => {
  const sim = tryAgain(measured())
  assert.ok(tx(sim, 'boulder') > BRIDGE.x1 && tx(sim, 'boulder') < BRIDGE.x1 + 1)
})
