import test from 'node:test'
import assert from 'node:assert/strict'
import { AREA, jumpFrom, play, px, startAt, walkTo } from './bot.js'
import { DT, G } from './units.js'
import { stepSim } from './sim.js'
import { STAR, climb, createStar, letGo, pullOf, roundSpeed, stepStar, takePole } from './star.js'

// Slides from a mark on the left pole and flies until the hands have a pole again or there is no way back.
function flyFrom(mark) {
  const star = createStar()
  takePole(star, -1, -STAR.bank, STAR.step)
  const run = (until, limit = 20) => { for (let t = 0; t < limit && !until(); t += DT) stepStar(star, 0, DT) }
  run(() => star.state === 'hold')
  while (star.mark < mark) climb(star)
  run(() => Math.abs(star.y - mark * STAR.step) < 1e-9)
  letGo(star)
  run(() => star.last)
  return star
}
test('the pull of the star is four times weaker twice as far away', () => {
  assert.equal(Math.hypot(pullOf(2, 0).x), 20)
  assert.equal(Math.hypot(pullOf(0, 4).y), 5)
})
test('only one height leads to the other pole, and it is the one that gives the speed of the circle', () => {
  const ends = Array.from({ length: STAR.marks }, (_, i) => flyFrom(i + 1).last)
  assert.deepEqual(ends.map(({ why }) => why), ['burns', 'back', 'back', 'caught', 'hits', 'hits', 'hits', 'deep'])
  const right = ends[3]
  assert.ok(Math.abs(right.v - Math.sqrt(2 * G * 4 * STAR.step)) < 0.05, `${right.v}`)
  assert.ok(Math.abs(right.v - roundSpeed(STAR.far)) < 0.08)
  assert.ok(Math.abs(right.across - STAR.far) < 0.15, `${right.across}`)
})
test('whoever is caught comes to rest as high as they began, and climbs down to the bank', () => {
  const star = flyFrom(4)
  for (let i = 0; i < 120; i++) stepStar(star, 0, DT)
  assert.deepEqual([star.state, star.side, star.mark], ['hold', 1, 4])
  let event = null
  for (let i = 0; i < 240 && event !== 'off'; i++) event = stepStar(star, 1, DT)
  assert.equal(event, 'off')
  assert.ok(Math.abs(star.x - STAR.bank) < 1e-6 && Math.abs(star.y - STAR.step) < 1e-6)
})
test('the way back from the other pole is the same', () => {
  const star = flyFrom(4)
  for (let i = 0; i < 120; i++) stepStar(star, 0, DT)
  letGo(star)
  star.last = null
  for (let i = 0; i < 400 && !star.last; i++) stepStar(star, 0, DT)
  assert.equal(star.last.why, 'caught')
  assert.equal(star.side, -1)
})

// The hero on the left bank takes the pole, climbs to the mark and lets go.
const press = (sim, key) => play(sim, () => ({ [key]: true }), () => true)
const rests = (sim) => sim.star.state === 'hold' && Math.abs(sim.star.y - sim.star.mark * STAR.step) < 1e-6
function leap(mark, from = STAR.x - STAR.bank) {
  const sim = startAt('star')
  assert.ok(walkTo(sim, from))
  press(sim, 'use')
  assert.ok(play(sim, () => ({}), rests, 3), 'the hero does not come to the pole')
  while (sim.star.mark < mark) press(sim, 'jump')
  play(sim, () => ({}), rests, 5)
  press(sim, 'use')
  assert.ok(play(sim, () => ({}), (s) => s.star.last, 8), 'the flight has no end')
  return sim
}
test('from the fourth mark the hero flies round the star and walks on, on the other bank', () => {
  const sim = leap(4)
  assert.equal(sim.over, null)
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => s.checkpoint === AREA.drum, 12), `stays at ${px(sim)}`)
})
test('whoever starts too low comes back to their own pole, who starts lowest burns, who starts higher is lost', () => {
  for (const mark of [2, 3]) {
    const sim = leap(mark)
    assert.equal(sim.over, null)
    assert.ok(play(sim, () => ({}), rests, 3))
    assert.equal(sim.star.side, -1)
    assert.ok(play(sim, () => ({ dir: -1 }), (s) => s.star.state === 'free' && s.grounded, 4))
  }
  for (const mark of [1, 5, 8]) assert.equal(leap(mark).over, 'died', `mark ${mark}`)
})
test('whoever lets go between two marks slides from the one to which they climb', () => {
  const star = createStar()
  takePole(star, -1, -STAR.bank, STAR.step)
  while (star.state !== 'hold') stepStar(star, 0, DT)
  while (star.mark < 4) climb(star)
  while (star.y < 3.4 * STAR.step) stepStar(star, 0, DT)
  letGo(star)
  assert.equal(climb(star), false)
  const events = []
  while (!star.last) events.push(stepStar(star, -1, DT))
  assert.deepEqual(events.filter(Boolean), ['slide', 'taken', 'caught'])
  assert.equal(star.last.h, 4 * STAR.step)
})
test('the ice lets the hero slide as fast as they would fall', () => {
  for (let mark = 1; mark <= STAR.marks; mark++) {
    const { h, v } = flyFrom(mark).last
    assert.equal(h, mark * STAR.step)
    assert.ok(Math.abs(v - Math.sqrt(2 * G * h)) < 1e-9)
  }
})
test('whoever steps off the edge, however slowly, finds the pole', () => {
  for (const side of [-1, 1]) for (const gap of [0.05, 0.2, 0.35, 0.5, 0.65]) for (const held of [0.1, 0.2, 0.3, 9]) {
    const sim = startAt(side < 0 ? 'star' : 'drum')
    walkTo(sim, STAR.x + side * (STAR.wall + gap))
    for (let t = 0; t < 6 && sim.star.state !== 'hold'; t += DT) stepSim(sim, { dir: t % 1 < held ? -side : 0 })
    assert.equal(sim.over, null, `side ${side}, ${gap} m before the edge, ${held} s`)
    assert.ok(sim.star.state === 'hold' || sim.grounded)
  }
})
test('nobody gets over the pit on foot or in a jump, and the star does not pull a hero off the ground', () => {
  for (const edge of [STAR.x - STAR.wall - 0.9, STAR.x - STAR.wall - 0.15, Infinity]) {
    const sim = startAt('star')
    play(sim, (s) => (s.star.state === 'free' ? jumpFrom(edge)(s) : { dir: 1, use: rests(s) }), (s) => s.over || s.checkpoint > AREA.star, 14)
    assert.equal(sim.over, 'died', `${edge}`)
  }
  const still = startAt('star')
  walkTo(still, STAR.x - STAR.wall - 0.6)
  play(still, () => ({}), () => false, 0.5)
  const x = px(still)
  play(still, () => ({}), () => false, 4)
  assert.ok(Math.abs(px(still) - x) < 0.01, `slid ${px(still) - x} m`)
})
