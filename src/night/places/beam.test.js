import test from 'node:test'
import assert from 'node:assert/strict'
import { BEAM, TRIAL, createBeam, isLevel, knockOut, moveOn, rests, stepBeam, stepTrial } from '../beam.js'
import { play, px, walkTo } from '../bot.js'
import { goToTool, isPast, pull, startNight } from '../solver.js'
import { TASKS } from '../tasks/index.js'
import { randomFrom, settings, winsAt } from '../tasks/draw.js'
import { DT } from '../units.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'

checkPlace('beam')

const task = TASKS.beam, NIGHT = task.first[0], DEGREE = Math.PI / 180
function turned(q, set, seconds = 4) {
  const beam = createBeam({ q, set }), events = []
  assert.ok(knockOut(beam, set))
  let most = 0
  for (let t = 0; t < seconds; t += DT) {
    const event = stepBeam(beam, DT)
    if (event) events.push(event)
    most = Math.max(most, Math.abs(beam.tilt))
  }
  return { beam, events, most }
}
test('the beam turns to the side with the larger moment and latches exactly when the task says so', () => {
  const random = randomFrom('beam')
  for (const q of nightsOf('beam', 200)) for (let i = 0; i < 4; i++) {
    const set = i ? anyOf(random, settings(task, q)) : winning('beam', q), { more } = task.outcome(q, set), wins = task.wins(q, { more }), { beam, events, most } = turned(q, set)
    assert.deepEqual(events, [wins ? 'latched' : 'tipped'], `${JSON.stringify(q)} ${set}`)
    if (wins) assert.deepEqual([beam.tilt, beam.tongue], [0, 1])
    else {
      assert.equal(Math.sign(beam.tilt), Math.sign(more))
      assert.ok(Math.abs(beam.tilt) > 2 * DEGREE && most < 13 * DEGREE, `${beam.tilt / DEGREE} degrees`)
    }
  }
})
test('the wedge holds the beam level whatever hangs on it, and comes out only once', () => {
  const beam = createBeam({ q: NIGHT, set: 3.6 })
  for (let i = 0; i < 300; i++) assert.equal(stepBeam(beam, DT), undefined)
  assert.equal(beam.tilt, 0)
  assert.ok(knockOut(beam, 3.6))
  assert.equal(knockOut(beam, 1), false)
  assert.equal(beam.set, 3.6)
})
test('the irons of the experiment: left, left, level, left, level, and again from the beginning', () => {
  const { trial } = createBeam({ q: NIGHT, set: 3.6 }), seen = []
  for (let n = 0; n < 2 * TRIAL.steps.length; n++) {
    for (let t = 0; t < 4; t += DT) stepTrial(trial, DT)
    seen.push([trial.at, trial.more, Math.abs(trial.tilt) < 0.002 ? 'level' : trial.tilt < 0 ? 'left' : 'right', isLevel(trial)])
    assert.ok(moveOn(trial))
    assert.ok(!rests(trial) && !moveOn(trial))
  }
  const round = [[20, 0, 'left', false], [40, 0, 'left', false], [60, 0, 'level', true], [60, 1, 'left', false], [80, 1, 'level', true]]
  assert.deepEqual(seen, [...round, ...round])
})
test('the experiment does not use up the night and tells nothing about it', () => {
  const sim = startNight('beam', NIGHT)
  walkTo(sim, BEAM.x + BEAM.trial)
  for (let n = 0; n < 7; n++) {
    play(sim, () => ({ use: true }), () => true)
    wait(sim, 1)
  }
  assert.equal(sim.beam.trial.step, 2)
  assert.deepEqual([sim.tasks.beam.state, sim.over], ['set', null])
})
test('E takes the nearer of rope and cord when the load hangs beside the post', () => {
  for (const [x, holds] of [[0.55, true], [0.1, false]]) {
    const sim = startNight('beam', NIGHT, { set: 0.6 })
    walkTo(sim, BEAM.x + x)
    play(sim, () => ({ use: true }), () => true)
    assert.equal(sim.hold?.id === 'beam', holds)
    assert.equal(sim.tasks.beam.state, holds ? 'set' : 'runs')
  }
})
test('the hero walks along with the load from one end of the rail to the other', () => {
  const sim = startNight('beam', NIGHT)
  goToTool(sim, 'beam')
  play(sim, () => ({ use: true }), () => true)
  play(sim, () => ({ dir: -1 }), (s) => s.tasks.beam.set === 0.6, 12)
  wait(sim, 1)
  assert.equal(sim.hold.id, 'beam')
  assert.ok(Math.abs(Math.abs(px(sim) - BEAM.x - 0.6) - 0.5) < 0.1)
})
test('whoever has pulled the cord stays under the middle, clear of the loads', () => {
  for (const dir of [-1, 1]) {
    const sim = startNight('beam', NIGHT, { set: 3.6 })
    pull(sim, 'beam')
    const x = px(sim)
    play(sim, () => ({ dir, jump: true }), (s) => s.over, 5)
    assert.equal(sim.over, 'night')
    assert.ok(Math.abs(px(sim) - x) < 0.35, `${px(sim) - x} m`)
  }
})
test('the gate stays shut without a pull', () => {
  const sim = startNight('beam', NIGHT, { set: winning('beam', NIGHT) })
  play(sim, () => ({ dir: 1, jump: true }), (s) => isPast(s, 'beam'), 12)
  assert.ok(!isPast(sim, 'beam') && px(sim) < BEAM.x + BEAM.gate)
})
test('every wrong idea of the task loses', () => {
  for (const q of nightsOf('beam', 60)) for (const [name, idea] of Object.entries(task.wrong)) {
    const set = settings(task, q).reduce((best, at) => (Math.abs(at - idea(q)) < Math.abs(best - idea(q)) ? at : best))
    assert.ok(!winsAt(task, q, set), `${name} at ${JSON.stringify(q)}`)
  }
})
