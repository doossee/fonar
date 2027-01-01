import test from 'node:test'
import assert from 'node:assert/strict'
import { ASIDE, BALLS, bounce, createBalls, partsWith, stepBalls, trySwing } from '../balls.js'
import { play, px, walkTo } from '../bot.js'
import { DRUM, createDrum, fallSpeed, flightAt, hopAt, letGoBough, planOf, pullDrum, stepDrum } from '../drum.js'
import { createNights, noteEvent } from '../nights.js'
import { isPast, playNight, pull, setTo, startNight, walkOn } from '../solver.js'
import { BOUGH, CHILD, REACH } from '../tasks/drum.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { DT } from '../units.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'
import { hands } from './drum.hands.js'

const id = 'drum', task = TASKS[id], first = task.first[0]
checkPlace(id)

const use = (sim) => play(sim, () => ({ use: true }), () => true)
// Lets the machine alone run after the pull, until it does something for good.
function jump(q, set, dt = DT) {
  const drum = createDrum({ q, set }), events = [], seen = { top: 0, bend: 0 }
  pullDrum(drum, set, 0.4)
  for (let n = 0; n < 20000 && !['hang', 'land'].includes(drum.state); n++) {
    events.push(...stepDrum(drum, 0, dt))
    seen.top = Math.max(seen.top, drum.feet)
    seen.bend = Math.max(seen.bend, drum.bend)
  }
  return { drum, events, ...seen }
}

test('the blow keeps the momentum and the energy, and both part as fast as they have met', () => {
  for (const q of nightsOf(id, 100)) for (const set of [0, 40, 126]) {
    const M = q.own + set, { v, up, after } = planOf(q, set)
    assert.ok(Math.abs(M * v - CHILD * v - (CHILD * up + M * after)) < 1e-9)
    assert.ok(Math.abs((M + CHILD) * v * v - M * after ** 2 - CHILD * up ** 2) < 1e-8)
    assert.ok(Math.abs(up - after - 2 * v) < 1e-9)
  }
})
test('the feet come exactly as high as the outcome says, whatever the steps of the world', () => {
  const random = randomFrom('flights')
  for (const [i, q] of nightsOf(id, 120).entries()) for (const dt of [DT, 0.0213, 0.002]) {
    const set = i % 2 ? winning(id, q) : anyOf(random, settings(task, q)), { rise } = task.outcome(q, set), wins = winsAt(task, q, set), { drum, events, top } = jump(q, set, dt)
    const plan = planOf(q, set)
    assert.ok(Math.abs(flightAt({ ...plan, meets: null }, plan.tops).feet - rise) < 1e-9)
    assert.deepEqual(events.filter((e) => e !== 'thud'), ['falls', 'boom', 'thrown', ...(wins ? ['bough'] : [rise > BOUGH ? 'slipped' : 'tops', 'landed'])])
    assert.equal(drum.state, wins ? 'hang' : 'land')
    if (wins) assert.ok(Math.abs(drum.feet - rise) < 1e-9 && Math.abs(rise - BOUGH) <= REACH + 1e-9)
    else if (rise < BOUGH) assert.ok(Math.abs(top - Math.max(rise, q.h)) < 10 * dt * dt, `${top} for ${rise}`) // A light drum does not even throw back to its own height.
    else assert.ok(top > BOUGH && top < BOUGH + 0.27, `${top}`)
  }
})
test('whoever comes too fast is stopped softly by the bough, which gives way a little', () => {
  const fast = nightsOf(id, 120).filter((q) => planOf(q, 126).past > 2)
  assert.ok(fast.length > 20, `${fast.length}`)
  for (const q of fast) {
    const plan = planOf(q, 126), { bend } = jump(q, 126)
    assert.ok(bend > 0.02 && bend < 0.2, `${plan.past}: ${bend}`)
    for (let t = plan.meets - 0.02; t < plan.meets + plan.stops + 0.1; t += 0.001) {
      const a = flightAt(plan, t), b = flightAt(plan, t + 0.001)
      assert.ok(Math.abs(b.feet - a.feet) < 0.011 && Math.abs(b.vy - a.vy) < 0.4)
    }
  }
})
test('nothing jumps on the way from the cord to the bough', () => {
  for (const q of nightsOf(id, 20)) {
    const set = winning(id, q), drum = createDrum({ q, set }), step = 1 / 500, fastest = 2.6 * fallSpeed(q)
    pullDrum(drum, set, -0.4)
    for (let was = { ...drum }; drum.state !== 'hang'; was = { ...drum }) {
      stepDrum(drum, 0, step)
      assert.ok(Math.abs(drum.feet - was.feet) < fastest * step + 1e-6 && Math.abs(drum.y - was.y) < fastest * step + 1e-6 && Math.abs(drum.x - was.x) < 3 * step, `${was.state} to ${drum.state}`)
    }
  }
})
test('a drum alone hops lower and lower and comes to rest', () => {
  for (const v of [-6, -1, 0.3, 1.8, 3]) {
    let top = Infinity, high = 0, hits = 0
    for (let t = 0; t < 4; t += 0.002) {
      const now = hopAt(v, t)
      assert.ok(now.y >= -1e-9)
      if (now.hits > hits) [top, high, hits] = [high, 0, now.hits]
      high = Math.max(high, now.y)
      assert.ok(high <= top + 1e-9)
    }
    assert.deepEqual([hopAt(v, 4).y, hopAt(v, 4).v], [0, 0])
  }
})
test('the balls meet with 1 m/s each and part with 2, by turns with 1 and with 3 kg on the left', () => {
  assert.deepEqual([partsWith(0), partsWith(1)], [[-1, 1], [0, 2]])
  assert.deepEqual(bounce(3, 1, 1, -1), [0, 2])
  for (const dt of [DT, 0.0213]) {
    const balls = createBalls(), met = []
    for (let round = 0; round < 4; round++) {
      assert.ok(trySwing(balls) && !trySwing(balls))
      let before = 0
      for (let i = 0; i < 400; i++) {
        const u = balls.u, events = stepBalls(balls, dt)
        before = Math.max(before, u)
        assert.ok(balls.b - balls.a > -1e-9)
        if (events.includes('clicks')) met.push([BALLS.left[balls.heavy], Math.round(before * 50) / 50, Math.round(balls.u * 50) / 50, Math.round(balls.v * 50) / 50])
      }
      assert.equal(balls.state, 'held')
      assert.ok(Math.abs(balls.b - ASIDE * (balls.heavy ? 2 : 1)) < 1e-9 && Math.abs(balls.a + (balls.heavy ? 0 : ASIDE)) < 1e-9)
    }
    assert.deepEqual(met.map(([kg]) => kg), [1, 3, 1, 3])
    for (const [kg, , u, v] of met) assert.ok(Math.abs(u - (kg === 1 ? -1 : 0)) < 0.03 && Math.abs(v - (kg === 1 ? 1 : 2)) < 0.03)
  }
})
test('the experiment opens nothing and does not use up the night', () => {
  const sim = startNight(id, first)
  assert.ok(walkTo(sim, BALLS.x - BALLS.post))
  use(sim)
  assert.equal(sim.balls.state, 'swings')
  wait(sim, 4)
  assert.deepEqual([sim.balls.seen, sim.tasks[id].state, sim.drum.state], [[0], 'set', 'ready'])
})
test('at the bough the child goes hand over hand to the cliff, and whoever lets go can pull again', () => {
  for (const q of task.first.slice(0, 4)) {
    const sim = startNight(id, q)
    hands.toTool(sim)
    setTo(sim, id, winning(id, q))
    pull(sim, id)
    assert.ok(play(sim, () => ({}), (s) => s.drum.state === 'hang', 6))
    assert.equal(sim.tasks[id].state, 'won')
    wait(sim, 0.4)
    use(sim)
    assert.ok(play(sim, () => ({}), (s) => s.drum.state === 'ready' && s.grounded, 8))
    assert.equal(sim.over, null)
    assert.ok(walkOn(sim, id) && isPast(sim, id))
  }
  const drum = createDrum({ q: first, set: 0 })
  assert.equal(letGoBough(drum), false)
})
test('a drum too light or too heavy by one iron ends the night softly', () => {
  for (const q of nightsOf(id, 4)) for (const off of [-4, 4]) {
    const set = nearest(task, q, winning(id, q) + off)
    if (winsAt(task, q, set)) continue
    const sim = playNight(id, q, () => set)
    assert.deepEqual([sim.tasks[id].state, sim.over], ['missed', 'night'])
    assert.ok(Math.abs(px(sim) - DRUM.x) < DRUM.shaft)
  }
})
test('one gets onto the drum and off it at every height at which it hangs', () => {
  for (const h of [0.73, 1, 1.34]) {
    const sim = startNight(id, { h, own: 40 })
    hands.toCord(sim)
    assert.ok(Math.abs(px(sim) - DRUM.x) < DRUM.half - 0.2 && sim.grounded, `${h}`)
    assert.ok(play(sim, (s) => ({ dir: -1, jump: s.grounded }), (s) => px(s) < DRUM.x - 2, 6), `${h}: ${px(sim)}`)
  }
})
test('nobody climbs the cliff on foot, and nobody falls into the shaft', () => {
  for (const h of [0.73, 1.34]) {
    const sim = startNight(id, { h, own: 40 })
    play(sim, (s) => ({ dir: 1, jump: s.grounded }), () => false, 14)
    assert.ok(px(sim) < DRUM.x + DRUM.shaft && sim.player.translation().y > DRUM.low + h, `${px(sim)}`)
    assert.equal(sim.over, null)
  }
})
test('whoever comes back to a solved drum and pulls once more spoils no night', () => {
  const store = {}, nights = createNights({ getItem: (key) => store[key] ?? null, setItem: (key, value) => { store[key] = value } }, 5), { q } = nights.tonight(id), set = winning(id, q)
  nights.pull(id, set)
  nights.settle(id)
  // After a reload nothing has been tried in this world yet.
  const sim = startNight(id, q, { set, outcome: task.outcome(q, set) }), seen = []
  assert.equal(sim.tried ?? null, null)
  hands.toCord(sim)
  play(sim, (s) => ({ use: s.drum.state === 'ready' }), (s) => {
    for (const event of s.events) {
      noteEvent(nights, s, event)
      seen.push(event)
    }
    return s.drum.state === 'hang'
  }, 8)
  assert.ok(seen.includes('pulled') && seen.includes('bough'), `${seen}`)
  assert.ok(nights.isWon(id))
})
