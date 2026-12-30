import { test, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import { CHECKPOINTS } from './world.js'
import { bookmark, keep } from './bookmark.js'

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
test('the game can be played without a store', () => {
  const refuse = () => { throw new Error('denied') }
  globalThis.localStorage = { getItem: refuse, setItem: refuse }
  keep(3)
  assert.equal(bookmark(), 0)
})
