import test from 'node:test'
import assert from 'node:assert/strict'
import '../look/stubs.js'
import { startSim } from '../sim.js'
import { sounds } from '../audio.js'
import { WAY } from '../way.js'
import { PLACES } from './index.js'

const { LOOKS } = await import('../look/places/index.js')

test('every place of the way has a machine module and a drawing module, in the order of the way', () => {
  assert.deepEqual(PLACES.map(({ id }) => id), WAY)
  assert.deepEqual(LOOKS.map(({ id }) => id), WAY)
})
test('no two places write the same key into the world', () => {
  const owner = {}
  for (const place of PLACES) for (const name of Object.keys(place.gates)) own(name, place.id)
  function own(name, id) {
    assert.ok((owner[name] ?? id) === id, `${name} belongs to ${owner[name]} and to ${id}`)
    owner[name] = id
  }
  const makers = PLACES.filter(({ create }) => create).map((place) => [place, place.create])
  for (const [place, create] of makers) place.create = (parts) => {
    const made = create(parts)
    for (const name of Object.keys(made)) own(name, place.id)
    return made
  }
  const sim = startSim(0)
  for (const [place, create] of makers) place.create = create
  for (const { id, bodies } of PLACES) for (const name of bodies) assert.ok(sim[name]?.translation, `${name} of ${id} is no body`)
})
test('every hand and every answer of a drawing belongs to an event as a function', () => {
  for (const { id, grips, answers } of LOOKS) for (const part of [grips, answers]) for (const [name, does] of Object.entries(part)) assert.equal(typeof does, 'function', `${name} of ${id}`)
})
test('every handle can be heard', () => {
  // The cord sounds as it is pulled, whatever it starts.
  for (const { id, work } of PLACES) for (const name of Object.keys(work)) if (name !== 'cord') assert.ok(sounds(name), `${name} of ${id}`)
})
