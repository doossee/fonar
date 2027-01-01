import test from 'node:test'
import assert from 'node:assert/strict'
import { CART, cartSeat, createCart, pullCart, railAt, stepCart, tryCart } from '../cart.js'
import { DROP } from '../drop.js'
import { TASKS } from '../tasks/index.js'
import { nearest, randomFrom, settings, winsAt } from '../tasks/draw.js'
import { BUFFER } from '../tasks/cart.js'
import { play, px, walkTo } from '../bot.js'
import { isPast, playNight, pull, startNight } from '../solver.js'
import { NIGHTFALL } from '../sim.js'
import { DT } from '../units.js'
import { CHECKPOINTS } from '../world.js'
import { anyOf, checkPlace, held, nightsOf, wait } from './check.js'

checkPlace('cart')

test('the gondola stops exactly where the law says, whatever the steps of the world', () => {
  const random = randomFrom('cart stops')
  for (const q of nightsOf('cart', 200)) for (const dt of [DT, 0.0213]) {
    const set = anyOf(random, settings(TASKS.cart, q)), cart = createCart({ q, set, outcome: null }), { at, buffer } = TASKS.cart.outcome(q, set)
    pullCart(cart, set)
    let before = 0
    for (let i = 0; cart.state === 'run' && i < 3000; i++) {
      stepCart(cart, dt)
      assert.ok(cart.s >= before - 1e-9, 'it never rolls back')
      before = cart.s
    }
    assert.ok(Math.abs(cart.s - at) < 1e-9, `${JSON.stringify(q)}, shoe ${set}: ${cart.s} and ${at}`)
    assert.equal(cart.hit > 0, buffer)
  }
})
test('the shoe at 12 metres loses on every first night, and two parts of three lose on all nights', () => {
  for (const q of TASKS.cart.first) assert.ok(!winsAt(TASKS.cart, q, 12), JSON.stringify(q))
  for (const q of nightsOf('cart', 300)) assert.ok(!winsAt(TASKS.cart, q, nearest(TASKS.cart, q, (q.D * 2) / 3)), JSON.stringify(q))
})
test('a lost night goes out softly after its result has been seen, and is no death', () => {
  const q = TASKS.cart.first[0], sim = startNight('cart', q), events = []
  pull(sim, 'cart')
  play(sim, () => ({}), (s) => s.events.includes('missed'), 30)
  const seen = wait(sim, 1) || sim.over
  assert.equal(seen, null)
  play(sim, () => ({ dir: 1, jump: true }), (s) => { events.push(...s.events); return s.reset }, NIGHTFALL + 1)
  assert.ok(events.includes('night') && !events.includes('died') && !events.includes('jump'))
  assert.ok(Math.abs(px(sim) - cartSeat(sim.cart).x) < CART.half)
  assert.ok(sim.reset)
})
test('the soft buffer stops the gondola and the child holds on', () => {
  const q = TASKS.cart.first[1], sim = startNight('cart', q)
  pull(sim, 'cart')
  const dx = px(sim) - cartSeat(sim.cart).x
  const speeds = []
  play(sim, () => ({}), (s) => { if (s.cart.hit) speeds.push(s.cart.v); return s.tasks.cart.state === 'missed' }, 30)
  assert.ok(speeds.length > 5 && speeds.every((v, i) => !i || v < speeds[i - 1]) && speeds.at(-1) < speeds[0] / 2)
  assert.ok(sim.tasks.cart.outcome.buffer)
  assert.ok(Math.abs(sim.cart.s - q.D - BUFFER) < 1e-9)
  assert.ok(Math.abs(px(sim) - cartSeat(sim.cart).x - dx) < 0.02)
})
test('the experiment with the gondola leaves marks 1 : 3 : 5 : 7 apart, passes the shoe and comes home', () => {
  const q = { D: 18, a: 2.4, b: 3.6 }, cart = createCart({ q, set: 2.6, outcome: null })
  for (let round = 0; round < 2; round++) {
    assert.ok(tryCart(cart))
    let far = 0
    for (let i = 0; cart.state !== 'ready' && i < 2000; i++) {
      stepCart(cart, DT)
      far = Math.max(far, cart.s)
      assert.ok(!cart.braked)
    }
    const gaps = cart.marks.slice(1).map((s, i) => (s - cart.marks[i]) / cart.marks[1])
    assert.deepEqual(gaps.map((gap) => +gap.toFixed(6)), [1, 3, 5, 7])
    assert.ok(far > 4.8 && far < 6)
  }
})
test('the child on the gondola of the experiment is taken along, and a held arrow does not lead off it', () => {
  const sim = startNight('cart', TASKS.cart.first[0]), aside = () => px(sim) - cartSeat(sim.cart).x
  sim.player.setTranslation({ x: cartSeat(sim.cart).x + 0.2, y: CART.top + 0.6 }, true)
  wait(sim, 0.5)
  assert.ok(tryCart(sim.cart))
  play(sim, () => ({ dir: 1, jump: true }), (s) => s.cart.time >= CART.trial, 5)
  assert.ok(sim.cart.s > 2 && Math.abs(aside()) < CART.room + 0.1, `${aside()}`)
  play(sim, () => ({}), (s) => s.cart.state === 'ready', 12)
  assert.ok(Math.abs(aside()) < CART.half && sim.player.translation().y > CART.top, `${aside()}`)
})
test('after a win a board lies across the gap and one can walk and jump up to the ledge without falling in', () => {
  const q = TASKS.cart.first[0]
  for (const off of [-0.2, 0, 0.2]) {
    const set = settings(TASKS.cart, q).find((at) => winsAt(TASKS.cart, q, at)), outcome = { ...TASKS.cart.outcome(q, set), at: q.D + off }
    const sim = startNight('cart', q, { set, outcome })
    sim.player.setTranslation({ x: cartSeat(sim.cart).x, y: CART.top + 0.6 }, true)
    wait(sim, 0.3)
    let low = Infinity
    play(sim, () => ({ dir: 1 }), (s) => { low = Math.min(low, s.player.translation().y); return false }, 3)
    assert.ok(low > CART.top + 0.4 && px(sim) > DROP.ledge - 0.6, `${low} ${px(sim)}`)
    assert.ok(play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, 'cart'), 5))
  }
  assert.equal(startNight('cart', q).gangway.isEnabled(), false)
  assert.equal(playNight('cart', q).gangway.isEnabled(), true)
})
test('the shoe is not pushed by walking against it', () => {
  const sim = startNight('cart', TASKS.cart.first[0]), { set } = sim.tasks.cart
  walkTo(sim, railAt(sim.cart, set) - 0.6, 20)
  sim.player.setTranslation({ x: railAt(sim.cart, set) - 0.8, y: 0.6 }, true)
  play(sim, () => ({ dir: 1 }), () => false, 1)
  assert.ok(px(sim) > railAt(sim.cart, set) + 1)
  assert.equal(sim.tasks.cart.set, set)
})
test('the world draws no numbers by itself', () => {
  const { random } = Math
  Math.random = () => { throw new Error('chance in the world') }
  try {
    const q = { D: 17, a: 1.4, b: 3 }, sim = startNight('cart', q)
    assert.deepEqual(sim.tasks.cart.q, q)
    wait(sim, 1)
  } finally { Math.random = random }
})
test('the experiment does not use up the night and opens nothing', () => {
  const sim = startNight('cart', TASKS.cart.first[0]), events = []
  walkTo(sim, railAt(sim.cart, CART.rope))
  play(sim, () => ({ use: true }), () => true)
  assert.ok(play(sim, () => ({}), (s) => { events.push(...s.events); return s.cart.state === 'home' }, 5))
  wait(sim, 6)
  assert.ok(!events.includes('pulled'))
  assert.equal(sim.tasks.cart.state, 'set')
  assert.equal(sim.gateDrop, 0)
})
test('the ledge behind the rails cannot be passed on foot', () => {
  for (const x of [DROP.ledge - 1, DROP.ledge - 3]) {
    const sim = startNight('cart', TASKS.cart.first[0])
    sim.player.setTranslation({ x, y: CHECKPOINTS[sim.checkpoint].y + 0.6 }, true)
    play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => isPast(s, 'cart'), 8)
    assert.ok(!isPast(sim, 'cart'))
  }
})
test('the hero walks along with the shoe', () => {
  const sim = held('cart')
  play(sim, () => ({ dir: -1 }), () => false, 6)
  wait(sim, 0.5)
  assert.ok(Math.abs(Math.abs(px(sim) - railAt(sim.cart, sim.cart.shoe)) - 0.5) < 0.05, `${px(sim) - railAt(sim.cart, sim.cart.shoe)}`)
})
test('whoever begins at the mast and falls off the ledge of the unsolved gondola begins anew, and nobody else does', () => {
  const offLedge = (sim) => play(sim, () => ({ dir: -1 }), (s) => px(s) < DROP.ledge - 1, 5) && play(sim, () => ({}), (s) => s.over, 6)
  const sim = startNight('drop', TASKS.drop.first[0])
  assert.ok(offLedge(sim))
  assert.equal(sim.over, 'lost')
  const q = TASKS.cart.first[0], waits = startNight('cart', q)
  waits.player.setTranslation({ x: DROP.ledge - 2, y: 0.6 }, true)
  assert.ok(!play(waits, () => ({}), (s) => s.over, 6))
})
