import test from 'node:test'
import assert from 'node:assert/strict'
import { play, px } from '../bot.js'
import { goToTool, isPast, playNight, pull, startNight, wait, walkOn } from '../solver.js'
import { nearest, night, randomFrom, rightSecond, settings, winsAt } from '../tasks/draw.js'
import { TASKS } from '../tasks/index.js'
import { DT } from '../units.js'
import { HANDS } from './hands.js'

export { wait }
export const nightsOf = (id, count, seed = 11) => Array.from({ length: count }, (_, n) => night(TASKS[id], seed, n))
export const anyOf = (random, list) => list[random.below(list.length)]
export const winning = (id, q) => settings(TASKS[id], q).find((at) => winsAt(TASKS[id], q, at))
// A hero with the hands on the tool.
export function held(id) {
  const sim = startNight(id, TASKS[id].first[0])
  goToTool(sim, id)
  wait(sim, 0.3)
  play(sim, () => ({ use: true }), () => true)
  assert.equal(sim.hold?.id, id)
  return sim
}

// What has to be true of every place whose machine is set once and started with the cord. The place needs its `hands`, see hands.js.
export function checkPlace(id) {
  const task = TASKS[id], nights = (count, seed) => nightsOf(id, count, seed)
  // A setting that loses and one that lies next to the winning ones.
  const losing = (q) => settings(task, q).filter((set) => !winsAt(task, q, set))
  const nearMiss = (q) => losing(q).find((set) => winsAt(task, q, nearest(task, q, set + task.dial.step)))
  test(`${id}: whoever calculates with what can be read passes three nights and the first ones`, () => {
    for (const q of [...nights(4, 5).slice(1), ...task.first]) {
      const sim = playNight(id, q)
      assert.equal(sim.over, null, JSON.stringify(q))
      assert.ok(isPast(sim, id), `${JSON.stringify(q)}, player at ${px(sim)}`)
    }
  })
  test(`${id}: whoever guesses passes exactly when the setting is right`, () => {
    const random = randomFrom(`guesses at ${id}`)
    for (const [i, q] of nights(20).entries()) {
      const near = i % 3 === 0 ? nearMiss(q) : null, sim = playNight(id, q, () => near ?? anyOf(random, settings(task, q)))
      const wins = winsAt(task, q, sim.tasks[id].set)
      assert.equal(isPast(sim, id), wins, `${JSON.stringify(q)}, set ${sim.tasks[id].set}`)
      assert.equal(sim.over, wins ? null : 'night')
    }
  })
  if (task.second) test(`${id}: nothing passes with the second dial at a wrong setting`, () => {
    const random = randomFrom(`second at ${id}`)
    for (const q of nights(6, 41)) {
      const second = anyOf(random, settings({ dial: task.second }, q).filter((one) => one !== rightSecond(task, q)))
      const sim = playNight(id, q, undefined, second)
      assert.equal(sim.over, 'night', `${JSON.stringify(q)}, second ${second}`)
      assert.ok(!isPast(sim, id))
    }
  })
  test(`${id}: no keys lead past a lost night`, () => {
    const random = randomFrom(`keys at ${id}`)
    for (let run = 0; run < 60; run++) {
      const q = night(task, 21, run), sim = startNight(id, q, { set: run % 2 ? nearMiss(q) : anyOf(random, losing(q)) })
      HANDS[id].measure?.(sim)
      play(sim, () => ({}), (s) => HANDS[id].known?.(s) ?? true, 20)
      pull(sim, id)
      assert.equal(sim.tasks[id].state, 'runs')
      let dir = 1, jump = true
      play(sim, (s) => {
        if (random.below(20) === 0) [dir, jump] = [random.below(4) ? 1 : random.below(3) - 1, random.below(3) > 0]
        return { dir, jump: jump && s.grounded, use: random.below(30) === 0 }
      }, (s) => s.over, 45)
      // Where there is a pit, whoever runs on falls into it before the night goes out.
      assert.ok(['night', 'died'].includes(sim.over), `run ${run}`)
      assert.ok(!isPast(sim, id), `run ${run}`)
    }
  })
  test(`${id}: random keys before and after the cord open the way only by a won night`, () => {
    const random = randomFrom(`play at ${id}`)
    for (let run = 0; run < 20; run++) {
      const sim = startNight(id, night(task, 31, run))
      let dir = 1, jump = false
      play(sim, (s) => {
        if (random.below(40) === 0) [dir, jump] = [random.below(3) - 1, random.below(2) > 0]
        return { dir, jump, use: random.below(50) === 0 }
      }, (s) => s.over || isPast(s, id), 60)
      if (isPast(sim, id)) assert.equal(sim.tasks[id].state, 'won', `run ${run}`)
    }
  })
  test(`${id}: a solved night stands as it was won and the way is open`, () => {
    for (const q of task.first.slice(0, 3)) {
      const set = settings(task, q).find((at) => winsAt(task, q, at)), outcome = task.outcome(q, set)
      const sim = startNight(id, q, { set, outcome })
      assert.ok(walkOn(sim, id) && !sim.over, JSON.stringify(q))
      assert.equal(sim.tasks[id].set, set)
    }
  })
  if (task.dial.tool !== 'irons') checkHold(id)
}

// A shoe or a crank in the hands.
function checkHold(id) {
  const task = TASKS[id], { dial } = task, { way: more = 1 } = HANDS[id], all = settings(task, task.first[0])
  // The tool is parked at one end of the dial, `away` is the arrow that leads to the other one.
  const parked = startNight(id, task.first[0]).tasks[id].set, end = parked === all[0] ? all.at(-1) : all[0], away = parked === all[0] ? more : -more
  const run = (sim, seconds) => play(sim, () => ({ dir: away }), () => false, seconds)
  test(`${id}: a held arrow runs slowly at first, so that one can stop at a notch`, () => {
    const sim = held(id), moved = () => { const was = sim.tasks[id].set; run(sim, 1); return Math.round(Math.abs(sim.tasks[id].set - was) / dial.step) }
    const [first, , third] = [moved(), moved(), moved()]
    // A short dial comes to its end in less than three seconds.
    assert.ok(first >= 3 && first <= 9 && (third > 2 * first || sim.tasks[id].set === end), `${first}, ${third}`)
  })
  test(`${id}: one tap is one notch in either direction, however long the tap lasts below a third of a second`, () => {
    const sim = held(id)
    run(sim, 1)
    wait(sim, 0.1)
    for (const seconds of [DT, 0.1, 0.3]) for (const way of [1, 1, -1]) {
      const before = sim.tasks[id].set
      play(sim, () => ({ dir: way * more }), () => false, seconds - DT / 2)
      wait(sim, 0.1)
      assert.ok(Math.abs(sim.tasks[id].set - before - way * dial.step) < 1e-9, `${seconds} s: ${before} to ${sim.tasks[id].set}`)
    }
  })
  test(`${id}: a held arrow runs to the end of the dial and stops there`, () => {
    const sim = held(id)
    assert.ok(play(sim, () => ({ dir: away }), (s) => s.tasks[id].set === end, 20))
    run(sim, 1)
    assert.equal(sim.tasks[id].set, end)
    assert.ok(sim.hold)
  })
  test(`${id}: E and the jump let go, and the jump does not make the hero jump`, () => {
    for (const key of ['use', 'jump']) {
      const sim = held(id), { y } = sim.player.translation()
      play(sim, () => ({ [key]: true }), () => true)
      assert.equal(sim.hold, null)
      wait(sim, 0.2)
      assert.ok(Math.abs(sim.player.translation().y - y) < 0.05)
      const { set } = sim.tasks[id]
      run(sim, 0.6)
      assert.equal(sim.tasks[id].set, set)
    }
  })
}
