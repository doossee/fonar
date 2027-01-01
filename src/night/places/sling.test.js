import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { AIRBORNE, GROUND, PAIR, SLING, createSling, firePair, isDecided, pairAt, releaseBundle, slideOf, stepSling } from '../sling.js'
import { goToTool, isPast, pull, setTo, startNight, walkOn } from '../solver.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { REACH, topOf } from '../tasks/sling.js'
import { TASKS } from '../tasks/index.js'
import { DT, G } from '../units.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'

checkPlace('sling')

const task = TASKS.sling
// Lets the spring go and steps on for so many seconds, `see(slinger, events)` after every step.
function thrown(q, set, seconds, see = () => {}) {
  const slinger = createSling({ q, set, outcome: null }), told = []
  releaseBundle(slinger, set)
  for (let i = 0; i < seconds / DT; i++) {
    const events = stepSling(slinger, set, DT)
    told.push(...events)
    see(slinger, events)
  }
  return { slinger, told }
}

test('the bundle leaves the upper end along the gutter with exactly the speed that was set', () => {
  const random = randomFrom('bundle starts')
  for (const q of nightsOf('sling', 100)) {
    const set = anyOf(random, settings(task, q)), { first, slows, time } = slideOf(q, set), places = []
    assert.ok(time < 1.4 && Math.abs(first ** 2 - 2 * slows * q.l - set ** 2) < 1e-9)
    thrown(q, set, 3, ({ state, bundle, time: t }) => { if (state === 'flies') places.push([bundle.x, bundle.y, t]) })
    for (const [x, y, t] of places) {
      assert.ok(Math.abs(x - (set * q.a * t) / q.l) < 1e-9)
      assert.ok(Math.abs(y - (set * q.b * t) / q.l + (G * t * t) / 2) < 1e-9)
    }
  }
})
test('the bundle comes down to the height of the gutter exactly where the law says', () => {
  const random = randomFrom('bundle flies')
  for (const q of nightsOf('sling', 200)) {
    const set = anyOf(random, settings(task, q)), { at, aside } = task.outcome(q, set)
    let before = null, first = null
    thrown(q, set, 5, (slinger) => {
      if (!first && isDecided(slinger)) first = before
      if (slinger.state === 'flies') before = { ...slinger.bundle }
    })
    assert.ok(at - first.x >= -1e-9 && at - first.x <= aside * DT * 1.01, `${JSON.stringify(q)} ${set}`)
  }
})
test('the right bundle stays in the picture and lies in the net, after a reload as well', () => {
  for (const q of task.first) {
    const set = winning('sling', q), { slinger, told } = thrown(q, set, 9), again = createSling({ q, set, outcome: task.outcome(q, set) })
    assert.ok(topOf(q) < 4.5)
    assert.ok(Math.abs(slinger.bundle.x - q.R) <= REACH + 1e-9)
    assert.deepEqual(told, ['flung', 'netted', 'lowers', 'spans'])
    assert.ok(Math.abs(again.bundle.x - slinger.bundle.x) < 1e-9 && Math.abs(again.bundle.y - slinger.bundle.y) < 1e-9)
    assert.equal(again.bridge, 1)
  }
})
test('a bundle that has just missed springs off the hoop to the side on which it was wrong', () => {
  let glances = 0
  for (const q of nightsOf('sling', 80)) for (const way of [-1, 1]) {
    const wins = settings(task, q).filter((set) => winsAt(task, q, set)), set = nearest(task, q, way < 0 ? wins[0] - 0.1 : wins.at(-1) + 0.1), gap = task.outcome(q, set).at - q.R
    if (winsAt(task, q, set) || Math.abs(gap) > SLING.half + SLING.r) continue
    glances++
    const { slinger, told } = thrown(q, set, 8)
    assert.ok(told.includes('hoop') && !told.includes('netted'))
    assert.ok((slinger.bundle.x - q.R) * way > SLING.half, `${JSON.stringify(q)} ${set}`)
    assert.equal(slinger.state, 'gone')
  }
  assert.ok(glances > 20)
})
test('a short bundle never gets through the net from the side, and no lost one moves the net or the bridge', () => {
  const random = randomFrom('lost bundles')
  for (const q of nightsOf('sling', 120)) {
    const set = anyOf(random, settings(task, q).filter((one) => !winsAt(task, q, one))), short = task.outcome(q, set).at < q.R
    const { slinger, told } = thrown(q, set, 8, ({ state, bundle }) => {
      if (short && state === 'astray') assert.ok(bundle.x < q.R - (bundle.y > -SLING.deep ? SLING.half : 0))
    })
    assert.deepEqual([slinger.caught, slinger.bridge, slinger.state], [0, 0, 'gone'])
    assert.equal(told.filter((event) => ['thumps', 'rustles'].includes(event)).length, 1)
    assert.ok(Math.abs(slinger.bundle.y - GROUND - SLING.r) < 1e-9)
  }
})
test('both pebbles are at one height all the time and come down at once, and the slanting one goes on by equal steps', () => {
  const slinger = createSling({ q: task.first[0], set: 6, outcome: null })
  assert.ok(Math.abs(pairAt(AIRBORNE / 2).y - 0.459) < 0.001)
  assert.ok(Math.abs(pairAt(9).x - 2.446) < 0.001 && pairAt(9).y < 1e-9)
  for (let i = 1; i <= 6; i++) assert.ok(Math.abs(pairAt(i * PAIR.each).x - pairAt((i - 1) * PAIR.each).x - 0.4) < 1e-9)
  assert.ok(firePair(slinger) && !firePair(slinger))
  const told = []
  for (let i = 0; i < 60 * 6; i++) told.push(...stepSling(slinger, 6, DT))
  assert.deepEqual(told, ['knocks'])
  assert.deepEqual([slinger.pair.state, slinger.pair.marks, slinger.state], ['ready', 7, 'ready'])
})
test('the experiment does not use up the night and opens nothing', () => {
  const sim = startNight('sling', task.first[0]), events = []
  walkTo(sim, SLING.x + SLING.rope)
  play(sim, () => ({ use: true }), () => true)
  play(sim, () => ({}), (s) => { events.push(...s.events); return false }, 5)
  assert.ok(events.includes('knocks') && !events.includes('pulled'))
  assert.equal(sim.tasks.sling.state, 'set')
  assert.equal(sim.slinger.bridge, 0)
})
test('nobody gets over the upright bridge by jumps', () => {
  for (const every of [1, 7, 20]) {
    const sim = startNight('sling', task.first[0])
    let n = 0
    play(sim, (s) => ({ dir: 1, jump: s.grounded && n++ % every === 0 }), (s) => s.over || isPast(s, 'sling'), 25)
    assert.ok(!sim.over && px(sim) < SLING.x + SLING.hinge)
  }
})
test('whoever leans on the bridge or hops there while it goes over gets across alive', () => {
  for (const jump of [false, true]) {
    const sim = startNight('sling', task.first[0])
    goToTool(sim, 'sling')
    setTo(sim, 'sling', winning('sling', task.first[0]))
    pull(sim, 'sling')
    play(sim, (s) => ({ dir: 1, jump: jump && s.grounded }), (s) => s.over || isPast(s, 'sling'), 25)
    assert.ok(!sim.over && isPast(sim, 'sling'), `${jump} ${sim.over} ${px(sim) - SLING.x}`)
  }
})
test('the setting is locked once the cord has been pulled', () => {
  const sim = startNight('sling', task.first[0])
  goToTool(sim, 'sling')
  setTo(sim, 'sling', 7)
  pull(sim, 'sling')
  goToTool(sim, 'sling')
  play(sim, () => ({ use: true }), () => true)
  wait(sim, 0.1)
  assert.equal(sim.hold, null)
  assert.equal(sim.tasks.sling.set, 7)
  walkOn(sim, 'sling', 3)
  assert.ok(!isPast(sim, 'sling'))
})
