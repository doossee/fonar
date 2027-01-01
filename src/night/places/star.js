import { judge, pullCord, sameNight } from '../attempt.js'
import { carryBy, letDown } from '../carry.js'
import { frameByStar } from '../carried.js'
import { takeHold } from '../dial.js'
import { smooth } from '../look/ease.js'
import { lose } from '../lose.js'
import { createPebble, isIdle, shoot, stepPebble } from '../pebble.js'
import { STAR, burn, createStar, drawCord, meetsStar, pullOf, seatByStar, sits, stepStar, takePole } from '../star.js'
import { DT, towards } from '../units.js'
import { AT } from '../way.js'

// How a flight round the star ends, and how fast, in m/s, the step follows the notches.
const ENDS = ['burns', 'hits', 'deep', 'flewby', 'caught'], STEP_SPEED = 1.5
// So high the hands find a pole in a jump.
const TOP = 2.9
const poleAt = (x) => Math.abs(Math.abs(x) - STAR.wall) < 0.6
function run(sim) {
  const { star, input, player, tasks } = sim, { x, y } = player.translation(), at = { x: x - STAR.x, y: y - STAR.y }
  sim.events.push(...stepPebble(sim.pebble, DT))
  star.known = sim.pebble.known
  star.seat = star.state === 'free' ? towards(star.seat, tasks.star.set, STEP_SPEED * DT) : star.seat
  if (star.state === 'free') {
    if (sim.grounded || Math.abs(at.x) > STAR.wall) return
    // In a jump the hands find the pole by themselves; whoever has only stepped off the edge reaches for it as soon as they fall.
    const out = Math.abs(at.x) - STAR.far, finds = Math.abs(out) < 0.25 || (out > 0 && at.y < STAR.step - 0.05)
    if (meetsStar(at.x, at.y)) {
      burn(star, at.x, at.y)
      sim.events.push('burns')
      lose(sim, 'died')
    } else if (finds && at.y > -0.4 && at.y < TOP) {
      reach(sim, at)
      sim.events.push('pole')
    } else return
  }
  const event = stepStar(star, input.dir, DT)
  if (event) sim.events.push(event)
  if (ENDS.includes(event) && tasks.star.state === 'runs') judge(sim, 'star')
  carryBy(sim, seatByStar(star), frameByStar(star))
  if (event === 'off') letDown(sim)
}
function reach({ star, tasks }, { x, y }) {
  star.seat = tasks.star.set
  star.fold = 0
  takePole(star, Math.sign(x), x, y)
}
// The star pulls whoever is near it. Feet on the ground hold against that; in the air one drifts towards it.
const NEAR = 14
function drift(sim) {
  const { x, y } = sim.player.translation(), dx = x - STAR.x, dy = y - STAR.y
  if (sim.grounded || Math.hypot(dx, dy) > NEAR) return (sim.drawn = 0)
  const v = sim.player.linvel(), pull = pullOf(dx, dy)
  sim.drawn += pull.x * DT
  sim.player.setLinvel({ x: v.x + pull.x * DT, y: v.y + pull.y * DT }, true)
}

// From the bank one looks at the machines, in the flight down into the pit; `y` is the height of the hero.
// Whoever comes up again on the other side has the plates back in view.
const DEEP = -1.5
const levelFor = (y, { star }) => -0.07 + 0.95 * (star.state === 'free' ? smooth((y - 1.4) / 0.9) : star.y > DEEP ? 1 : 0)

export const place = {
  camera: {
    // On the bank the sling and the whole circle of the pebble stay in view, on the pole both sides of the pit.
    whole: [
      { x: STAR.x - 2.1, from: STAR.x - 9.5, to: STAR.x - 6.6, fits: 14 },
      { x: STAR.x, from: STAR.x - 4.1, to: STAR.x + 5.2, left: STAR.x - STAR.bank - 0.85, right: STAR.x + STAR.bank + 0.25 },
    ],
    // The title on a phone has two lines, and a flight from high up rises far over the poles.
    lift: ({ star }, small) => (small ? (star.state === 'flight' && star.y < DEEP ? 0.1 : 0.75) : 0) + (star.state === 'flight' ? Math.max(0, star.y - (small ? 3 : 3.6)) : 0),
    far: [-Infinity, AT.couple + 1.4], level: [-Infinity, AT.couple + 1.4, levelFor], across: [15.6, 0.5, 0.82],
  },
  // `drawn` is the speed that the pull of the star has given to a hero in the air.
  create: ({ tasks }) => ({ star: createStar(tasks.star), pebble: createPebble(tasks.star), drawn: 0 }),
  handles({ star, pebble, tasks }, reaches, x) {
    const dx = x - STAR.x
    if (star.state !== 'free') return null
    if (reaches(STAR.x + STAR.beads) && isIdle(pebble)) return 'shoot'
    if (poleAt(dx) && (dx < 0 || tasks.star.state === 'won')) return 'pole'
    return reaches(STAR.x + STAR.crank) && tasks.star.state === 'set' ? 'seat' : null
  },
  work: {
    shoot: ({ pebble }) => { shoot(pebble) },
    seat: (sim) => takeHold(sim, 'star'),
    pole(sim) {
      const { x, y } = sim.player.translation()
      reach(sim, { x: x - STAR.x, y: y - STAR.y })
    },
  },
  // The step is folded once in a night. When it has led to the other pole, it does so again and again, in both directions.
  letGo(sim) {
    const { star, tasks: { star: { state } } } = sim
    if (star.state !== 'hold') return false
    if (!sits(star) || !(state === 'won' || (state === 'set' && star.side < 0))) return true
    drawCord(star)
    if (state === 'set') pullCord(sim, 'star')
    return true
  },
  steer(sim, input) {
    drift(sim)
    return input
  },
  bottom: (x) => (Math.abs(x - STAR.x) < STAR.wall + 0.5 ? STAR.y - STAR.deep : undefined),
  // Whoever falls into the pit without a pull has the same night again, and what has been measured stays measured.
  keep(sim, { pebble, tasks }) {
    if (pebble.known && sameNight(tasks.star, sim.tasks.star)) Object.assign(sim.pebble, { state: 'round', round: 0, known: true })
  },
  run,
}
