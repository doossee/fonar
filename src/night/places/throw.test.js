import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px, walkTo } from '../bot.js'
import { HALF, PEBBLES, THROW, createThrow, isDecided, pebblesAt, releaseBox, runTime, stepThrow, tossPebbles } from '../throw.js'
import { goToTool, isPast, pull, setTo, startNight, walkOn } from '../solver.js'
import { answer, nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { SHIELD } from '../tasks/throw.js'
import { TASKS } from '../tasks/index.js'
import { DT } from '../units.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'

checkPlace('throw')

const task = TASKS.throw
// Lets the box go and steps on for so many seconds, `see(thrower, events)` after every step.
function thrown(q, set, seconds, see = () => {}) {
  const thrower = createThrow({ q, set, outcome: null }), told = []
  releaseBox(thrower, set)
  for (let i = 0; i < seconds / DT; i++) {
    const events = stepThrow(thrower, set, DT)
    told.push(...events)
    see(thrower, events)
  }
  return { thrower, told }
}

test('the box comes down to the rim exactly where the law says, or strikes the shield before', () => {
  const random = randomFrom('box flies')
  for (const q of nightsOf('throw', 200)) {
    const set = anyOf(random, settings(task, q)), { at, shield, time } = task.outcome(q, set)
    let before = null, passed = null
    thrown(q, set, 4, (thrower) => {
      if (!passed && isDecided(thrower)) passed = [before, { ...thrower.box }, thrower]
      if (thrower.state === 'flies') before = { ...thrower.box }
    })
    const [last, , { at: moment }] = passed, told = `${JSON.stringify(q)} ${set}`
    assert.ok(last.x <= at + 1e-9 && at - last.x <= set * DT * 1.01, `${told}: ${last.x}, ${at}`)
    assert.ok(Math.abs(moment - (shield ? at / set : time)) < 1e-9, told)
    assert.ok(last.y > -q.h, told)
  }
})
test('the box is at the end of the belt with exactly the speed that was set, after a short run', () => {
  for (const set of settings(task, task.first[0])) {
    assert.ok(runTime(set) < 1.5)
    const places = []
    thrown({ h: 4, x: 6 }, set, 3, ({ state, box }) => { if (state === 'flies') places.push(box.x) })
    assert.ok(places[0] >= 0 && places[0] <= set * DT + 1e-9)
    assert.ok(Math.abs(places[1] - places[0] - set * DT) < 1e-9)
  }
})
test('a box that has just missed springs off the rim to the side on which it was wrong, and falls beside the bucket', () => {
  for (const q of nightsOf('throw', 60)) for (const way of [-1, 1]) {
    const wins = settings(task, q).filter((set) => winsAt(task, q, set)), set = nearest(task, q, way < 0 ? wins[0] - 0.1 : wins.at(-1) + 0.1), { at } = task.outcome(q, set)
    if (winsAt(task, q, set) || Math.abs(at - q.x) >= THROW.half + HALF) continue
    let level = null
    const { thrower, told } = thrown(q, set, 5, ({ state, box }) => { if (state === 'astray' && box.y < -q.h - THROW.tall) level ??= box.x })
    assert.ok(told.includes('rim') && !told.includes('boxed'))
    assert.ok((level - q.x) * way > THROW.half + HALF, `${JSON.stringify(q)} ${set}: ${level}`)
    assert.equal(thrower.state, 'gone')
    assert.equal(told.filter((event) => event === 'sinks').length, 1)
  }
})
test('no lost box goes through the shield or the far wall, and none moves the bucket or the bridge', () => {
  const random = randomFrom('lost boxes')
  for (const q of nightsOf('throw', 80)) {
    const set = anyOf(random, settings(task, q).filter((one) => !winsAt(task, q, one)))
    const { thrower } = thrown(q, set, 6, ({ box }) => {
      assert.ok(box.x <= THROW.bank - HALF + 1e-9)
      if (box.y + THROW.size > -q.h - THROW.below) assert.ok(box.x <= q.x + SHIELD + set * DT + 1e-9)
    })
    assert.deepEqual([thrower.caught, thrower.bridge, thrower.state], [0, 0, 'gone'])
  }
})
test('a caught box stays between the walls of the bucket and lies there after a reload as well', () => {
  for (const q of task.first) {
    const set = winning('throw', q), { thrower, told } = thrown(q, set, 9), again = createThrow({ q, set, outcome: task.outcome(q, set) })
    assert.ok(Math.abs(thrower.box.x - q.x) <= THROW.half - HALF + 1e-9, JSON.stringify(q))
    assert.deepEqual(told, ['boxed', 'unlocks'])
    assert.equal(thrower.bridge, 1)
    assert.ok(Math.abs(again.box.x - thrower.box.x) < 1e-9 && Math.abs(again.box.y - thrower.box.y) < 1e-9)
  }
})
test('both pebbles are at one height all the time, the thrown one goes on by equal steps, and they strike the ground at once', () => {
  const thrower = createThrow({ q: task.first[0], set: 2, outcome: null }), marks = Array.from({ length: 5 }, (_, i) => pebblesAt(i * PEBBLES.each))
  marks.slice(1).forEach(({ x }, i) => assert.ok(Math.abs(x - marks[i].x - 0.3) < 1e-9))
  assert.ok(tossPebbles(thrower) && !tossPebbles(thrower))
  let patters = 0, lands = null
  for (let i = 0; i < 60 * 6; i++) if (stepThrow(thrower, 2, DT).includes('patter')) [patters, lands] = [patters + 1, (i + 1) * DT]
  assert.equal(patters, 1)
  assert.ok(Math.abs(lands - 0.495) < 0.02)
  assert.deepEqual([thrower.pebbles.state, thrower.pebbles.marks, thrower.state], ['ready', 5, 'ready'])
})
test('the experiment does not use up the night and opens nothing', () => {
  const sim = startNight('throw', task.first[0]), events = []
  walkTo(sim, THROW.edge + THROW.tries)
  play(sim, () => ({ use: true }), () => true)
  play(sim, () => ({}), (s) => { events.push(...s.events); return false }, 5)
  assert.ok(events.includes('patter') && !events.includes('pulled'))
  assert.equal(sim.tasks.throw.state, 'set')
  assert.equal(sim.thrower.bridge, 0)
})
test('nobody gets over the pit before the bridge lies', () => {
  for (const early of [0, 0.15, 0.3, 0.5]) {
    const sim = startNight('throw', task.first[0])
    sim.player.setTranslation({ x: THROW.edge - 3, y: sim.player.translation().y }, true)
    play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > THROW.edge - early }), (s) => s.over || isPast(s, 'throw'), 9)
    assert.equal(sim.over, 'died')
  }
})
test('whoever waits at the edge or hops there while the bridge comes is not pushed away and gets across', () => {
  const q = task.first[0]
  for (const jump of [false, true]) {
    const sim = startNight('throw', q)
    goToTool(sim, 'throw')
    setTo(sim, 'throw', winning('throw', q))
    pull(sim, 'throw')
    walkTo(sim, THROW.edge - 0.6)
    wait(sim, 0.4)
    const stood = px(sim)
    play(sim, (s) => ({ jump: jump && s.grounded }), (s) => s.thrower.bridge === 1, 12)
    assert.ok(Math.abs(px(sim) - stood) < 0.15 && !sim.over, `${px(sim) - stood}`)
    assert.ok(walkOn(sim, 'throw') && !sim.over)
  }
})
test('the setting is locked once the cord has been pulled', () => {
  const sim = startNight('throw', task.first[0])
  goToTool(sim, 'throw')
  setTo(sim, 'throw', 3)
  pull(sim, 'throw')
  goToTool(sim, 'throw')
  play(sim, () => ({ use: true }), () => true)
  wait(sim, 0.1)
  assert.equal(sim.hold, null)
  assert.equal(sim.tasks.throw.set, 3)
})
test('whoever walks on the moment the box is in the bucket finds the bridge there', () => {
  for (const q of nightsOf('throw', 8)) {
    const sim = startNight('throw', q)
    goToTool(sim, 'throw')
    setTo(sim, 'throw', answer(TASKS.throw, q))
    pull(sim, 'throw')
    assert.ok(play(sim, () => ({}), (s) => s.tasks.throw.state === 'won', 20))
    play(sim, () => ({ dir: 1 }), (s) => s.over || isPast(s, 'throw'), 12)
    assert.equal(sim.over, null, JSON.stringify(q))
    assert.ok(isPast(sim, 'throw'))
  }
})
test('the pebbles never fall on the hero, who has stepped back from the post', () => {
  const sim = startNight('throw', TASKS.throw.first[0])
  walkTo(sim, THROW.edge + THROW.tries)
  play(sim, () => ({ use: true }), () => true)
  assert.ok(play(sim, () => ({}), (s) => s.thrower.pebbles.state === 'lies', 4))
  assert.ok(px(sim) < THROW.edge + THROW.tries - 0.5)
})
