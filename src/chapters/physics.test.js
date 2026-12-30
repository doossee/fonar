import test from 'node:test'
import assert from 'node:assert/strict'
import { createWorld, step, throwBall, pickUp, HERO_MASS as M, BALL_MASS as m } from './physics.js'
const run = (w, input, s) => { for (let i = 0; i < s * 120; i++) step(w, input, 1 / 120) }
const momentum = (w) => w.hero.v * M + w.ball.v * m

test('with friction the hero walks and stops', () => {
  const w = createWorld(0.8)
  run(w, 1, 2)
  assert.ok(w.hero.x > 4)
  run(w, 0, 1)
  assert.equal(w.hero.v, 0)
})
test('without friction walking does nothing', () => {
  const w = createWorld(0)
  run(w, 1, 5)
  assert.equal(w.hero.x, 0)
})
test('a throw and a catch conserve momentum', () => {
  const w = createWorld(0)
  throwBall(w)
  assert.ok(w.hero.v < 0)
  assert.ok(Math.abs(momentum(w)) < 1e-9)
  pickUp(w)
  assert.ok(Math.abs(w.hero.v) < 1e-9)
})
test('without friction a throw backwards carries the hero to the goal', () => {
  const w = createWorld(0)
  w.hero.face = -1
  throwBall(w)
  run(w, 0, 7)
  assert.ok(w.reached)
})
test('with friction the same throw does not', () => {
  const w = createWorld(0.8)
  w.hero.face = -1
  throwBall(w)
  run(w, 0, 7)
  assert.ok(!w.reached)
})
test('falling off the edge brings the hero and the ball back', () => {
  const w = createWorld(0.8)
  run(w, 1, 5.5)
  run(w, 0, 3)
  assert.equal(w.falls, 1)
  assert.ok(w.ball.held && w.hero.x === 0)
})
