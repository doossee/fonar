import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createNights, touchesNights } from './nights.js'
import { startSim } from './sim.js'
import { TASKS } from './tasks/index.js'
import { answer, night, rightSecond, winsAt } from './tasks/draw.js'

const KEY = 'lantern.nights'
const storeWith = (saved = {}) => ({ saved, getItem: (key) => saved[key] ?? null, setItem: (key, value) => { saved[key] = String(value) } })
const reload = (store) => createNights(store, 99)

test('a night stays the same until the cord is pulled, also after a reload', () => {
  const store = storeWith(), first = createNights(store, 7).tonight('cart')
  assert.deepEqual(reload(store).tonight('cart'), first)
  assert.equal(first.night, 0)
  assert.equal(first.set, undefined)
})
test('a reload while the machine runs gives another night and tells how the old one has ended', () => {
  const store = storeWith(), nights = createNights(store, 7), first = nights.tonight('cart')
  nights.pull('cart', 3)
  const next = reload(store).tonight('cart')
  assert.equal(next.night, 1)
  assert.notDeepEqual(next.q, first.q)
  assert.equal(reload(store).past('cart').set, 3)
  assert.equal(reload(store).news('cart'), 'past')
})
test('a reload while the machine runs keeps a win', () => {
  const store = storeWith(), nights = createNights(store, 7), { q } = nights.tonight('cart'), set = answer(TASKS.cart, q)
  nights.pull('cart', set)
  assert.deepEqual(reload(store).tonight('cart'), { night: 0, q, set, outcome: TASKS.cart.outcome(q, set) })
  const after = reload(store)
  after.again('cart')
  assert.equal(reload(store).isWon('cart'), false)
})
test('whoever begins the whole way anew has to calculate every place again', () => {
  const store = storeWith(), nights = createNights(store, 7), won = Object.keys(TASKS).map((id) => {
    const { q } = nights.tonight(id)
    nights.pull(id, answer(TASKS[id], q), rightSecond(TASKS[id], q))
    nights.settle(id)
    return [id, q]
  })
  assert.ok(won.every(([id]) => nights.isWon(id)))
  nights.anew()
  for (const [id, q] of won) {
    assert.equal(reload(store).isWon(id), false)
    assert.notDeepEqual(nights.tonight(id).q, q)
    assert.equal(nights.tonight(id).outcome, undefined)
  }
})
test('a lost night is kept with its setting, its outcome and the lines of the slate', () => {
  const store = storeWith(), nights = createNights(store, 7), { q } = nights.tonight('drop')
  const slate = [{ sum: '3 м/с × 0,5 с', value: 1.5, unit: { m: 1 } }]
  nights.jot('drop', q, slate)
  assert.deepEqual(reload(store).lines('drop'), slate)
  nights.pull('drop', 0.3)
  nights.settle('drop')
  assert.deepEqual(reload(store).past('drop'), { night: 0, q, set: 0.3, outcome: TASKS.drop.outcome(q, 0.3), slate, misses: 1 })
  assert.deepEqual(reload(store).lines('drop'), [])
  assert.equal(reload(store).isWon('drop'), false)
  assert.equal(nights.past('cart'), null)
})
test('the notebook has news at a new place and after every lost night, until it is read', () => {
  const store = storeWith(), nights = createNights(store, 7)
  assert.equal(nights.news('cart'), 'page')
  assert.ok(nights.isNewReader())
  nights.read('cart')
  assert.equal(reload(store).news('cart'), null)
  assert.ok(!reload(store).isNewReader())
  for (let i = 0; i < 2; i++) {
    nights.pull('cart', 3)
    nights.settle('cart')
    assert.equal(reload(store).news('cart'), 'past')
    nights.read('cart')
    assert.equal(reload(store).news('cart'), null)
  }
  nights.pull('cart', answer(TASKS.cart, nights.tonight('cart').q))
  nights.settle('cart')
  assert.equal(nights.news('cart'), null)
})
test('damaged lines of a slate are left out', () => {
  const lost = { night: 0, q: { h: 2, v: 2 }, set: 1, slate: ['2 × 2', null, { sum: 3, value: 3 }, { sum: '1 + 1', value: 2, unit: {} }] }
  const nights = reload(storeWith({ [KEY]: JSON.stringify({ v: 1, seed: 7, past: { drop: lost } }) }))
  assert.deepEqual(nights.past('drop').slate, [{ sum: '1 + 1', value: 2, unit: {} }])
})
test('a won place stands as it has won, and another pull there changes nothing', () => {
  const store = storeWith(), nights = createNights(store, 7), { q } = nights.tonight('cart'), set = answer(TASKS.cart, q)
  nights.pull('cart', set)
  nights.settle('cart')
  nights.pull('cart', 3)
  const after = reload(store)
  assert.deepEqual(after.tonight('cart'), { night: 0, q, set, outcome: TASKS.cart.outcome(q, set) })
  assert.equal(after.isWon('cart'), true)
})
test('a solved place that is begun anew gets a new night', () => {
  const store = storeWith(), nights = createNights(store, 7), { q } = nights.tonight('cart')
  nights.pull('cart', answer(TASKS.cart, q))
  nights.settle('cart')
  nights.again('cart')
  const next = reload(store)
  assert.equal(next.isWon('cart'), false)
  assert.equal(next.tonight('cart').night, 1)
  assert.notDeepEqual(next.tonight('cart').q, q)
})
test('numbers from a range that is no longer drawn stay as they were', () => {
  const q = { D: 40, a: 9, b: 9 }, won = { night: 2, q, set: 20, outcome: TASKS.cart.outcome(q, 20) }
  const saved = (rest) => storeWith({ [KEY]: JSON.stringify({ v: 1, seed: 7, used: { cart: 3 }, ...rest }) })
  assert.deepEqual(reload(saved({ won: { cart: won } })).tonight('cart'), won)
  assert.deepEqual(reload(saved({ tonight: { cart: { night: 3, q } } })).tonight('cart').q, q)
  assert.deepEqual(reload(saved({ past: { cart: won } })).past('cart').q, q)
})
test('the next night never repeats the one that was pulled', () => {
  for (let seed = 0; seed < 200; seed++) {
    const would = night(TASKS.drop, seed, 1)
    assert.notDeepEqual(night(TASKS.drop, seed, 1, would), would)
  }
})
test('two players get nights of their own', () => {
  const walk = (seed) => {
    const nights = createNights(storeWith(), seed)
    return Array.from({ length: 5 }, () => {
      const { q } = nights.tonight('cart')
      nights.pull('cart', 9)
      return q
    })
  }
  assert.deepEqual(walk(1), walk(1))
  assert.notDeepEqual(walk(1), walk(2))
})
test('a damaged store never stops the game', () => {
  const bad = ['', '{', 'null', '[]', '7', '{"v":2,"seed":1}', '{"v":1}', '{"v":1,"seed":1,"used":[],"won":7}',
    '{"v":1,"seed":1,"used":{"cart":-2},"won":{"cart":{}},"past":{"cart":null},"tonight":{"cart":{"night":0,"q":{"D":18}}},"pulled":{"cart":5}}',
    ...[{ D: 0, a: 0, b: 0 }, { D: 1e9, a: 1, b: 1 }, { D: '18', a: 'x', b: null }].flatMap((q) => [
      { tonight: { cart: { night: 0, q } } }, { won: { cart: { night: 0, q, set: 3 } } }, { pulled: { cart: { night: 0, q, set: 3 } } }, { past: { cart: { night: 0, q, set: 3 } } },
    ]).map((rest) => JSON.stringify({ v: 1, seed: 1, ...rest }))]
  for (const text of bad) {
    const nights = reload(storeWith({ [KEY]: text })), { q } = nights.tonight('cart')
    assert.equal(nights.tonight('cart').night, 0, text)
    assert.ok(q.b > 0 && q.D < 20, text)
    assert.equal(nights.past('cart'), null, text)
    assert.equal(nights.isWon('cart'), false, text)
    startSim(1, { cart: nights.tonight('cart') })
  }
})
test('an outcome in the store is not believed but worked out', () => {
  const entry = { night: 0, q: { h: 2.4, v: 3 }, set: 2.1, outcome: {} }, store = storeWith({ [KEY]: JSON.stringify({ v: 1, seed: 3, won: { drop: entry }, past: { drop: { ...entry, set: 1 } } }) })
  const nights = reload(store), won = nights.tonight('drop'), sim = startSim(2, { drop: won })
  assert.ok(Number.isFinite(won.outcome.at) && Number.isFinite(sim.drop.weight.x))
  assert.ok(Number.isFinite(nights.past('drop').outcome.at))
})
test('a night that was lost in one tab cannot be won in another', () => {
  const store = storeWith(), first = createNights(store, 7), second = createNights(store, 8), { q } = second.tonight('cart')
  assert.deepEqual(first.tonight('cart').q, q)
  assert.ok(second.stands('cart', q))
  first.pull('cart', 3)
  assert.equal(second.stands('cart', q), false)
  first.settle('cart')
  assert.notDeepEqual(second.tonight('cart').q, q)
  assert.equal(second.tonight('cart').night, 1)
  assert.ok(second.stands('cart', second.tonight('cart').q))
})
test('an older tab keeps what another one has won and jots nothing into its night', () => {
  const store = storeWith(), older = createNights(store, 7), { q } = older.tonight('cart'), slate = [{ sum: '1 + 1', value: 2, unit: {} }]
  const other = createNights(store, 7)
  other.pull('cart', answer(TASKS.cart, q))
  other.settle('cart')
  older.jot('cart', q, slate)
  older.read('cart')
  assert.equal(older.isWon('cart'), true)
  assert.equal(reload(store).isWon('cart'), true)
  other.again('cart')
  older.jot('cart', q, slate)
  assert.deepEqual(reload(store).lines('cart'), [])
})
test('two machines that run in two tabs end each with its own setting', () => {
  const store = storeWith(), first = createNights(store, 7), q = first.tonight('cart').q, second = createNights(store, 7)
  first.pull('cart', answer(TASKS.cart, q))
  second.pull('cart', 3)
  first.settle('cart')
  second.settle('cart')
  assert.equal(winsAt(TASKS.cart, q, reload(store).tonight('cart').set), true)
  assert.equal(reload(store).past('cart').set, 3)
})
test('a store that takes no more does not turn the nights back', () => {
  const store = storeWith()
  createNights(store, 7).tonight('cart')
  store.setItem = () => { throw new Error('full') }
  const nights = createNights(store, 7), { q } = nights.tonight('cart')
  nights.pull('cart', 3)
  assert.notDeepEqual(nights.tonight('cart').q, q)
})
test('only a change of the nights in another tab matters', () => {
  assert.deepEqual([KEY, null, 'lantern.bookmark'].map((key) => touchesNights({ key })), [true, true, false])
})
test('the game can be played without a store', () => {
  const refuse = () => { throw new Error('denied') }
  for (const store of [null, { getItem: refuse, setItem: refuse }]) {
    const nights = createNights(store, 7), first = nights.tonight('drop')
    assert.deepEqual(nights.tonight('drop'), first)
    nights.pull('drop', 0.1)
    nights.settle('drop')
    assert.equal(nights.tonight('drop').night, 1)
    assert.equal(nights.past('drop').set, 0.1)
  }
})
test('the misses at a place are counted, also over a reload, until it is begun anew', () => {
  const store = storeWith(), nights = createNights(store, 7), miss = () => {
    nights.pull('cart', 0)
    nights.settle('cart')
  }
  for (const misses of [1, 2, 3]) {
    miss()
    assert.equal(reload(store).past('cart').misses, misses)
  }
  const { q } = nights.tonight('cart')
  nights.pull('cart', answer(TASKS.cart, q))
  nights.settle('cart')
  assert.equal(nights.past('cart').misses, 3)
  nights.again('cart')
  miss()
  assert.equal(nights.past('cart').misses, 1)
  nights.anew()
  assert.equal(nights.past('cart').misses, 0)
})
test('a pull that two tabs write down is one miss', () => {
  const store = storeWith(), first = createNights(store, 7)
  first.tonight('cart')
  first.pull('cart', 0)
  const second = createNights(store, 7)
  first.settle('cart')
  assert.equal(second.past('cart').misses, 1)
  second.pull('cart', 0)
  second.settle('cart')
  assert.equal(first.past('cart').misses, 2)
})
