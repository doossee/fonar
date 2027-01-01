import { AREA, beyond, play, px, thing, tx, walkTo } from './bot.js'
import { leverArm } from './sim.js'
import { SWING, seat } from './swing.js'
import { AT } from './way.js'
import { BUTTON, LEVER } from './world.js'

// How the players of the tests cross the places without a calculation, from wherever they have walked in to the next place.
const use = (sim) => play(sim, () => ({ use: true }), () => true)
const stand = (sim, seconds) => play(sim, () => ({}), () => false, seconds)
const reached = (id) => (sim) => sim.checkpoint >= AREA[id] || !!sim.over

// Through the belt that runs against the hero: it is jumped onto, for it begins higher than the ground.
export const crossAgainst = (sim) =>
  play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > AT.belts + 5.5 && px(s) < AT.belts + 7 }), (s) => px(s) > AT.belts + 9.6, 20)
// Takes the grip of the crate, pushes the crate to `stopAt` and gives the grip back.
export function pushCrateTo(sim, stopAt) {
  walkTo(sim, AT.crate + 5.5)
  use(sim)
  play(sim, () => ({ dir: 1 }), (s) => tx(s, 'crate') > stopAt)
  use(sim)
  play(sim, () => ({}), (s) => Math.abs(thing(s, 'crate').body.linvel().x) < 0.01, 3)
}
// Onto the crate and from there onto the ledge.
export function climbCrate(sim) {
  const crate = tx(sim, 'crate')
  walkTo(sim, crate - 1.6)
  play(sim, (s) => ({ dir: 1, jump: s.grounded && (s.groundThing ? px(s) > crate + 0.3 : px(s) > crate - 1.2) }), reached('weight'), 8)
}
// The run and the jump take as long as the swing needs from here to the near end of its way.
const COMES = 0.5
// Waits until the swing flies to the edge, jumps onto it, and off it while it flies forward.
export function rideSwing(sim) {
  walkTo(sim, SWING.crankX + 0.5)
  stand(sim, 0.5)
  const on = (s) => s.groundBody?.handle === s.seatBody.handle, x = (s) => seat(s.swing).x
  let previous = -Infinity, started = false
  const jumped = play(sim, (s) => {
    started ||= previous > SWING.x + COMES && x(s) <= SWING.x + COMES
    previous = x(s)
    return { dir: started ? 1 : 0, jump: s.grounded && px(s) > SWING.crankX + 1.35 }
  }, (s) => on(s) || s.over, 20)
  if (!jumped || sim.over) return
  play(sim, (s) => {
    const forward = x(s) > previous
    previous = x(s)
    if (!on(s)) return { dir: 1 }
    return { dir: px(s) - x(s) > 0.3 ? 0 : 1, jump: forward && x(s) - SWING.x > 1.1 }
  }, (s) => beyond('swing')(s) || s.over, 20)
}
export const armOfLoad = (sim) => leverArm(sim, thing(sim, 'load').body.translation())
// Climbs the plank, jumps over the stone and pushes the load to `distance`.
export function pushLoadTo(sim, distance) {
  const jumps = (x) => x < LEVER.x - 4.1 || (x > LEVER.x - 2.4 && x < LEVER.x - 1.5)
  play(sim, (s) => ({ dir: 1, jump: s.grounded && jumps(px(s)) }), (s) => armOfLoad(s) >= distance || s.over, 25)
  stand(sim, 1.5)
}
export const CROSSINGS = {
  // The speed of the first belt is thrown away behind it, that of the helper belt goes to the long one.
  belts(sim) {
    crossAgainst(sim)
    use(sim)
    walkTo(sim, AT.belts + 16.4)
    use(sim)
    walkTo(sim, AT.belts + 23.8)
    use(sim)
    walkTo(sim, BUTTON.x)
    use(sim)
    play(sim, () => ({ dir: 1 }), (s) => beyond('belts')(s) || s.over, 14)
  },
  forest: (sim) => play(sim, (s) => ({ dir: 1, jump: s.grounded && px(s) > AT.crate - 0.3 }), (s) => px(s) > AT.crate + 1.6 || s.over, 20),
  crate(sim) {
    pushCrateTo(sim, AT.crate + 12.85)
    climbCrate(sim)
  },
  swing(sim) {
    walkTo(sim, SWING.crankX)
    for (let i = 0; i < SWING.lengths.length && SWING.lengths[sim.swing.choice] !== 3; i++) {
      use(sim)
      stand(sim, 0.3)
    }
    stand(sim, 25)
    rideSwing(sim)
  },
  lever(sim) {
    pushLoadTo(sim, 3.5)
    play(sim, (s) => ({ dir: 1, jump: s.grounded }), reached('end'), 9)
  },
  end: (sim) => play(sim, () => ({ dir: 1 }), (s) => s.finished, 40),
}
