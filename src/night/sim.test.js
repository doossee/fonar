import test from 'node:test'
import assert from 'node:assert/strict'
import { G } from './units.js'
import { AT } from './way.js'
import { GATE, GATE2, LEVER, BELTS, BUTTON, PLAYER } from './world.js'
import { useLantern } from './sim.js'
import { AREA, beyond, jumpFrom, play, px, startAt, thing, tx, walkTo } from './bot.js'
import { armOfLoad, climbCrate, crossAgainst, pushCrateTo, pushLoadTo, rideSwing } from './crossings.js'
import { SWING, ownPeriod, seat } from './swing.js'

test('the first pit can be jumped, and walking into it is death', () => {
  const sim = startAt('forest')
  assert.ok(play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > AT.crate - 0.3 }), (s) => px(s) > AT.crate + 1.6))
  assert.equal(sim.over, null)
  const other = startAt('forest')
  play(other, () => ({ dir: 1 }), (s) => s.over)
  assert.equal(other.over, 'died')
})
test('the crate with its grip gives way to a running start by centimetres and then stands', () => {
  const sim = startAt('crate')
  play(sim, () => ({ dir: 1 }), () => false, 3)
  const nudged = tx(sim, 'crate')
  assert.ok(nudged - AT.crate - 6.6 < 0.05)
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
    walkTo(sim, AT.crate + 5.5)
    useLantern(sim)
    play(sim, () => ({ dir: 1 }), (s) => tx(s, 'crate') > AT.crate + 10)
    play(sim, () => ({ dir: 1, use: !sim.brake }), (s) => s.brake)
    play(sim, () => ({ dir: held }), (s) => s.brake.distance !== null, 3)
    const { v, distance } = sim.brake, law = v ** 2 / (2 * G)
    assert.ok(v > 1 && Math.abs(distance - law) < 0.05, `held ${held}: ${v} m/s, ${distance} m, the law says ${law} m`)
  }
})
test('the grip that was given back can be taken again and the crate goes on', () => {
  const sim = startAt('crate')
  pushCrateTo(sim, AT.crate + 9)
  const stood = tx(sim, 'crate')
  useLantern(sim)
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => tx(s, 'crate') > stood + 1, 5))
})
test('the ledge cannot be reached without the crate', () => {
  const sim = startAt('crate')
  useLantern(sim)
  sim.player.setTranslation({ x: AT.crate + 12, y: 0.6 }, true)
  play(sim, jumpFrom(AT.crate + 13.75), (s) => s.over || px(s) > AT.weight + 1.6, 6)
  assert.equal(sim.over, 'died')
})
test('the crate may fall as soon as the hero stands on the ledge', () => {
  for (const [x, over] of [[AT.weight + 1.6, null], [AT.crate + 13, 'lost']]) {
    const sim = startAt('crate')
    sim.player.setTranslation({ x, y: 2.5 }, true)
    thing(sim, 'crate').body.setTranslation({ x: AT.weight + 0.65, y: -3 }, true)
    play(sim, () => ({}), () => false, 1)
    assert.equal(sim.over, over)
  }
})
test('the crate without grip does not stop and is lost in the pit', () => {
  const sim = startAt('crate')
  walkTo(sim, AT.crate + 5.5)
  useLantern(sim)
  play(sim, () => ({ dir: 1 }), (s) => tx(s, 'crate') > AT.crate + 9)
  play(sim, () => ({}), (s) => s.over, 10)
  assert.equal(sim.over, 'lost')
})
for (const stopAt of [12.65, 12.85, 13.05, 13.2])
  test(`the crate stopped ${stopAt} m into its place is a step to the ledge`, () => {
    const sim = startAt('crate')
    pushCrateTo(sim, AT.crate + stopAt)
    const crate = tx(sim, 'crate')
    assert.ok(crate < AT.weight, `crate at ${crate}`)
    climbCrate(sim)
    assert.equal(sim.checkpoint, AREA.weight, `crate at ${crate}, player at ${px(sim)}`)
  })
test('the heavy boulder breaks the bridge', () => {
  const sim = startAt('weight')
  play(sim, () => ({ dir: 1 }), (s) => !s.bridge, 30)
  assert.equal(sim.bridge, null)
})
test('the weightless boulder glides over the bridge but keeps its mass', () => {
  const sim = startAt('weight')
  walkTo(sim, tx(sim, 'boulder') - 1.2)
  useLantern(sim)
  play(sim, () => ({ dir: 1 }), (s) => tx(s, 'boulder') > AT.weight + 11, 20)
  const speed = thing(sim, 'boulder').body.linvel().x
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => tx(s, 'boulder') > AT.weight + 18, 20))
  assert.ok(sim.bridge)
  assert.ok(speed > 1)
})
test('the boulder that has given its weight away may fly off', () => {
  const sim = startAt('weight')
  walkTo(sim, tx(sim, 'boulder') - 1.2)
  useLantern(sim)
  thing(sim, 'boulder').body.setTranslation({ x: AT.weight + 10, y: 40 }, true)
  play(sim, () => ({}), () => false, 1)
  assert.equal(sim.over, null)
})
test('the walk to the light ends the game, and tells it once', () => {
  const sim = startAt('end'), told = []
  play(sim, () => ({ dir: 1 }), (s) => { told.push(...s.events); return false }, 10)
  assert.ok(sim.finished)
  assert.deepEqual(told.filter((event) => event === 'home'), ['home'])
})

// Climbs the plank, jumps over the stone, pushes the load to `distance` and leaves over it.
function pullLever(distance) {
  const sim = startAt('lever')
  pushLoadTo(sim, distance)
  const left = armOfLoad(sim)
  play(sim, (s) => ({ dir: 1, jump: s.grounded }), (s) => s.checkpoint === AREA.end || s.over, 9)
  return { sim, left }
}
test('the lever starts with the stone down and the gate shut', () => {
  const sim = startAt('lever')
  play(sim, () => ({}), () => false, 3)
  assert.ok(sim.lever.rotation() > 0.1)
  assert.ok(sim.gate2 < 0.05)
  assert.ok(Math.abs(armOfLoad(sim) - 0.75) < 0.1)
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
  const stopped = armOfLoad(sim)
  assert.ok(stopped > 0 && stopped < 0.2, `load at ${stopped}`)
  play(sim, (s) => ({ dir: -1, jump: s.grounded && !s.groundThing }), (s) => px(s) < tx(s, 'load') - 0.5, 6)
  assert.ok(play(sim, () => ({ dir: 1 }), (s) => armOfLoad(s) > 1.5, 8), `load at ${armOfLoad(sim)}`)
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
  rideSwing(sim)
  return sim
}
test('the resonant swing carries the hero over', () => assert.ok(beyond('swing')(cross(3))))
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
  }, (s) => beyond('swing')(s) || s.over, 11)
  return beyond('swing')(sim)
}
test('the jump off the swing forgives the moment and the spot, but not the wrong length', () => {
  for (const shift of [0.3, 0.9, 1.5]) for (const spot of [-0.1, 0.3]) {
    assert.ok(leap(3, shift, spot), `shift ${shift}, spot ${spot}`)
    for (const wrong of [2, 2.5, 3.5, 4]) assert.ok(!leap(wrong, shift, spot), `length ${wrong}, shift ${shift}, spot ${spot}`)
  }
})

const belt = (sim, id) => sim.belts.find((b) => b.id === id)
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
  play(sim, (s) => ({ dir: 1, jump: jump && s.grounded }), beyond('belts'), 9)
  return beyond('belts')(sim)
}
function reachButton() {
  const sim = startAt('belts')
  crossAgainst(sim)
  useLantern(sim)
  assert.equal(sim.lantern.amount, -3)
  walkTo(sim, AT.belts + 16.4)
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
  walkTo(sim, AT.belts + 23.8)
  useLantern(sim)
  assert.equal(sim.lantern.amount, 1.5)
  walkTo(sim, BUTTON.x)
  useLantern(sim)
  let top = 0
  play(sim, () => ({}), () => false, 1)
  play(sim, () => ({ dir: 1 }), (s) => { top = Math.max(top, s.player.linvel().x); return beyond('belts')(s) }, 9)
  assert.ok(beyond('belts')(sim))
  assert.ok(Math.abs(top - PLAYER.speed - 1.5) < 0.05, `top speed ${top}`)
  assert.ok(sim.trail.time < 4.7, `time ${sim.trail.time}`)
})
// The speed of the helper belt is already on the long belt, the hero stands behind the button.
function readyToRun(speed) {
  const sim = reachButton()
  belt(sim, 'corridor').gifts = [{ kind: 'speed', amount: speed }]
  return sim
}
test('a hop over the button does not keep the gate open, wherever the hopping begins', () => {
  for (let from = AT.belts + 21.6; from < AT.belts + 25.6; from += 0.1) {
    const sim = readyToRun(1.5)
    play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > from }), beyond('belts'), 14)
    assert.ok(!beyond('belts')(sim), `hops from ${from - AT.belts} m on`)
  }
})
test('whoever only runs over the button puts it down and gets through', () => {
  const sim = readyToRun(1.5), events = []
  play(sim, () => ({ dir: 1 }), (s) => { events.push(...s.events); return beyond('belts')(s) }, 14)
  assert.ok(events.includes('plate') && beyond('belts')(sim))
})
test('nobody slides under the gate with less speed than 17 m in 5 s asks for', () => {
  for (const [speed, wins] of [[0.5, false], [0.7, false], [0.9, true]]) assert.equal(runCorridor(readyToRun(speed)), wins, `belt ${speed} m/s`)
})
test('both speeds left on one belt can still be sorted out', () => {
  const sim = startAt('belts')
  crossAgainst(sim)
  useLantern(sim)
  walkTo(sim, AT.belts + 23.8)
  useLantern(sim)
  assert.equal(belt(sim, 'helper').gifts.length, 2)
  useLantern(sim)
  assert.equal(sim.lantern.amount, -3)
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
