import test from 'node:test'
import assert from 'node:assert/strict'
import { drumView } from './camera.js'
import { DRUM } from './drum.js'
import { STAR } from './star.js'

test('the pole of the star is whole in the picture of the drum or not in it, and the drum and its lever always are', () => {
  for (let half = 5; half < 11; half += 0.05) {
    const { x } = drumView(half), left = x - half, pole = STAR.x + STAR.far
    assert.ok(left <= pole - 0.8 || left >= pole + 0.7, `half ${half}: the picture begins at ${left}`)
    assert.ok(left < DRUM.lever - 1.5 && x + half > DRUM.x + 4)
  }
})
