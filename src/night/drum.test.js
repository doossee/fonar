import test from 'node:test'
import assert from 'node:assert/strict'
import { AREA, play, px, startAt, walkTo } from './bot.js'
import { DT, G } from './units.js'
import { DRUM, blowOf, createDrum, hookWeight, letGoBough, massOf, riseOf, stamp, stepDrum } from './drum.js'

function jump(count) {
  const drum = createDrum(), events = []
  const run = (until, dir = 0) => {
    for (let t = 0; t < 20 && !until(); t += DT) {
      const event = stepDrum(drum, dir, DT)
      if (event) events.push(event)
    }
  }
  for (let i = 0; i < count; i++) hookWeight(drum)
  run(() => drum.state === 'ready')
  stamp(drum, 0.4)
  run(() => drum.last)
  return { drum, events, run }
}
test('in the blow no momentum and no energy is lost', () => {
  for (let count = 0; count <= DRUM.hooks.length; count++) {
    const M = massOf(count), m = DRUM.child, { v, child, drum } = blowOf(count)
    assert.ok(Math.abs(M * v - m * v - (m * child + M * drum)) < 1e-9)
    assert.ok(Math.abs((M + m) * v * v - m * child ** 2 - M * drum ** 2) < 1e-9)
  }
})
test('a drum three times as heavy as the child stops dead, and the child flies four times as high', () => {
  assert.equal(blowOf(2).drum, 0)
  assert.ok(Math.abs(riseOf(2) - 4) < 1e-9)
  const { drum } = jump(2)
  assert.equal(drum.state, 'hang')
  assert.deepEqual([drum.y, drum.v], [0, 0])
})
test('with any other mass the hands do not hold the bough', () => {
  for (const count of [0, 1, 3, 4]) {
    const { drum, events } = jump(count)
    assert.equal(events.at(-1), 'landed', `${count} weights`)
    const { height, past } = drum.last, knocks = count > 2
    assert.equal(events.includes('slipped'), knocks)
    assert.ok(Math.abs(height - (knocks ? DRUM.bough : riseOf(count))) < 0.06, `${count} weights: ${height}`)
    if (knocks) assert.ok(Math.abs(past - Math.sqrt(blowOf(count).child ** 2 - 2 * G * DRUM.bough)) < 0.1, `${count} weights: ${past}`)
  }
})
test('whoever lets go of the bough has flown as high as before, and no slip is told once the feet are down', () => {
  const { drum, run } = jump(2)
  assert.equal(letGoBough(drum), true)
  assert.equal(letGoBough(drum), false)
  run(() => drum.state === 'land')
  assert.deepEqual([drum.last, drum.marks[2]], [{ count: 2, height: DRUM.bough, past: 0 }, drum.last])
  assert.ok(jump(4).drum.last.past > DRUM.grasp)
  assert.equal(jump(4).drum.past, 0)
})
test('whoever comes too fast is stopped by the bough: the feet never get far above the cliff', () => {
  for (const count of [3, 4]) {
    const drum = createDrum()
    for (let i = 0; i < count; i++) hookWeight(drum)
    for (let t = 0; t < 8 && drum.state !== 'ready'; t += DT) stepDrum(drum, 0, DT)
    stamp(drum, 0)
    let feet = 0, bend = 0, down = 0
    for (let t = 0; t < 5 && !drum.last; t += DT) {
      stepDrum(drum, 1, DT)
      feet = Math.max(feet, drum.feet)
      bend = Math.max(bend, drum.bend)
      if (drum.past && drum.vy < 0) down ||= drum.feet
    }
    assert.ok(feet < DRUM.bough + 0.27 && feet > DRUM.bough + 0.1, `${count} weights: ${feet}`)
    assert.ok(bend > 0.05 && bend < 0.12, `${count} weights: ${bend}`)
    assert.ok(Math.abs(down - feet) < 0.01)
  }
})
test('the drum waits for the lever, and then neither sets off nor stops with a jerk', () => {
  const drum = createDrum(), speeds = [0]
  hookWeight(drum)
  for (let t = 0, y = drum.y; t < 12 && drum.state !== 'ready'; t += DT) {
    stepDrum(drum, 0, DT)
    speeds.push((drum.y - y) / DT)
    y = drum.y
  }
  assert.equal(drum.count, 1)
  assert.ok(speeds.findIndex((v) => v !== 0) * DT > 0.25, 'it sinks before the lever has moved')
  speeds.push(0)
  for (let i = 1; i < speeds.length; i++) assert.ok(Math.abs(speeds[i] - speeds[i - 1]) < 0.35, `${i}: ${speeds[i - 1]} and then ${speeds[i]}`)
})
test('the drum comes up again after a fall, and along the bough one gets to the cliff', () => {
  const low = jump(1)
  low.run(() => low.drum.state === 'ready')
  assert.equal(low.drum.y, DRUM.drop)
  const right = jump(2)
  right.run(() => right.drum.state !== 'hang', 1)
  assert.equal(right.events.at(-1), 'over')
})

const press = (sim) => { for (const use of [true, false]) play(sim, () => ({ use }), () => true) }
// The hero hooks the weights on, walks onto the drum, stamps, and goes right as soon as the hands hold the bough.
function stampWith(count, dir = 1) {
  const sim = startAt('drum')
  assert.ok(walkTo(sim, DRUM.lever))
  for (let i = 0; i < count; i++) press(sim)
  assert.ok(play(sim, () => ({}), (s) => s.drum.state === 'ready' && s.drum.count === count, 8), `${count} weights: the drum does not come up`)
  assert.ok(walkTo(sim, DRUM.x - 0.2))
  press(sim)
  assert.ok(play(sim, () => ({ dir }), (s) => s.drum.last, 8))
  return sim
}
test('the hero steps up to the handle from as far as the button works, and no press on the way is lost', () => {
  for (const side of [-1, 1]) {
    const sim = startAt('drum')
    assert.ok(walkTo(sim, DRUM.lever + side * 0.8))
    press(sim)
    press(sim)
    assert.ok(play(sim, () => ({}), (s) => s.drum.set === 2, 1), `side ${side}: ${sim.drum.set}`)
    assert.ok(Math.abs(px(sim) - DRUM.lever) < 0.75, `${px(sim) - DRUM.lever}`)
    play(sim, () => ({}), () => false, 0.3)
    press(sim)
    assert.ok(play(sim, () => ({}), (s) => s.drum.set === 3, 1))
    assert.equal(sim.goes, null)
  }
})
test('with two weights the hero gets to the bough and over the cliff to the next place', () => {
  const sim = stampWith(2)
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => s.checkpoint === AREA.lever, 16), `stays at ${px(sim)}`)
  assert.equal(sim.over, null)
})
test('any other number of weights brings the hero back to the drum, unhurt and ready for the next try', () => {
  for (const count of [0, 1, 3, 4]) {
    const sim = stampWith(count)
    assert.ok(play(sim, () => ({}), (s) => s.drum.state === 'ready' && s.grounded, 6), `${count} weights`)
    assert.equal(sim.over, null)
    assert.ok(Math.abs(px(sim) - DRUM.x) < 0.1)
    assert.ok(walkTo(sim, DRUM.lever))
  }
})
test('the cliff behind the drum cannot be climbed on foot, and nobody is shut in when the drum is down', () => {
  const sim = startAt('drum')
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), () => false, 8)
  assert.ok(px(sim) < DRUM.x + DRUM.shaft, `${px(sim)}`)
  const low = startAt('drum')
  walkTo(low, DRUM.lever)
  press(low)
  play(low, () => ({ dir: 1 }), () => false, 2)
  assert.ok(play(low, () => ({}), (s) => s.drum.state === 'ready' && s.grounded, 6))
  assert.ok(walkTo(low, DRUM.lever))
})
