import test from 'node:test'
import assert from 'node:assert/strict'
import { G } from './units.js'
import { PLAYER } from './world.js'
import { play, px, startAt, walkTo } from './bot.js'
import { WHEEL, hookAngle } from './wheel.js'

const press = (sim) => { for (const use of [true, false]) play(sim, () => ({ use }), () => true) }
// Rides the bucket with everything set and steers in the flight with `dir`, `late` seconds after it has begun.
function ride(pulley, hour, dir, late = 0) {
  const sim = startAt('wheel')
  Object.assign(sim.wheel, { choice: WHEEL.pulleys.indexOf(pulley), pulley, set: WHEEL.hours.indexOf(hour), hand: hookAngle(hour) })
  const { y } = sim.player.translation()
  sim.player.setTranslation({ x: WHEEL.x - 0.3, y }, true)
  play(sim, () => ({}), () => false, 0.1)
  press(sim)
  assert.ok(play(sim, () => ({}), (s) => s.wheel.last, 12), `pulley ${pulley}, hour ${hour}: the ride has no end`)
  play(sim, (s) => ({ dir: s.path.time < late ? 0 : dir }), (s) => s.path.done, 5)
  return sim
}
const onWall = (sim) => px(sim) > WHEEL.x + WHEEL.wall && sim.player.translation().y > WHEEL.y + WHEEL.ledge
// On the largest and the smallest pulley the ride ends before the hook comes out, so the hour does not matter there.
const HOURS = { 1.2: [3], 0.6: [3] }
for (const pulley of WHEEL.pulleys) test(`the wheel with the belt on ${pulley} m throws the hero onto the wall only at the right moment`, () => {
  for (const hour of HOURS[pulley] ?? WHEEL.hours) for (const dir of hour > 2 && hour < 12 ? [1] : [-1, 1]) {
    const sim = ride(pulley, hour, dir), right = pulley === 0.75 && hour === 3 && dir === 1
    assert.equal(onWall(sim), right, `hour ${hour}, dir ${dir}: ${px(sim)}`)
    assert.equal(sim.over, null, `hour ${hour}, dir ${dir}`)
  }
})
test('a slow wheel drops its rider near the top, a fast one breaks the floor, the hook throws along the tangent', () => {
  const slow = ride(1.2, 3, 0).wheel.last, fast = ride(0.6, 3, 0).wheel.last
  assert.equal(slow.why, 'slips')
  assert.ok(slow.v < Math.sqrt(G * WHEEL.r))
  assert.equal(fast.why, 'floor')
  assert.ok(PLAYER.mass * (fast.v ** 2 / WHEEL.r + G) > WHEEL.floor)
  for (const [hour, x, y] of [[12, -1, 0], [2, -0.5, 0.866], [3, 0, 1], [5, 0.866, 0.5]]) {
    const { wheel: { last }, path: { v } } = ride(0.75, hour, 0)
    assert.equal(last.why, 'hook')
    assert.ok(Math.abs(last.v - (WHEEL.belt * WHEEL.r) / 0.75) < 0.01)
    assert.ok(Math.hypot(v.x / last.v - x, v.y / last.v - y) < 0.07, `hour ${hour}: ${v.x}, ${v.y}`)
  }
})
test('the hero leaves the wheel without a jump, and does not turn over where the wheel lets them out at the bottom', () => {
  const thrown = startAt('wheel'), low = startAt('wheel')
  for (const [sim, hour] of [[thrown, 3], [low, 6]]) {
    Object.assign(sim.wheel, { choice: 2, pulley: 0.75, set: WHEEL.hours.indexOf(hour), hand: hookAngle(hour) })
    sim.player.setTranslation({ x: WHEEL.x - 0.3, y: sim.player.translation().y }, true)
    play(sim, () => ({}), () => false, 0.1)
    press(sim)
  }
  const ways = [], at = ({ player }) => player.translation()
  let last = at(thrown)
  play(thrown, () => ({}), (s) => { ways.push(Math.hypot(at(s).x - last.x, at(s).y - last.y)); last = at(s); return s.thrown }, 12)
  assert.ok(Math.abs(ways.at(-1) - ways.at(-2)) < 0.005, `${ways.slice(-2)}`)
  play(low, () => ({}), (s) => s.thrown, 12)
  play(low, () => ({}), ({ ownFrame }) => {
    const turn = ownFrame?.angle ?? 0
    assert.ok(Math.min(turn, 2 * Math.PI - turn) < 0.3, `${turn}`)
    return !ownFrame
  }, 2)
})
test('whoever is thrown up rises exactly as high as the speed says', () => {
  for (const pulley of [0.9, 0.75]) {
    const { path: { from, top, v } } = ride(pulley, 3, 0)
    assert.ok(Math.abs(top - from.y - v.y ** 2 / (2 * G)) < 0.005, `pulley ${pulley}: ${top - from.y}`)
  }
})
test('the flight from the wheel forgives a late hand on the arrow', () => {
  for (const late of [0.15, 0.3]) assert.ok(onWall(ride(0.75, 3, 1, late)), `after ${late} s`)
})
test('the handles shift the belt and turn the hand, the bucket comes back and takes the hero again', () => {
  const sim = startAt('wheel')
  walkTo(sim, WHEEL.shifter)
  for (let i = 0; i < 2; i++) press(sim)
  walkTo(sim, WHEEL.crank)
  for (let i = 0; i < 2; i++) press(sim)
  assert.equal(WHEEL.pulleys[sim.wheel.choice], 0.75)
  assert.equal(WHEEL.hours[sim.wheel.set], 2)
  for (let i = 0; i < 2; i++) {
    walkTo(sim, WHEEL.x)
    press(sim)
    assert.equal(sim.wheel.state, 'board')
    assert.ok(play(sim, () => ({}), (s) => s.wheel.state === 'ready', 16))
  }
})
