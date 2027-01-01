import test from 'node:test'
import assert from 'node:assert/strict'
import { jumpFrom, play, px, walkTo } from '../bot.js'
import { VIEW_HEIGHT, VIEW_MIN_WIDTH, createCamera } from '../camera.js'
import { clockOf, createPebble, roundTime, shoot, stepPebble } from '../pebble.js'
import { calculate, goToTool, isPast, pull, setTo, startNight, walkOn } from '../solver.js'
import { STAR, createStar, drawCord, sits, stepStar, takePole } from '../star.js'
import { TASKS } from '../tasks/index.js'
import { randomFrom, settings, winsAt } from '../tasks/draw.js'
import { REACH } from '../tasks/star.js'
import { DT, G } from '../units.js'
import { anyOf, checkPlace, nightsOf, wait, winning } from './check.js'
import { place } from './star.js'

checkPlace('star')

const { outcome, first } = TASKS.star, NIGHT = first[2]
// The share of the picture above its middle, as look/hollow.js has it; that file needs a browser.
const HORIZON = 0.56
// Climbs onto the step, draws the cord and flies until the hands have a pole again or the flight has failed.
function flyFrom(q, set) {
  const star = createStar({ q, set })
  takePole(star, -1, -STAR.bank, 0.25)
  while (!sits(star)) stepStar(star, 0, DT)
  assert.equal(star.y, set)
  drawCord(star)
  for (let i = 0; i < 60 * 20 && !star.last; i++) stepStar(star, 0, DT)
  return star
}
test('the flight goes exactly as the law says, on every night and from every height', () => {
  const random = randomFrom('flights'), ends = { burns: ['burns'], near: ['flewby'], far: ['flewby'], caught: ['caught'], wall: ['hits', 'deep'] }
  for (const q of nightsOf('star', 150)) for (let i = 0; i < 4; i++) {
    const set = i ? anyOf(random, settings(TASKS.star, q)) : winning('star', q), law = outcome(q, set), { last } = flyFrom(q, set)
    assert.ok(ends[law.why].includes(last.why), `${JSON.stringify(q)}, step ${set}: ${last.why} is not ${law.why}`)
    assert.ok(Math.abs(last.v - Math.sqrt(2 * G * set)) < 1e-9)
    if (last.across !== null) assert.ok(Math.abs(last.across - law.at) < 0.01, `${last.across} ${law.at}`)
  }
})
test('whoever has flown by the pole flies on round the star and no pole is caught any more', () => {
  const star = flyFrom(NIGHT, 1.3), { across } = star.last
  assert.ok(across < STAR.far - REACH)
  let nearest = Infinity
  for (let i = 0; i < 60 * 4; i++) {
    assert.equal(stepStar(star, 0, DT), null)
    nearest = Math.min(nearest, Math.hypot(star.x + STAR.far, star.y))
  }
  assert.equal(star.state, 'flight')
  assert.ok(nearest < 0.1, 'the way does not lead by the first pole again')
})
test('whoever is caught comes to rest as high as they began', () => {
  const set = winning('star', NIGHT), star = flyFrom(NIGHT, set)
  for (let i = 0; i < 120; i++) stepStar(star, 0, DT)
  assert.deepEqual([star.state, star.side], ['hold', 1])
  assert.ok(Math.abs(star.y - set) < 0.2, `${star.y}`)
})
test('three pebbles: the first falls into the star, the second is gone, the third goes round and five beads give the time', () => {
  for (const q of [...first, ...nightsOf('star', 60)]) {
    const pebble = createPebble({ q, outcome: null }), events = []
    assert.ok(shoot(pebble))
    let seconds = 0
    for (; !pebble.known && seconds < 25; seconds += DT) {
      assert.equal(shoot(pebble), false)
      events.push(...stepPebble(pebble, DT))
    }
    assert.deepEqual(events.filter((event) => event !== 'chips'), ['shot', 'flash', 'shot', 'shot', 'bead', 'bead', 'bead', 'bead', 'counted'], JSON.stringify(q))
    assert.ok(seconds < 18.5, `${seconds} s`)
    assert.ok(Math.abs(pebble.round - q.t) <= DT + 1e-9)
    assert.equal(clockOf(pebble), q.t)
  }
})
test('a second press starts the clock again when the pebble comes by, without new shots', () => {
  const pebble = createPebble({ q: NIGHT, outcome: null })
  shoot(pebble)
  while (!pebble.known) stepPebble(pebble, DT)
  for (let i = 0; i < 40; i++) stepPebble(pebble, DT)
  assert.ok(shoot(pebble))
  const events = []
  for (let t = 0; t < NIGHT.t + roundTime(NIGHT); t += DT) events.push(...stepPebble(pebble, DT))
  assert.deepEqual(events, ['bead', 'bead', 'bead', 'bead', 'counted'])
  assert.equal(pebble.shots.length, 2)
})
test('nothing can be calculated before the pebbles have been watched, and the experiment does not use up the night', () => {
  const sim = startNight('star', NIGHT)
  assert.throws(() => calculate(sim, 'star'))
  walkTo(sim, STAR.x + STAR.beads)
  play(sim, () => ({ use: true }), () => true)
  assert.ok(play(sim, () => ({}), (s) => s.pebble.known, 20))
  assert.equal(sim.tasks.star.state, 'set')
  assert.equal(sim.over, null)
})
test('whoever sits on the step can climb down to the bank again, and the night is not lost', () => {
  const sim = startNight('star', NIGHT)
  goToTool(sim, 'star')
  setTo(sim, 'star', 2)
  walkTo(sim, STAR.x - STAR.bank)
  play(sim, () => ({ use: true }), () => true)
  assert.ok(play(sim, () => ({}), (s) => sits(s.star), 5))
  // A short press of the arrow does not leave the hands between two places: without it the hero climbs back.
  play(sim, () => ({ dir: -1 }), () => false, 0.6)
  assert.ok(play(sim, () => ({}), (s) => sits(s.star), 5))
  assert.ok(play(sim, () => ({ dir: -1 }), (s) => s.star.state === 'free' && s.grounded, 6))
  assert.deepEqual([sim.tasks.star.state, sim.over], ['set', null])
})
test('the cord is drawn only from the step: on the way up E does nothing', () => {
  const sim = startNight('star', NIGHT, { set: 2.6 })
  walkTo(sim, STAR.x - STAR.bank)
  play(sim, () => ({ use: true }), () => true)
  play(sim, () => ({ use: true }), (s) => s.star.state === 'hold' && s.star.y > 1.5, 3)
  assert.equal(sim.tasks.star.state, 'set')
  assert.ok(play(sim, () => ({ use: true }), (s) => s.tasks.star.state === 'runs', 3))
})
test('nobody gets over the pit on foot or in a jump, and the star does not pull a hero off the ground', () => {
  for (const q of [NIGHT, { r: 2.6, R: 4, t: 9.6 }]) for (const edge of [STAR.x - STAR.wall - 0.9, STAR.x - STAR.wall - 0.15, Infinity]) {
    const sim = startNight('star', q)
    play(sim, (s) => (s.star.state === 'free' ? jumpFrom(edge)(s) : { dir: 1 }), (s) => s.over || isPast(s, 'star'), 14)
    assert.ok(!isPast(sim, 'star') && px(sim) < STAR.x + STAR.far)
  }
  const still = startNight('star', NIGHT)
  walkTo(still, STAR.x - STAR.wall - 0.6)
  wait(still, 0.5)
  const x = px(still)
  wait(still, 4)
  assert.ok(Math.abs(px(still) - x) < 0.01, `slid ${px(still) - x} m`)
})
test('whoever steps off the edge, however slowly, finds the pole', () => {
  for (const gap of [0.05, 0.2, 0.35, 0.5, 0.65]) for (const dir of [0.1, 0.2, 0.3, 9]) {
    const sim = startNight('star', NIGHT)
    walkTo(sim, STAR.x - STAR.wall - gap)
    for (let t = 0; t < 6 && sim.star.state !== 'hold'; t += DT) play(sim, () => ({ dir: t % 1 < dir ? 1 : 0 }), () => true)
    assert.equal(sim.over, null, `${gap} m before the edge, ${dir} s`)
    assert.ok(sim.star.state === 'hold' || sim.grounded)
  }
})
test('a solved place lets one fly over the pit and back', () => {
  const set = winning('star', NIGHT), sim = startNight('star', NIGHT, { set, outcome: outcome(NIGHT, set) })
  assert.ok(walkOn(sim, 'star'))
  walkTo(sim, STAR.x + STAR.bank)
  play(sim, () => ({ use: true }), () => true)
  assert.ok(play(sim, (s) => ({ use: sits(s.star) }), (s) => s.star.state === 'hold' && s.star.side < 0, 15))
  assert.ok(play(sim, () => ({ dir: -1 }), (s) => s.star.state === 'free' && s.grounded, 8))
  assert.equal(sim.over, null)
})
test('every wrong idea of the task loses', () => {
  const { wrong } = TASKS.star
  for (const q of nightsOf('star', 60)) for (const [name, idea] of Object.entries(wrong)) {
    const set = settings(TASKS.star, q).reduce((best, at) => (Math.abs(at - idea(q)) < Math.abs(best - idea(q)) ? at : best))
    assert.ok(!winsAt(TASKS.star, q, set), `${name} at ${JSON.stringify(q)}`)
  }
})
test('the step stands still while somebody sits on it, and the crank does nothing after the cord', () => {
  const sim = startNight('star', NIGHT, { set: 0.4 })
  pull(sim, 'star')
  assert.equal(sim.tasks.star.state, 'runs')
  assert.equal(play(sim, () => ({}), (s) => s.over, 8), true)
  assert.equal(sim.over, 'night')
})
test('whoever has hit the wall falls straight down along it and is not thrown about', () => {
  for (const q of nightsOf('star', 30)) {
    const star = flyFrom(q, settings(TASKS.star, q).at(-1))
    if (star.last.why !== 'hits') continue
    for (let t = 0, before = star.vy; t < 3; t += DT, before = star.vy) {
      stepStar(star, 0, DT)
      assert.ok(Math.abs(star.x) > 1 && star.vy <= Math.max(before, 0) + 1e-9 && Math.hypot(star.vx, star.vy) < 10 + G * (t + DT), `${JSON.stringify(q)}: ${star.x} ${star.vx} ${star.vy}`)
    }
  }
})
test('rounds that have been timed stay timed after a fall in the same night', () => {
  const was = startNight('star', NIGHT), next = (q) => {
    const sim = startNight('star', q)
    place.keep(sim, was)
    return sim.pebble.known
  }
  was.pebble.known = true
  assert.equal(next({ ...NIGHT }), true)
  assert.equal(next(first[0]), false)
})
// The head stays in the picture however high the flight goes, and on a phone below the two lines of the title.
for (const [name, screen, title] of [['phone', { width: 667, height: 375 }, 55], ['wide screen', { width: 1440, height: 900 }, 0]]) {
  test(`the highest flight of the first nights stays in view on a ${name}`, () => {
    const base = Math.min(screen.height / VIEW_HEIGHT, screen.width / VIEW_MIN_WIDTH), camera = createCamera(), q = { r: 2, R: 4, t: 7 }
    const sim = startNight('star', q), view = { ...screen, base, heading: 0 }
    goToTool(sim, 'star')
    setTo(sim, 'star', 1.98)
    pull(sim, 'star')
    camera.begin(sim, view)
    let least = Infinity, highest = -Infinity
    play(sim, () => ({}), (s) => {
      const p = s.player.translation(), { y, zoom } = camera.follow(s, p, view, DT)
      if (s.star.state === 'flight' && !s.over) {
        highest = Math.max(highest, s.star.y)
        least = Math.min(least, screen.height * HORIZON - (p.y + 0.75 - y) * base * zoom)
      }
      return s.over
    }, 8)
    assert.ok(highest > 3.7)
    assert.ok(least > title, `the head comes up to ${Math.round(least)} px at a height of ${highest.toFixed(1)} m`)
  })
}
