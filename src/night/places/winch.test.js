import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { SCALES } from '../scales.js'
import { isPast, startNight, walkOn } from '../solver.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { BUFFER } from '../tasks/winch.js'
import { DT } from '../units.js'
import { UPPER } from '../way.js'
import { WINCH, createWinch, startWinch, stepWinch } from '../winch.js'
import { anyOf, checkPlace, nightsOf, wait } from './check.js'

checkPlace('winch')

const Q = { cabin: 23, h: 2.5, T: 2.9 }
const rideOut = (winch, seconds, each = () => {}) => {
  const events = []
  for (let t = 0; t < seconds; t += DT) {
    events.push(...stepWinch(winch, { wanted: null }, DT))
    each(winch)
  }
  return events
}
const boarded = (q, saved) => {
  const sim = startNight('winch', q, saved)
  goToCord(sim)
  return sim
}
const goToCord = (sim) => walkTo(sim, WINCH.x + WINCH.cord)

test('the cabin rises exactly as the law says and is judged at the stroke', () => {
  const random = randomFrom('winch rises')
  for (const q of nightsOf('winch', 200)) {
    const set = anyOf(random, settings(TASKS.winch, q)), winch = createWinch({ q, set, outcome: null }), { at, a, buffer } = TASKS.winch.outcome(q, set)
    startWinch(winch, set)
    let stroke = false, highest = 0
    for (let i = 0; !stroke && i < 60 * 6; i++) {
      stroke = stepWinch(winch, { wanted: null }, DT).includes('stroke')
      if (!stroke && !winch.buffered) assert.ok(Math.abs(winch.s - (a * winch.time ** 2) / 2) < 1e-9)
      highest = Math.max(highest, winch.s)
    }
    assert.ok(stroke && Math.abs(winch.mark - at) < 1e-9, JSON.stringify(q))
    if (!buffer) assert.ok(Math.abs(winch.s - at) < 1e-9)
    assert.equal(winch.state, winsAt(TASKS.winch, q, set) ? 'caught' : 'missed')
    // The roof stays below the beam.
    assert.ok(highest < q.h + BUFFER + 1.05 && highest + WINCH.roof < 7, `${JSON.stringify(q)}, set ${set}: ${highest}`)
  }
})
test('a missed cabin comes down softly and a caught one goes on to the bank', () => {
  for (const set of [588, 640, 1000]) {
    const winch = createWinch({ q: Q, set, outcome: null })
    startWinch(winch, set)
    let last = 0
    rideOut(winch, 12, ({ v }) => { last = Math.min(last, v) })
    assert.deepEqual([winch.state, winch.s, winch.v], ['missed', 0, 0])
    assert.ok(last >= -0.9 - 1e-9)
  }
  const winch = createWinch({ q: Q, set: 604, outcome: null })
  startWinch(winch, 604)
  assert.deepEqual(rideOut(winch, 12), ['stroke', 'counter', 'docks'])
  assert.deepEqual([winch.state, winch.s], ['open', WINCH.bank])
})
test('the scales show what the page promises, on the way up and on the way down', () => {
  const sim = startNight('winch', Q), shown = [], events = []
  walkTo(sim, SCALES.x)
  wait(sim, 0.4)
  assert.equal(sim.scales.reads, 343)
  play(sim, () => ({ use: true }), () => true)
  let high = 0
  play(sim, () => ({}), (s) => {
    events.push(...s.events)
    if (s.scales.part && shown.at(-1) !== s.scales.reads) shown.push(s.scales.reads)
    high = Math.max(high, s.scales.s)
    return s.scales.state === 'ready'
  }, 20)
  assert.deepEqual([shown, sim.scales.seen, high], [[378, 343, 308, 343, 378], { up: [378, 343, 308], down: [308, 343, 378] }, SCALES.rise])
  assert.ok(!events.includes('pulled'))
  assert.equal(sim.tasks.winch.state, 'set')
  assert.equal(sim.weighed, null)
})
test('the hero rides with the cabin, is not squeezed and steps out on the bank', () => {
  const sim = boarded(Q, { set: 604 })
  play(sim, () => ({ use: true }), () => true)
  play(sim, () => ({ dir: 1, jump: true }), (s) => {
    if (s.aboard !== null) assert.ok(Math.abs(s.player.translation().y - (UPPER + s.winch.s + 0.57)) < 0.2, `${s.player.translation().y} at ${s.winch.s}`)
    return s.winch.state === 'open'
  }, 15)
  assert.equal(sim.tasks.winch.state, 'won')
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => px(s) > WINCH.x + 2, 5))
  assert.equal(sim.over, null)
})
test('a wrong idea about the force loses the night', () => {
  const { dial, wrong } = TASKS.winch, tried = {}
  for (const q of nightsOf('winch', 40, 3)) for (const [name, idea] of Object.entries(wrong)) {
    const set = nearest(TASKS.winch, q, idea(q))
    if (set < dial.from || set > dial.to(q)) continue
    tried[name] = [...(tried[name] ?? []), winsAt(TASKS.winch, q, set)]
  }
  assert.ok(Object.keys(tried).length >= 4)
  for (const [name, wins] of Object.entries(tried)) assert.ok(!wins.includes(true), name)
})
test('the force is locked once the cord has been pulled', () => {
  const sim = boarded(Q, { set: 588 })
  play(sim, () => ({ use: true }), () => true)
  play(sim, () => ({ use: true, dir: -1 }), () => false, 1)
  assert.equal(sim.hold, null)
  assert.equal(sim.tasks.winch.set, 588)
})
test('the bank cannot be climbed from the shaft or from the roof of anything', () => {
  for (const jumps of [true, false]) {
    const sim = startNight('winch', Q)
    walkTo(sim, WINCH.x)
    let back = 0
    play(sim, (s) => ({ dir: back-- > 0 ? -1 : (back < -90 && (back = 25), 1), jump: jumps && s.grounded }), (s) => isPast(s, 'winch'), 20)
    assert.ok(!isPast(sim, 'winch'))
    assert.ok(sim.player.translation().y < UPPER + 2.4)
  }
})
test('after a won night the cabin fetches whoever waits, on both sides', () => {
  const q = Q, set = 604, sim = startNight('winch', q, { set, outcome: TASKS.winch.outcome(q, set) })
  assert.ok(walkOn(sim, 'winch'))
  // Back up the steps behind the bank.
  assert.ok(play(sim, (s) => ({ dir: -1, jump: s.grounded }), (s) => px(s) < WINCH.x + 1.9, 12))
  assert.ok(play(sim, () => ({}), (s) => s.winch.s === WINCH.bank, 12))
  walkTo(sim, WINCH.x)
  assert.ok(play(sim, () => ({}), (s) => s.winch.s === 0 && s.aboard === null, 12))
  walkTo(sim, WINCH.x - 2)
  assert.ok(px(sim) < WINCH.x - 1.5)
})
