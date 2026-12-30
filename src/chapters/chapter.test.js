import test from 'node:test'
import assert from 'node:assert/strict'
import { throwBall, jump } from './physics.js'
import { enter, guess, tick, release, setSlopeFriction, sawSlipping, setGravity, throwAround } from './chapter.js'

const DT = 1 / 120
function play(ch, input, seconds) {
  for (let i = 0; i < seconds * 120; i++) ch = tick(ch, input, DT)
  return ch
}
function tryFriction(mu) {
  const ch = enter('slope')
  setSlopeFriction(ch, mu)
  release(ch)
  return play(ch, 0, 2)
}

test('reaching the ring on foot leads to the prediction', () => {
  assert.equal(play(enter('walk'), 1, 4).scene, 'predict')
})
test('without friction walking fails and a throw leads to the law', () => {
  let ch = guess(enter('predict', enter('walk')), 'slip')
  assert.equal(ch.world.mu, 0)
  ch = play(ch, 1, 2)
  assert.equal(ch.scene, 'noFriction')
  assert.ok(sawSlipping(ch))
  ch.world.hero.face = -1
  throwBall(ch.world)
  ch = play(ch, 0, 7)
  assert.equal(ch.scene, 'law')
  assert.equal(ch.guess, 'slip')
})
test('the slope: too little slides, too much is not the answer, just enough passes', () => {
  assert.equal(tryFriction(0.1).result, 'slid')
  assert.equal(tryFriction(0.36).result, 'slid')
  assert.equal(tryFriction(0.37).scene, 'slopeLaw')
  assert.equal(tryFriction(0.42).scene, 'slopeLaw')
  assert.equal(tryFriction(0.43).result, 'tooMuch')
})
test('the hero is held on the slope until released', () => {
  const ch = play(enter('slope'), 0, 3)
  assert.equal(ch.result, null)
  assert.equal(ch.world.hero.x, 2)
})

function tryJump(g) {
  const ch = enter('findG')
  setGravity(ch, g)
  jump(ch.world)
  return play(ch, 0, 8)
}
function tryThrow(speed) {
  const ch = enter('orbit')
  throwAround(ch, speed)
  return play(ch, 0, 25)
}

test('a jump under normal gravity lands and leads to the prediction', () => {
  const ch = enter('jump')
  jump(ch.world)
  assert.equal(play(ch, 0, 2).scene, 'predictG')
})
test('without gravity the hero cannot walk and a jump never comes back', () => {
  let ch = guess(enter('predictG', enter('jump')), 'away')
  ch = play(ch, 1, 2)
  assert.equal(ch.world.hero.x, 0)
  jump(ch.world)
  assert.equal(play(ch, 0, 3).world.hero.vy, 5)
  assert.equal(play(ch, 0, 2).scene, 'findG')
})
test('the jump reaches the hoop only under the gravity of Mars', () => {
  assert.equal(tryJump(9.8).result, 'low')
  assert.equal(tryJump(3.7).scene, 'gLaw')
  assert.equal(tryJump(1.6).result, 'high')
  assert.equal(tryJump(0).result, 'lost')
})
test('a heavy and a light ball land together', () => {
  let ch = guess(enter('predictDrop'), 'same')
  while (ch.world.drops.every((d) => d.y > d.radius)) ch = tick(ch, 0, DT)
  assert.ok(ch.world.drops.every((d) => d.y === d.radius))
  assert.equal(play(ch, 0, 1).scene, 'dropLaw')
})
test('a throw around the planet falls, orbits or escapes', () => {
  assert.equal(tryThrow(4).result, 'fell')
  assert.equal(tryThrow(6.7).result, 'fell')
  assert.equal(tryThrow(7.1).scene, 'orbitLaw')
  assert.equal(tryThrow(8.5).scene, 'orbitLaw')
  assert.equal(tryThrow(9.6).result, 'far')
  assert.equal(tryThrow(11).result, 'escaped')
})
