import test from 'node:test'
import assert from 'node:assert/strict'
import { CHECKPOINTS, END_X, GROUND } from './world.js'
import { AT, WAY, endOf, placeAt } from './way.js'

test('the places follow each other without a gap', () => {
  WAY.forEach((id, i) => {
    assert.equal(placeAt(AT[id] + 0.01), id)
    if (i) assert.equal(AT[id], endOf(WAY[i - 1]))
  })
  assert.ok(END_X > AT.end)
})
test('every fire burns in its own place or a step before it', () => {
  for (const { id, x } of CHECKPOINTS) assert.equal(placeAt(x + 1.01), id)
})
test('no piece of the ground runs back or lies over the next one', () => {
  GROUND.forEach((piece, i) => {
    assert.ok(piece.x1 > piece.x0)
    if (i) assert.ok(piece.x0 > GROUND[i - 1].x1 - 1e-6, `${piece.place} at ${piece.x0}`)
  })
})
