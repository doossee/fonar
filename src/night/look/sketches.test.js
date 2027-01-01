import test from 'node:test'
import assert from 'node:assert/strict'
import { LESSONS } from '../lessons.js'
import { PAGES } from '../pages/index.js'
import { FORMER } from './formersketches.js'
import { drawingOf } from './sketches.js'

const drawn = (id) => {
  const [draw, name] = drawingOf(id), ink = draw().join('')
  assert.ok(name && ink.length > 200, id)
  assert.doesNotMatch(ink, /NaN|undefined|Infinity/, id)
}
test('the page of every place has a drawing', () => {
  for (const [id, { law }] of Object.entries(LESSONS)) if (law) drawn(id)
})
// Players keep the pages that they got before these places had a calculation.
test('a page of the former game keeps its drawing', () => {
  const retold = ['cart', 'weight', 'push', 'throw', 'slope', 'wheel', 'star', 'drum']
  assert.deepEqual(Object.keys(FORMER).sort(), retold.map((id) => `${id}.before`).sort())
  for (const id of retold) {
    assert.ok(id in PAGES, id)
    drawn(`${id}.before`)
  }
})
