import test from 'node:test'
import assert from 'node:assert/strict'
import { G } from './units.js'
import { GATE, GATE2, LEVER, BELTS, BUTTON, PLATE, PLAYER, POSTS, TERRACE } from './world.js'
import { nearest, useLantern, leverArm } from './sim.js'
import { AREA, jumpFrom, play, px, startAt, thing, tx, walkTo } from './bot.js'
import { barGap } from './touch.js'
import { CART } from './cart.js'
import { THROW } from './throw.js'
import { SLOPE, pullAlong } from './slope.js'
import { WAGONS, wagonSeats } from './wagons.js'
import { SWING, ownPeriod, seat } from './swing.js'

function pushCrateTo(sim, stopAt) {
  walkTo(sim, 1.5)
  useLantern(sim)
  assert.equal(sim.lantern.kind, 'grip')
  assert.ok(play(sim, (s) => ({ dir: 1 }), (s) => tx(s, 'crate') > stopAt))
  useLantern(sim)
  play(sim, () => ({}), (s) => Math.abs(thing(s, 'crate').body.linvel().x) < 0.01, 3)
}

test('the first pit can be jumped, and walking into it is death', () => {
  const sim = startAt('forest')
  assert.ok(play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > -4.3 }), (s) => px(s) > -2.4))
  assert.equal(sim.over, null)
  const other = startAt('forest')
  play(other, () => ({ dir: 1 }), (s) => s.over)
  assert.equal(other.over, 'died')
})
test('the crate with its grip gives way to a running start by centimetres and then stands', () => {
  const sim = startAt('crate')
  play(sim, () => ({ dir: 1 }), () => false, 3)
  const nudged = tx(sim, 'crate')
  assert.ok(nudged - 2.6 < 0.05)
  play(sim, () => ({ dir: 1 }), () => false, 5)
  assert.ok(tx(sim, 'crate') - nudged < 0.005)
})
test('the crate gives way at once when its grip is taken in the middle of a long push', () => {
  const sim = startAt('crate')
  play(sim, () => ({ dir: 1 }), () => false, 5)
  const before = tx(sim, 'crate')
  useLantern(sim)
  play(sim, () => ({ dir: 1 }), () => false, 2)
  assert.ok(tx(sim, 'crate') - before > 1)
})
test('the crate brakes over the way that its speed sets, even with the arrow still held', () => {
  for (const held of [0, 1]) {
    const sim = startAt('crate')
    walkTo(sim, 1.5)
    useLantern(sim)
    play(sim, () => ({ dir: 1 }), (s) => tx(s, 'crate') > 6)
    play(sim, () => ({ dir: 1, use: !sim.brake }), (s) => s.brake)
    play(sim, () => ({ dir: held }), (s) => s.brake.distance !== null, 3)
    const { v, distance } = sim.brake, law = v ** 2 / (2 * G)
    assert.ok(v > 1 && Math.abs(distance - law) < 0.05, `held ${held}: ${v} m/s, ${distance} m, the law says ${law} m`)
  }
})
test('the grip that was given back can be taken again and the crate goes on', () => {
  const sim = startAt('crate')
  pushCrateTo(sim, 5)
  const stood = tx(sim, 'crate')
  useLantern(sim)
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => tx(s, 'crate') > stood + 1, 5))
})
test('the ledge cannot be reached without the crate', () => {
  const sim = startAt('crate')
  useLantern(sim)
  sim.player.setTranslation({ x: 8, y: 0.6 }, true)
  play(sim, jumpFrom(9.75), (s) => s.over || px(s) > 11.6, 6)
  assert.equal(sim.over, 'died')
})
test('the crate may fall as soon as the hero stands on the ledge', () => {
  for (const [x, over] of [[11.6, null], [9, 'lost']]) {
    const sim = startAt('crate')
    sim.player.setTranslation({ x, y: 2.5 }, true)
    thing(sim, 'crate').body.setTranslation({ x: 10.65, y: -3 }, true)
    play(sim, () => ({}), () => false, 1)
    assert.equal(sim.over, over)
  }
})
test('the crate without grip does not stop and is lost in the pit', () => {
  const sim = startAt('crate')
  walkTo(sim, 1.5)
  useLantern(sim)
  play(sim, () => ({ dir: 1 }), (s) => tx(s, 'crate') > 5)
  play(sim, () => ({}), (s) => s.over, 10)
  assert.equal(sim.over, 'lost')
})
for (const stopAt of [8.65, 8.85, 9.05, 9.2])
  test(`the crate stopped from x=${stopAt} is a step to the ledge`, () => {
    const sim = startAt('crate')
    pushCrateTo(sim, stopAt)
    const crate = tx(sim, 'crate')
    assert.ok(crate < 10, `crate at ${crate}`)
    walkTo(sim, crate - 1.6)
    play(sim, (s) => ({ dir: 1, jump: s.grounded && (s.groundThing ? px(s) > crate + 0.3 : px(s) > crate - 1.2) }),
      (s) => s.checkpoint === AREA.weight || s.over, 8)
    assert.equal(sim.checkpoint, AREA.weight, `crate at ${crate}, player at ${px(sim)}`)
  })
test('the heavy boulder breaks the bridge', () => {
  const sim = startAt('weight')
  play(sim, () => ({ dir: 1 }), (s) => !s.bridge, 30)
  assert.equal(sim.bridge, null)
})
test('the weight carried in the lantern opens the gate through the small box', () => {
  const sim = startAt('weight')
  walkTo(sim, 15.8)
  useLantern(sim)
  assert.equal(sim.lantern.kind, 'weight')
  assert.equal(thing(sim, 'boulder').weight, 0)
  sim.player.setTranslation({ x: 21.5, y: 2.6 }, true)
  assert.ok(walkTo(sim, 28.6))
  assert.ok(sim.bridge)
  assert.equal(sim.pressed, false)
  useLantern(sim)
  assert.ok(play(sim, () => ({}), (s) => s.gate === 1, 5))
  assert.ok(play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) < 30 }), (s) => s.checkpoint === AREA.push, 15))
})
test('the weightless boulder glides over the bridge but keeps its mass', () => {
  const sim = startAt('weight')
  walkTo(sim, 15.8)
  useLantern(sim)
  play(sim, () => ({ dir: 1 }), (s) => tx(s, 'boulder') > 21, 20)
  const speed = thing(sim, 'boulder').body.linvel().x
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => tx(s, 'boulder') > 28, 20))
  assert.ok(sim.bridge)
  assert.ok(speed > 1)
})
test('the boulder that has given its weight away may fly off', () => {
  const sim = startAt('weight')
  walkTo(sim, 15.8)
  useLantern(sim)
  thing(sim, 'boulder').body.setTranslation({ x: 20, y: 40 }, true)
  play(sim, () => ({}), () => false, 1)
  assert.equal(sim.over, null)
})
test('the box pushed off the plate stops at the posts, and the hero can bring it back', () => {
  const sim = startAt('weight')
  sim.player.setTranslation({ x: 28.4, y: 2.6 }, true)
  play(sim, () => ({ dir: 1 }), () => false, 6)
  assert.ok(Math.abs(tx(sim, 'box') + 0.3 - (POSTS.x - POSTS.w / 2)) < 0.02, `box at ${tx(sim, 'box')}`)
  play(sim, (s) => ({ dir: 1, jump: s.grounded && !s.groundThing }), (s) => px(s) > tx(s, 'box') + 0.55, 6)
  assert.ok(play(sim, () => ({ dir: -1 }), (s) => tx(s, 'box') < PLATE.x + 0.1, 8), `box at ${tx(sim, 'box')}`)
})
test('the closed gate cannot be jumped over', () => {
  const sim = startAt('weight')
  sim.player.setTranslation({ x: 28, y: 2.6 }, true)
  assert.equal(play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => s.finished, 10), false)
  assert.ok(px(sim) < GATE.x)
})
test('the walk to the light ends the game, and tells it once', () => {
  const sim = startAt('end'), told = []
  play(sim, () => ({ dir: 1 }), (s) => { told.push(...s.events); return false }, 10)
  assert.ok(sim.finished)
  assert.deepEqual(told.filter((event) => event === 'home'), ['home'])
})

const arm = (sim) => leverArm(sim, thing(sim, 'load').body.translation())
// Climbs the plank, jumps over the stone, pushes the load to `distance` and leaves over it.
function pullLever(distance) {
  const sim = startAt('lever')
  const jumps = (x) => x < LEVER.x - 4.1 || (x > LEVER.x - 2.4 && x < LEVER.x - 1.5)
  play(sim, (s) => ({ dir: 1, jump: s.grounded && jumps(px(s)) }), (s) => arm(s) >= distance || s.over, 25)
  play(sim, () => ({}), () => false, 1.5)
  const left = arm(sim)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => s.checkpoint === AREA.end || s.over, 9)
  return { sim, left }
}
test('the lever starts with the stone down and the gate shut', () => {
  const sim = startAt('lever')
  play(sim, () => ({}), () => false, 3)
  assert.ok(sim.lever.rotation() > 0.1)
  assert.ok(sim.gate2 < 0.05)
  assert.ok(Math.abs(arm(sim) - 0.75) < 0.1)
})
test('the load too close to the pivot does not hold the gate', () => {
  const { sim, left } = pullLever(2.2)
  assert.notEqual(sim.checkpoint, AREA.end, `load at ${left}`)
})
for (const distance of [3.3, 3.5, 3.7])
  test(`the load at ${distance} m outweighs the stone and the gate stays open`, () => {
    const { sim, left } = pullLever(distance)
    assert.ok(left * 40 > LEVER.stone, `load at ${left}`)
    assert.equal(sim.checkpoint, AREA.end, `load at ${left}, player at ${px(sim)}, over ${sim.over}`)
  })

test('the load pushed back to the stone leaves room to get behind it', () => {
  const sim = startAt('lever')
  sim.player.setTranslation({ x: LEVER.x + 1.8, y: 3.4 }, true)
  play(sim, () => ({ dir: -1 }), () => false, 6)
  const stopped = arm(sim)
  assert.ok(stopped > 0 && stopped < 0.2, `load at ${stopped}`)
  play(sim, (s) => ({ dir: -1, jump: s.grounded && !s.groundThing }), (s) => px(s) < tx(s, 'load') - 0.5, 6)
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => arm(s) > 1.5, 8), `load at ${arm(sim)}`)
})

function reach(length) {
  const sim = startAt('swing')
  sim.swing.choice = SWING.lengths.indexOf(length)
  let widest = 0
  play(sim, () => ({}), () => false, 25)
  play(sim, () => ({}), (s) => { widest = Math.max(widest, Math.abs(seat(s.swing).x - SWING.x)); return false }, 8)
  return widest
}
test('the swing opens up only when its own period meets the pushes', () => {
  const widths = Object.fromEntries(SWING.lengths.map((l) => [l, reach(l)]))
  assert.ok(Math.abs(ownPeriod(3) - SWING.period) < 0.05)
  for (const l of SWING.lengths) if (l !== 3) assert.ok(widths[l] < widths[3] * 0.75, JSON.stringify(widths))
})
function cross(length) {
  const sim = startAt('swing')
  sim.swing.choice = SWING.lengths.indexOf(length)
  play(sim, () => ({}), () => false, 25)
  walkTo(sim, SWING.crankX + 0.8)
  const on = (s) => s.groundBody?.handle === s.seatBody.handle
  const x = (s) => seat(s.swing).x
  let previous = 0
  const jumped = play(sim, (s) => {
    const back = x(s) > previous
    previous = x(s)
    const go = !s.grounded || px(s) > SWING.crankX + 0.9 || (x(s) - SWING.x < -1.0 && !back)
    return { dir: go ? 1 : 0, jump: s.grounded && px(s) > SWING.crankX + 1.35 }
  }, (s) => on(s) || s.over, 20)
  if (!jumped || sim.over) return sim
  play(sim, (s) => {
    const forward = x(s) > previous
    previous = x(s)
    if (!on(s)) return { dir: 1 }
    const edge = px(s) - x(s) > 0.3
    return { dir: edge ? 0 : 1, jump: forward && x(s) - SWING.x > 1.1 }
  }, (s) => s.checkpoint === AREA.wheel || s.over, 20)
  return sim
}
test('the resonant swing carries the hero over', () => assert.equal(cross(3).checkpoint, AREA.wheel))
// Jumps off the swing at a given shift from the middle, standing at a given spot of the seat.
function leap(length, shift, spot) {
  const sim = startAt('swing')
  sim.swing.choice = SWING.lengths.indexOf(length)
  play(sim, () => ({}), () => false, 25)
  const start = seat(sim.swing)
  sim.player.setTranslation({ x: start.x, y: start.y + 0.7 }, true)
  sim.player.setLinvel(sim.seatBody.linvel(), true)
  play(sim, () => ({}), () => false, 1)
  let previous = seat(sim.swing).x, left = false
  play(sim, (s) => {
    const x = seat(s.swing).x, forward = x > previous
    previous = x
    if (left) return { dir: 1 }
    left = s.groundBody?.handle === s.seatBody.handle && forward && x - SWING.x > shift
    const off = px(s) - x - spot
    return left ? { dir: 1, jump: true } : { dir: Math.abs(off) > 0.06 ? -Math.sign(off) : 0 }
  }, (s) => s.checkpoint === AREA.wheel || s.over, 11)
  return sim.checkpoint === AREA.wheel
}
test('the jump off the swing forgives the moment and the spot, but not the wrong length', () => {
  for (const shift of [0.3, 0.9, 1.5]) for (const spot of [-0.1, 0.3]) {
    assert.ok(leap(3, shift, spot), `shift ${shift}, spot ${spot}`)
    for (const wrong of [2, 2.5, 3.5, 4]) assert.ok(!leap(wrong, shift, spot), `length ${wrong}, shift ${shift}, spot ${spot}`)
  }
})

const belt = (sim, id) => sim.belts.find((b) => b.id === id)
function crossAgainst(sim) {
  play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > -80.5 && px(s) < -79 }), (s) => px(s) > -76.4, 10)
}
test('the belt that runs against the hero is faster than any walk or hop', () => {
  for (const jump of [false, true]) {
    const sim = startAt('belts')
    crossAgainst(sim)
    play(sim, (s) => ({ dir: 1, jump: jump && s.grounded }), (s) => px(s) > BELTS[0].x1, 20)
    assert.ok(px(sim) < BELTS[0].x1 - 1, `jump ${jump}, player at ${px(sim)}`)
  }
})
// Stands on the button, then runs for the gate.
function runCorridor(sim, jump = false) {
  walkTo(sim, BUTTON.x)
  play(sim, () => ({}), () => false, 1)
  play(sim, (s) => ({ dir: 1, jump: jump && s.grounded }), (s) => s.checkpoint === AREA.cart, 9)
  return sim.checkpoint === AREA.cart
}
function reachButton() {
  const sim = startAt('belts')
  crossAgainst(sim)
  useLantern(sim)
  assert.equal(sim.lantern.amount, -3)
  walkTo(sim, -69.6)
  useLantern(sim)
  assert.equal(sim.lantern, null)
  return sim
}
test('a run alone, with or without jumps, is too slow for the gate', () => {
  for (const jump of [false, true]) assert.equal(runCorridor(reachButton(), jump), false)
})
test('the speed that runs against the hero does not help in the corridor', () => {
  const sim = startAt('belts')
  crossAgainst(sim)
  useLantern(sim)
  walkTo(sim, BUTTON.x)
  useLantern(sim)
  assert.equal(belt(sim, 'corridor').gifts.length, 1)
  assert.equal(runCorridor(sim), false)
})
test('the speed of the helper belt adds up with the walk and beats the gate', () => {
  const sim = reachButton()
  walkTo(sim, -62.2)
  useLantern(sim)
  assert.equal(sim.lantern.amount, 1.5)
  walkTo(sim, BUTTON.x)
  useLantern(sim)
  let top = 0
  play(sim, () => ({}), () => false, 1)
  play(sim, () => ({ dir: 1 }), (s) => { top = Math.max(top, s.player.linvel().x); return s.checkpoint === AREA.cart }, 9)
  assert.equal(sim.checkpoint, AREA.cart)
  assert.ok(Math.abs(top - PLAYER.speed - 1.5) < 0.05, `top speed ${top}`)
  assert.ok(sim.trail.time < 4.7, `time ${sim.trail.time}`)
})
test('both speeds left on one belt can still be sorted out', () => {
  const sim = startAt('belts')
  crossAgainst(sim)
  useLantern(sim)
  walkTo(sim, -62.2)
  useLantern(sim)
  assert.equal(belt(sim, 'helper').gifts.length, 2)
  useLantern(sim)
  assert.equal(sim.lantern.amount, -3)
})
// Pushes the shoe to `mark` metres, rides the cart and jumps for the ledge.
function ride(mark) {
  const sim = startAt('cart')
  const hop = (s) => s.grounded && px(s) > CART.x - 2 && px(s) < CART.x - 1
  play(sim, (s) => ({ dir: 1, jump: hop(s) }), (s) => tx(s, 'shoe') - CART.x >= mark - 0.1, 20)
  play(sim, () => ({}), () => false, 0.5)
  walkTo(sim, CART.x + 2.4)
  play(sim, (s) => ({ dir: -1, jump: s.grounded && px(s) < CART.x + 2.2 }), (s) => s.groundBody?.handle === s.cartBody.handle && Math.abs(px(s) - CART.x) < 0.5, 5)
  play(sim, () => ({}), () => false, 0.4)
  useLantern(sim)
  play(sim, () => ({}), (s) => s.cart.state === 'stopped' || s.over, 20)
  const stopped = sim.cart.s
  if (!sim.over) play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > CART.x + s.cart.s + 0.6 }), (s) => s.checkpoint === AREA.forest || s.over, 2.2)
  return { sim, stopped, shoe: tx(sim, 'shoe') - CART.x }
}
for (const mark of [11.7, 12, 12.3])
  test(`the shoe at ${mark} m stops the cart by the ledge`, () => {
    const { sim, stopped, shoe } = ride(mark)
    assert.ok(Math.abs(stopped - shoe * 1.5) < 0.2, `shoe ${shoe}, stopped ${stopped}`)
    assert.equal(sim.checkpoint, AREA.forest, `shoe ${shoe}, stopped ${stopped}, player ${px(sim)}`)
  })
test('nobody jumps from the running gondola to the ledge', () => {
  for (const mark of [12, 13, 14.5]) for (const at of [12.5, 14, 15, 16, 17, 18]) {
    const sim = startAt('cart')
    thing(sim, 'shoe').body.setTranslation({ x: CART.x + mark, y: 0.25 }, true)
    sim.player.setTranslation({ x: CART.x, y: 1.6 }, true)
    play(sim, () => ({}), () => false, 0.3)
    useLantern(sim)
    play(sim, (s) => ({ dir: 1, jump: s.grounded && s.cart.s > at && s.cart.v > 0 }), (s) => !s.cart.v || s.checkpoint === AREA.forest, 12)
    assert.equal(sim.checkpoint, AREA.cart, `shoe at ${mark}, jump at ${at}`)
  }
})
test('the shoe set too early leaves the cart short of the ledge', () => {
  const { sim } = ride(9)
  assert.equal(sim.over, null)
  assert.equal(sim.checkpoint, AREA.cart)
})
test('the shoe set too late lets the cart crash', () => assert.equal(ride(14).sim.over, 'died'))
test('the cart covers more and more metres every second', () => {
  const { sim } = ride(12)
  const steps = sim.trail.marks.slice(1, 5).map((m, i) => m - sim.trail.marks[i])
  steps.forEach((step, i) => assert.ok(Math.abs(step - 0.75 * (2 * i + 1)) < 0.1, steps.join(' ')))
})
test('an empty cart comes back by itself', () => {
  const sim = startAt('cart')
  Object.assign(sim.cart, { s: 9, state: 'stopped' })
  assert.ok(play(sim, () => ({}), (s) => s.cart.state === 'ready', 10))
})
test('the shoe pushed up to the gondola can be pushed away again', () => {
  const sim = startAt('cart')
  sim.player.setTranslation({ x: CART.x + 5, y: 0.6 }, true)
  play(sim, () => ({ dir: -1 }), () => false, 5)
  assert.ok(Math.abs(tx(sim, 'shoe') - CART.x - CART.groove.from) < 0.05)
  play(sim, (s) => ({ dir: -1, jump: s.grounded }), (s) => s.groundBody?.handle === s.cartBody.handle, 4)
  walkTo(sim, CART.x)
  play(sim, () => ({ dir: 1 }), (s) => tx(s, 'shoe') - CART.x > 6, 8)
  assert.ok(tx(sim, 'shoe') - CART.x > 6)
})
test('the shoe pushed to the end of its groove can be pushed back from behind', () => {
  const sim = startAt('cart')
  sim.player.setTranslation({ x: CART.x + 3, y: 0.6 }, true)
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => tx(s, 'shoe') - CART.x > CART.groove.to - 0.02, 20))
  play(sim, () => ({ dir: 1 }), () => false, 1)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => px(s) > tx(s, 'shoe') + 0.6 && s.grounded, 4)
  assert.ok(play(sim, () => ({ dir: -1 }), (s) => tx(s, 'shoe') - CART.x < 12, 5))
})
test('the ledge by the rails cannot be reached on foot', () => {
  const sim = startAt('cart')
  sim.player.setTranslation({ x: -23, y: 0.6 }, true)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => s.checkpoint === AREA.forest, 8)
  assert.equal(sim.checkpoint, AREA.cart)
})

const ownX = (sim) => wagonSeats(sim.wagons).own.x
// Walks along the terrace, hops only up the steps and over the boxes in the way, and lands right behind them.
const boxNear = (s, dir, but, from, to) => s.things.some((t) => {
  const p = t.body.translation(), ahead = (p.x - px(s)) * dir
  return t.ballast && t.id !== but && Math.abs(p.y - s.player.translation().y) < 0.9 && ahead > from && ahead < to
})
const climbs = (s, dir) => (dir > 0 ? px(s) > 38.2 && px(s) < TERRACE.x0 - 0.1 : px(s) > TERRACE.x1) && s.player.translation().y < TERRACE.top + 0.3
const stroll = (dir, but) => (s) => ({
  dir: s.grounded || px(s) < 41 || px(s) > TERRACE.x1 - 1 || boxNear(s, dir, but, -0.45, 0.8) ? dir : 0,
  jump: s.grounded && (climbs(s, dir) || boxNear(s, dir, but, 0, 0.7)),
})
// Pushes boxes off the terrace onto the other wagon, boards the own one and stands at its left side.
function board(count) {
  const sim = startAt('push')
  for (const id of ['ballast2', 'ballast1', 'ballast0'].slice(0, count)) {
    if (px(sim) > tx(sim, id) - 0.6) assert.ok(play(sim, stroll(-1), (s) => s.grounded && px(s) < tx(s, id) - 0.7, 9))
    assert.ok(play(sim, stroll(1, id), (s) => thing(s, id).body.translation().y < TERRACE.top - 0.2, 15), `${id}, player ${px(sim)}`)
    play(sim, () => ({}), () => false, 1)
  }
  play(sim, stroll(1), (s) => px(s) > WAGONS.ownX - 0.2, 12)
  play(sim, () => ({}), () => false, 1)
  play(sim, () => ({ dir: -1 }), (s) => px(s) < WAGONS.ownX - 0.3, 4)
  play(sim, () => ({}), () => false, 0.5)
  return sim
}
// The hero takes the bar of the other wagon first, the push follows by itself.
function shove(sim) {
  useLantern(sim)
  assert.ok(play(sim, () => ({}), (s) => s.wagons.state === 'push', 2), `player at ${px(sim)}`)
}
const passed = (s) => s.checkpoint === AREA.throw || s.over
// `front`: go to the front edge at once and jump when the gate is `near` metres away; otherwise stand until the bell.
function rideWagon(count, { front = true, near = 0.4 } = {}) {
  const sim = board(count)
  shove(sim)
  play(sim, (s) => ({
    dir: front || s.wagons.rung ? 1 : 0,
    jump: s.grounded && px(s) > ownX(s) + 0.5 && (WAGONS.toGate - s.wagons.own.s < near || (!front && s.wagons.rung)),
  }), passed, 14)
  return sim
}
test('the hero steps up to the bar before the push, wherever on the left half of the wagon he stands', () => {
  for (const from of [49.3, 49.6, 49.95]) {
    const sim = board(0)
    sim.player.setTranslation({ x: from, y: sim.player.translation().y }, true)
    play(sim, () => ({}), () => false, 0.2)
    shove(sim)
    assert.ok(barGap(sim) > 0.1 && barGap(sim) < 0.26, `from ${from} the bar is ${barGap(sim)} m away`)
  }
})
test('the push is the same for both wagons, so their paths differ as their masses', () => {
  for (const count of [0, 1, 2, 3]) {
    const sim = board(count)
    shove(sim)
    play(sim, () => ({}), (s) => s.wagons.rung || s.wagons.met, 10)
    const { own, other, pushed } = sim.wagons
    assert.deepEqual(pushed, { own: 70, other: 40 + 50 * count })
    assert.ok(Math.abs(own.s * 70 - other.s * pushed.other) < 20, `boxes ${count}: ${own.s} and ${other.s}`)
  }
})
for (const front of [true, false])
  test(`two boxes bring the hero to the gate with the bell, ${front ? 'at the front edge' : 'standing still'}`, () => {
    const sim = rideWagon(2, { front })
    assert.equal(sim.checkpoint, AREA.throw, `player ${px(sim)}, over ${sim.over}, ${JSON.stringify(sim.wagons)}`)
  })
test('from the docked wagon the hero simply walks off', () => {
  const sim = board(2)
  shove(sim)
  play(sim, (s) => ({ dir: s.wagons.docked ? 1 : 0 }), passed, 14)
  assert.equal(sim.checkpoint, AREA.throw, `player ${px(sim)}, over ${sim.over}`)
})
test('any other load fails, whatever the moment of the jump', () => {
  for (const count of [0, 1, 3]) for (const near of [0.1, 1, 2, 2.5, 3, 3.5]) for (const front of [true, false]) {
    const sim = rideWagon(count, { front, near })
    assert.notEqual(sim.checkpoint, AREA.throw, `boxes ${count}, near ${near}, front ${front}`)
  }
})
test('a step forward on the free wagon rolls it back, and momentum is kept', () => {
  const sim = board(2)
  shove(sim)
  play(sim, () => ({}), (s) => s.wagons.state === 'run', 3)
  const momentum = (s) => s.wagons.own.v * WAGONS.mass.own + s.player.linvel().x * PLAYER.mass
  play(sim, () => ({}), () => false, 0.2)
  const before = momentum(sim), speed = sim.wagons.own.v
  play(sim, () => ({ dir: 1 }), () => false, 0.25)
  assert.ok(sim.wagons.own.v < speed - 0.8, `${speed} then ${sim.wagons.own.v}`)
  assert.ok(Math.abs(momentum(sim) - before) < 3, `${before} then ${momentum(sim)}`)
})
test('the hero who has slipped between two boxes gets out of the gap', () => {
  for (let gap = 0.26; gap < 0.37; gap += 0.02) {
    const sim = startAt('push'), y = TERRACE.top + 0.22
    thing(sim, 'ballast0').body.setTranslation({ x: 42.79 - gap / 2, y }, true)
    thing(sim, 'ballast1').body.setTranslation({ x: 43.21 + gap / 2, y }, true)
    sim.player.setTranslation({ x: 43, y: TERRACE.top + 1 }, true)
    play(sim, () => ({}), () => false, 1)
    assert.ok(play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => px(s) > 43.8, 4), `gap ${gap}, player at ${px(sim)}`)
  }
})
test('hops on the free wagon keep the momentum too, with a box on it or without', () => {
  for (const count of [0, 1]) for (const dir of [0, -1]) {
    const sim = board(0)
    if (count) thing(sim, 'ballast2').body.setTranslation({ x: WAGONS.ownX + 0.5, y: WAGONS.top + 0.3 }, true)
    play(sim, () => ({}), () => false, 0.5)
    shove(sim)
    play(sim, () => ({}), (s) => s.wagons.state === 'run', 3)
    play(sim, () => ({}), () => false, 0.2)
    const mass = WAGONS.mass.own + 50 * count, momentum = (s) => s.wagons.own.v * mass + s.player.linvel().x * PLAYER.mass
    const before = momentum(sim), hop = `boxes ${count}, dir ${dir}, ${before} before`
    assert.ok(play(sim, (s) => ({ dir, jump: s.grounded }), (s) => !s.grounded, 1), hop)
    assert.ok(Math.abs(momentum(sim) - before) < 1, `${hop}, ${momentum(sim)} in the air`)
    // A hop to the left ends on the ground, which takes the rest.
    if (dir) continue
    assert.ok(play(sim, () => ({}), (s) => s.grounded, 2), hop)
    play(sim, () => ({}), () => false, 0.1)
    assert.equal(sim.wagons.empty, mass)
    assert.ok(Math.abs(momentum(sim) - before) < 1, `${hop}, ${momentum(sim)} after the landing`)
  }
})
test('after a miss the wagons roll home with the hero, who can climb back for one more box', () => {
  const sim = board(1)
  shove(sim)
  assert.ok(play(sim, () => ({}), (s) => s.wagons.state === 'back', 25))
  assert.ok(play(sim, () => ({}), (s) => s.wagons.state === 'ready', 10))
  assert.equal(sim.over, null)
  play(sim, (s) => ({ dir: -1, jump: s.grounded }), (s) => s.grounded && s.player.translation().y > TERRACE.top && px(s) < 45, 8)
  assert.ok(px(sim) < TERRACE.x1 && sim.player.translation().y > TERRACE.top, `player ${px(sim)}, ${sim.player.translation().y}`)
})

// Carries the speeds of the named belts, from the nearest one back, to the belt that throws.
function charge(names) {
  const sim = startAt('throw')
  for (const name of names) {
    assert.ok(play(sim, (s) => ({ dir: Math.sign(belt(s, name).x0 + 0.9 - px(s)) }), (s) => nearest(s)?.id === name, 12), `${name}, player ${px(sim)}`)
    useLantern(sim)
    assert.equal(sim.lantern?.amount, BELTS.find((b) => b.id === name).speed, name)
    assert.ok(play(sim, (s) => ({ dir: 1, jump: s.grounded && s.pushed?.id === 'cargo' }), (s) => px(s) > 75.7, 12))
    play(sim, () => ({}), () => false, 0.5)
    assert.equal(sim.over, null)
    useLantern(sim)
    assert.equal(sim.lantern, null)
    if (name !== names.at(-1)) play(sim, (s) => ({ dir: -1, jump: s.grounded && s.pushed?.id === 'cargo' }), (s) => px(s) < 74.6, 5)
  }
  play(sim, (s) => ({ dir: -1, jump: s.grounded && s.pushed?.id === 'cargo' }), (s) => px(s) < tx(s, 'cargo') - 0.7, 6)
  play(sim, () => ({}), () => false, 1.6)
  return sim
}
function throwBox(names) {
  const sim = charge(names)
  play(sim, (s) => ({ dir: tx(s, 'cargo') < THROW.edge - 4.1 ? 1 : 0 }), (s) => s.thrower.last, 12)
  play(sim, () => ({}), () => false, 1.2)
  return sim
}
test('the box flies the speed times the time of the fall, and only 5 m/s hits the bucket', () => {
  for (const [names, v] of [[['fast'], 4], [['middle'], 3], [['slow', 'middle'], 5]]) {
    const sim = throwBox(names), { last } = sim.thrower
    assert.ok(Math.abs(last.v - v) < 0.15, `${names}: ${JSON.stringify(last)}`)
    assert.equal(sim.thrower.caught > 0.5, v === 5, `${names}: ${JSON.stringify(last)}`)
    if (v !== 5) assert.ok(Math.abs(last.time - 0.8) < 0.35)
  }
})
for (const v of [1, 2, 3, 4, 6, 7, 9])
  test(`a belt at ${v} m/s misses the bucket and the box comes back`, () => {
    const sim = startAt('throw')
    belt(sim, 'thrower').gifts.push({ kind: 'speed', amount: v })
    play(sim, () => ({}), () => false, 3)
    thing(sim, 'cargo').body.setTranslation({ x: THROW.edge - 3.7, y: 2.15 }, true)
    assert.ok(play(sim, () => ({}), (s) => s.thrower.last, 8))
    play(sim, () => ({}), () => false, 4)
    assert.equal(sim.thrower.bridge, 0)
    assert.ok(Math.abs(tx(sim, 'cargo') - THROW.home) < 0.1, `cargo ${tx(sim, 'cargo')}`)
    assert.equal(sim.over, null)
  })
test('with the box in the bucket the bridge comes down and leads across', () => {
  const sim = throwBox(['slow', 'middle'])
  assert.ok(play(sim, () => ({}), (s) => s.thrower.bridge === 1, 5))
  play(sim, () => ({ dir: 1 }), (s) => s.checkpoint === AREA.slope || s.over, 10)
  assert.equal(sim.checkpoint, AREA.slope, `player ${px(sim)}`)
})
test('a child in the bucket weighs it down as well, but there is no way up from there', () => {
  for (const dir of [0, 1, -1]) {
    const sim = startAt('throw')
    sim.player.setTranslation({ x: THROW.edge + 4.21, y: 0 }, true)
    assert.ok(play(sim, () => ({}), (s) => s.thrower.bridge === 1, 4))
    assert.ok(play(sim, () => ({ dir, jump: true }), (s) => s.over, 5), `dir ${dir}`)
    assert.equal(sim.checkpoint, AREA.throw)
  }
})
test('a box that comes out of the pipe does not stay on the head', () => {
  for (const dx of [-0.1, 0, 0.15]) {
    const sim = startAt('throw')
    sim.player.setTranslation({ x: THROW.home + dx, y: 2.5 }, true)
    thing(sim, 'cargo').body.setTranslation({ x: 83, y: THROW.lost - 0.1 }, true)
    play(sim, () => ({}), () => false, 3)
    assert.ok(thing(sim, 'cargo').body.translation().y < THROW.top + THROW.size, `dx ${dx}`)
  }
})
test('the hero cannot fly over the pit from the fastest belt', () => {
  for (const at of [0.2, 0.6, 1.2]) {
    const sim = startAt('throw')
    belt(sim, 'thrower').gifts.push({ kind: 'speed', amount: 9 })
    sim.player.setTranslation({ x: 75.8, y: 2.5 }, true)
    play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > THROW.edge - at }), (s) => s.over || s.checkpoint === AREA.slope, 9)
    assert.notEqual(sim.checkpoint, AREA.slope)
    assert.ok(sim.over)
  }
})
// Pushes the foot of the slope out to `distance` and rides the lift.
function lift(distance) {
  const sim = startAt('slope')
  const hop = (s) => s.grounded && s.pushed?.id === 'foot'
  play(sim, (s) => ({ dir: 1, jump: hop(s) }), (s) => px(s) > SLOPE.topX - 1.2, 12)
  if (distance > SLOPE.start) {
    play(sim, () => ({ dir: -1 }), (s) => s.lift.foot >= distance - 0.1, 12)
    play(sim, () => ({}), () => false, 0.6)
  }
  play(sim, () => ({ dir: 1 }), (s) => px(s) > SLOPE.liftX - 0.3, 9)
  play(sim, () => ({}), () => false, 0.6)
  const { foot } = sim.lift
  useLantern(sim)
  play(sim, (s) => ({ dir: s.lift.state === 'stopped' ? 1 : 0 }), (s) => s.checkpoint === AREA.swing || s.over, 16)
  return { sim, foot }
}
for (const distance of [3.8, 4, 4.6])
  test(`the slope drawn out to ${distance} m lifts the hero gently`, () => {
    const { sim, foot } = lift(distance)
    assert.equal(sim.checkpoint, AREA.swing, `foot ${foot}, player ${px(sim)}, over ${sim.over}, ${JSON.stringify(sim.lift)}`)
  })
test('the steep slope throws the lift against the stop', () => {
  for (const distance of [2.4, 3]) assert.equal(lift(distance).sim.over, 'died')
})
// The hero sets the lift going from its left edge and steps out at once.
function sendEmpty(distance) {
  const sim = startAt('slope')
  thing(sim, 'foot').body.setTranslation({ x: SLOPE.topX - distance, y: 2.2 }, true)
  sim.player.setTranslation({ x: SLOPE.liftX - 0.5, y: 2.5 }, true)
  play(sim, () => ({}), () => false, 0.4)
  useLantern(sim)
  assert.equal(sim.lift.state, 'run')
  return sim
}
test('the empty lift goes up faster, breaks the beam and hurts nobody', () => {
  const sim = sendEmpty(4)
  assert.ok(play(sim, (s) => ({ dir: px(s) > 96 ? -1 : 0 }), (s) => s.lift.state === 'stopped', 6))
  assert.ok(sim.lift.hit > 2 * SLOPE.softHit)
  assert.equal(sim.lift.load, SLOPE.cabin)
  assert.equal(sim.over, 'lost')
})
test('the lift comes down to the ground and no lower when the slope is drawn out under the load', () => {
  const sim = sendEmpty(4.8)
  play(sim, () => ({}), () => false, 1)
  thing(sim, 'foot').body.setTranslation({ x: SLOPE.topX - SLOPE.far, y: 2.2 }, true)
  assert.ok(play(sim, () => ({}), (s) => s.lift.state === 'ready', 8))
  assert.equal(sim.lift.s, 0)
})
test('the slope drawn out too far cannot lift the hero, who may try again', () => {
  const { sim } = lift(6)
  assert.equal(sim.over, null)
  assert.equal(sim.lift.state, 'ready')
  assert.ok(pullAlong(sim.lift) < 40 * 9.81)
})
test('the ledge by the lift cannot be reached without it', () => {
  const sim = startAt('slope')
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => s.checkpoint === AREA.swing, 14)
  assert.equal(sim.checkpoint, AREA.slope)
})
// The hero stands under something that comes down. Returns how far it moved them and how fast.
function under(sim, x, seconds) {
  sim.player.setTranslation({ x, y: 2.5 }, true)
  play(sim, () => ({}), () => false, 0.3)
  const at = sim.player.translation()
  let fastest = 0, moved = 0
  play(sim, () => ({}), () => {
    const p = sim.player.translation(), v = sim.player.linvel()
    fastest = Math.max(fastest, Math.hypot(v.x, v.y))
    moved = Math.max(moved, Math.hypot(p.x - at.x, p.y - at.y))
  }, seconds)
  return { fastest, moved }
}
test('a gate comes to rest on the hero and closes when they have left', () => {
  for (const [id, name, gate] of [['weight', 'gate', GATE], ['lever', 'gate2', GATE2]])
    for (const dx of [-0.1, 0, 0.2]) {
      const sim = startAt(id)
      sim[name] = 1
      const { fastest, moved } = under(sim, gate.x + dx, 3)
      assert.ok(moved < 0.02 && fastest < 0.3, `${name} at ${dx}: moved ${moved}, ${fastest} m/s`)
      assert.ok(sim[name] > 0.3)
      play(sim, () => ({ dir: 1 }), (s) => s[name] === 0, 3)
      assert.equal(sim[name], 0)
    }
})
test('the lift waits above the head of somebody under it and lets them out', () => {
  const sim = startAt('slope')
  Object.assign(sim.lift, { s: SLOPE.rise, state: 'back' })
  const { moved } = under(sim, SLOPE.liftX, 5)
  assert.ok(moved < 0.02)
  assert.ok(sim.lift.s > 1.2)
  assert.ok(play(sim, (s) => ({ dir: -1, jump: s.grounded }), (s) => px(s) < SLOPE.liftX - 1.4, 4))
  assert.ok(play(sim, () => ({}), (s) => s.lift.state === 'ready', 6))
})
