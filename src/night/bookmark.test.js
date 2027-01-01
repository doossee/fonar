import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { CHECKPOINTS } from './world.js'
import { bookmark, keep, reached } from './bookmark.js'

const storeWith = (saved) => ({ getItem: (key) => saved[key] ?? null, setItem: (key, value) => { saved[key] = String(value) } })
beforeEach(() => { globalThis.localStorage = storeWith({}) })

test('a new player begins at the first place', () => {
  assert.equal(bookmark(), 0)
})
test('every place is found again', () => {
  for (const index of CHECKPOINTS.keys()) {
    keep(index)
    assert.equal(bookmark(), index)
  }
})
test('a place that is no longer in the game leads to the first one', () => {
  globalThis.localStorage = storeWith({ 'lantern.bookmark': 'a place from an old version' })
  assert.equal(bookmark(), 0)
})
test('the furthest place stays known when the player goes back', () => {
  assert.equal(reached(), 0)
  keep(5)
  keep(2)
  assert.equal(bookmark(), 2)
  assert.equal(reached(), 5)
})
test('whoever has played before the furthest place was kept has reached the places that are solved and the bookmark', () => {
  globalThis.localStorage = storeWith({ 'lantern.bookmark': CHECKPOINTS[3].id })
  assert.equal(reached(), 3)
  assert.equal(reached([CHECKPOINTS[7].id, 'a place from an old version']), 7)
})
test('the game can be played without a store', () => {
  const refuse = () => { throw new Error('denied') }
  globalThis.localStorage = { getItem: refuse, setItem: refuse }
  keep(3)
  keep(1)
  assert.equal(bookmark(), 0)
  assert.equal(reached(), 3)
})
