import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { isPast, playNight, pull, startNight } from '../solver.js'
import { answer, settings } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { endOf, RIDER } from '../tasks/wheel.js'
import { DT, G } from '../units.js'
import { GATE_WHEEL, PLAYER, UPPER } from '../world.js'
import { WHEEL, barOf, createWheel, pressOf, startWheel, stepWheel } from '../wheel.js'
import { TRIAL, createTrial, stepTrial, turnTrial } from '../wheeltrial.js'
import { checkPlace, nightsOf, wait } from './check.js'

checkPlace('wheel')

const task = TASKS.wheel, FIRST = task.first[0], HOURS = settings({ dial: task.second }, FIRST), START = { x: WHEEL.x, y: UPPER + PLAYER.half + PLAYER.radius }
// Rides the machine alone, without a world, and tells what has happened.
function ride(q, set, second, each = () => {}) {
  const wheel = createWheel({ q, outcome: null }), events = []
  let time = 0
  startWheel(wheel, { q, set, second }, START)
  for (; time < 40 && !(events.includes('ends') && wheel.state === 'away'); time += DT) {
    const now = stepWheel(wheel, { set, second }, DT)
    events.push(...now)
    each(wheel, now)
  }
  return { wheel, events, time }
}
test('every ride ends in time and as the task says, at any force and any hour', () => {
  for (const [i, q] of nightsOf('wheel', 24).entries()) for (const [j, set] of settings(task, q).entries()) {
    if ((i + j) % 6) continue
    const second = j % 4 ? q.up : HOURS[(i + j) % 12], outcome = task.outcome(q, set, second), { events, time } = ride(q, set, second), end = endOf(q, outcome)
    assert.ok(time < 34, `${JSON.stringify(q)}, ${set}, ${second}: ${time} s`)
    assert.equal(events.filter((event) => event === 'ends').length, 1)
    assert.equal(events.includes('bar'), end === 'bar', `${JSON.stringify(q)}, ${set}, ${second}`)
    assert.equal(events.includes('clank'), end === 'high')
    assert.equal(events.includes('hook'), end !== 'early')
    assert.equal(events.filter((event) => event === 'clack').length, 1)
  }
})
test('the catch throws the belt off at the lowest point with the force that has been set', () => {
  for (const q of nightsOf('wheel', 40)) {
    const set = answer(task, q)
    let most = 0
    ride(q, set, q.up, (wheel, now) => {
      if (now.includes('clack')) {
        assert.ok(Math.abs(pressOf({ ...wheel, angle: 0 }) - set) < 1e-6 * set)
        assert.ok(Math.abs(Math.sin(wheel.angle)) < 0.06)
      } else if (!wheel.plan.clacked && wheel.state === 'runs') most = Math.max(most, pressOf(wheel))
    })
    assert.ok(most < set)
  }
})
test('whoever is let go of where the way goes straight up rises exactly as high as the speed says', () => {
  for (const up of [3, 9]) for (const set of [900, 1100, 1400, 2000]) {
    const q = { bucket: 15, H: 2, up }, { top } = task.outcome(q, set)
    let high = -Infinity
    ride(q, set, up, (wheel) => { if (wheel.state === 'flies') high = Math.max(high, wheel.flight.p.y - WHEEL.y) })
    assert.ok(Math.abs(high - top) < 0.002, `${set}: ${high}, ${top}`)
  }
})
test('at every hour the flight begins along the tangent, without a jump', () => {
  for (const up of [3, 9]) for (const second of HOURS) {
    let before = null
    const turns = up === 3 ? 1 : -1
    ride({ bucket: 15, H: 2, up }, 1280, second, (wheel, now) => {
      if (!now.includes('hook')) return void (before = { x: WHEEL.x + 2.5 * Math.sin(wheel.angle), y: WHEEL.y - 2.5 * Math.cos(wheel.angle) })
      const { p, v0, from } = wheel.flight, a = (second * Math.PI) / 6, v = Math.hypot(v0.x, v0.y)
      assert.ok(Math.hypot(v0.x / v + turns * Math.cos(a), v0.y / v - turns * Math.sin(a)) < 1e-9, `hour ${second}`)
      assert.ok(Math.abs(Math.hypot(p.x - before.x, p.y - before.y) - v * DT) < 0.01 && Math.abs(Math.hypot(from.x - WHEEL.x, from.y - WHEEL.y) - 2.5) < 1e-9)
    })
  }
})
test('nobody who is thrown off leaves the place between the nets, or falls through the ground', () => {
  for (const up of [3, 9]) for (const set of [1000, 1280, 2600]) for (const second of HOURS) {
    ride({ bucket: 5, H: 2, up }, set, second, ({ state, flight }) => {
      if (state !== 'flies') return
      assert.ok(flight.p.x > WHEEL.x + WHEEL.left - 0.8 && flight.p.x < GATE_WHEEL.x - 0.3, `${set}, ${second}: ${flight.p.x - WHEEL.x}`)
      assert.ok(flight.p.y >= START.y - 1e-9)
    })
  }
})
test('the bar brings the rider down to the ground on either side, and the way on is open', () => {
  for (const q of [3, 9].map((hour) => task.first.find(({ up }) => up === hour))) {
    const sim = playNight('wheel', q), side = q.up === 3 ? 1 : -1
    assert.ok(isPast(sim, 'wheel') && sim.gateWheel === 1)
    const next = startNight('wheel', q, { set: answer(task, q), second: q.up })
    pull(next, 'wheel')
    assert.ok(play(next, () => ({}), (s) => s.wheel.state === 'hangs', 40))
    const high = barOf(next.wheel)
    assert.ok(Math.abs(high - WHEEL.y - WHEEL.grip - q.H) < 0.05)
    assert.ok(play(next, () => ({ jump: true }), (s) => !s.carried, 6))
    assert.ok(Math.abs(px(next) - WHEEL.x - side * 2.5) < 0.1 && next.player.translation().y < START.y + 0.1)
    assert.equal(next.tasks.wheel.state, 'won')
  }
})
test('whoever has set everything right waits only a few seconds for the flight', () => {
  for (const q of nightsOf('wheel', 60)) {
    let flies = null, now = 0
    ride(q, answer(task, q), q.up, (wheel) => { now += DT; if (wheel.state === 'flies') flies ??= now })
    assert.ok(flies > 3 && flies < 9, `${JSON.stringify(q)}: ${flies} s`)
  }
})
test('the experiment shows what the page promises and does not use up the night', () => {
  const trial = createTrial(), seen = []
  assert.equal(trial.force.toFixed(1), '9.8')
  assert.ok(turnTrial(trial) && !turnTrial(trial))
  for (let i = 0; i < 60 * 12 && trial.state === 'turns'; i++) seen.push(...stepTrial(trial, DT))
  assert.deepEqual([trial.state, trial.most.toFixed(1), trial.marks.length, trial.angle], ['ready', '19.8', 6, 0])
  assert.ok(seen.filter((event) => event === 'drip').length >= 6)
  const sim = startNight('wheel', FIRST)
  walkTo(sim, TRIAL.x)
  play(sim, () => ({ use: true }), () => true)
  wait(sim, 1.5)
  assert.equal(sim.trial.state, 'turns')
  assert.ok(px(sim) < TRIAL.x - TRIAL.r, 'the hero turns the handle from beside the wheel')
  wait(sim, 9)
  assert.deepEqual([sim.trial.most.toFixed(1), sim.tasks.wheel.state, sim.gateWheel], ['19.8', 'set', 0])
})
test('the machine is locked once the cord has been pulled, and arrows do not steer a flight', () => {
  for (const dir of [-1, 1]) {
    const sim = startNight('wheel', FIRST, { set: 1300, second: FIRST.up })
    pull(sim, 'wheel')
    play(sim, () => ({ dir, jump: true, use: true }), (s) => s.wheel.state === 'flies' && s.wheel.flight.v.y < 0, 40)
    assert.ok(Math.abs(px(sim) - WHEEL.x - (FIRST.up === 3 ? 2.5 : -2.5)) < 0.01)
    assert.deepEqual([sim.tasks.wheel.set, sim.tasks.wheel.second, sim.hold], [1300, FIRST.up, null])
  }
})
test('the closed gate cannot be passed on foot', () => {
  const sim = startNight('wheel', FIRST)
  sim.player.setTranslation({ x: GATE_WHEEL.x - 2, y: START.y + 0.05 }, true)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, 'wheel'), 8)
  assert.ok(!isPast(sim, 'wheel'))
})
test('the force on a resting catch is the weight of bucket and rider', () => {
  assert.equal(pressOf(createWheel({ q: { bucket: 15, H: 2, up: 3 } })), (15 + RIDER) * G)
})
