import RAPIER from '@dimforge/rapier2d-compat'
import { judge, pullCord, sameNight } from '../attempt.js'
import { FEET, letDown, rides } from '../carry.js'
import { COUPLE, SIDING, createCouple, pullCouple, riseAt, stand, stepCouple, tryCouple, trySiding } from '../couple.js'
import { takeHold } from '../dial.js'
import { DT } from '../units.js'
import { AT } from '../way.js'

const { x: X, y: Y, half: HALF, top: HIGH, h: THICK, bridge: BRIDGE, ravine: [NEAR, FAR] } = COUPLE
// The far rails lie lower than the near ones, and a wagon goes down there over the bridge.
const sunkAt = ({ q: { d }, latched }, x) => (latched ? -COUPLE.dip * Math.max(0, Math.min(1, (x - d) / BRIDGE)) : 0)
// Where the floors of both wagons are: the middle of the board and how it leans.
export function ownSeat(couple) {
  const { y, angle } = stand(couple.q, couple.c), low = Y + y + sunkAt(couple, couple.c) + HIGH
  return { x: X + couple.c + Math.sin(angle) * (THICK / 2), y: low - Math.cos(angle) * (THICK / 2), angle }
}
export const otherSeat = (couple) => {
  const c = couple.f - HALF
  return { x: X + c, y: Y + sunkAt(couple, c) + HIGH - THICK / 2, angle: 0 }
}
const lead = (body, { x, y, angle }) => {
  body.setNextKinematicTranslation({ x, y })
  body.setNextKinematicRotation(angle)
}
// The hill is a trestle with planks: every piece reaches down to the ground.
function buildHill(world, fixed, q) {
  const { plank, slope } = COUPLE, edge = -18, foot = edge + 3.2 + slope, steps = 14
  const places = [plank, ...Array.from({ length: steps + 1 }, (_, i) => edge + ((foot - edge) * i) / steps)]
  places.slice(1).forEach((x1, i) => {
    const x0 = places[i], corners = [[x0, -0.5], [x1, -0.5], [x1, riseAt(q, x1)], [x0, riseAt(q, x0)]].flatMap(([x, y]) => [X + x, Y + y])
    world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(corners)).setFriction(1), fixed)
  })
}
const rideSeat = (couple, rider) => {
  const { x, y, angle } = ownSeat(couple), up = THICK / 2 + FEET
  return { x: x + Math.cos(angle) * rider, y: y + Math.sin(angle) * rider + up }
}

export const ridesOwn = (sim) => rides(sim, sim.coupleOwn)
function run(sim) {
  const { couple, coupleOwn, coupleOther, player } = sim, events = stepCouple(couple, DT), own = ownSeat(couple)
  lead(coupleOwn, own)
  lead(coupleOther, otherSeat(couple))
  sim.coupleBridge.setEnabled(couple.latched)
  // The wagon of the test ride goes past whoever stands in its way, and gets solid again only when there is room.
  const parked = couple.state !== 'trial' && couple.state !== 'home', board = coupleOwn.collider(0), p = player.translation()
  if (board.isEnabled() !== parked && (!parked || Math.abs(p.x - own.x) > HALF + 0.3 || p.y > own.y + FEET)) board.setEnabled(parked)
  if (sim.coupled !== null) {
    const p = rideSeat(couple, sim.coupled), next = sim.carried?.p ?? p
    sim.carried = { p, v: { x: (p.x - next.x) / DT, y: (p.y - next.y) / DT }, frame: null }
  }
  sim.events.push(...events)
  if (events.includes('level') || events.includes('stands')) judge(sim, 'couple')
  // Whoever has missed holds on until it is dark.
  if (events.includes('halts')) {
    sim.coupled = null
    letDown(sim)
  }
}

export const place = {
  bodies: ['coupleOwn', 'coupleOther'],
  camera: {
    // From the empty wagon to the far bank. A view that is too narrow for that goes along with the hero.
    whole: [{ x: X - 22, from: X - 26, to: X - 23, fits: 18 }, { x: X + 5.4, from: X - 4.5, to: X + 14, fits: 18 }],
    far: [AT.couple - 1, X + 19.5], level: [AT.couple - 1, X + 18.5, () => Y + 1], across: [20.5, 0.5, 0.72],
  },
  create({ world, fixed, slab, moving, tasks }) {
    const couple = createCouple(tasks.couple), { q } = couple, own = ownSeat(couple), other = otherSeat(couple)
    buildHill(world, fixed, q)
    const deck = (x0, x1) => slab(X + (x0 + x1) / 2, Y - 5, x1 - x0, 10)
    deck(NEAR, q.d)
    deck(q.d + BRIDGE, FAR)
    const coupleBridge = deck(q.d - 0.02, q.d + BRIDGE + 0.02), coupleOwn = moving(own.x, own.y, HALF * 2, THICK)
    coupleBridge.setEnabled(couple.latched)
    coupleOwn.setRotation(own.angle, true)
    // `coupled` is how far from the middle of the wagon the hero holds on in it.
    return { couple, coupleOwn, coupleOther: moving(other.x, other.y, HALF * 2, THICK), coupleBridge, coupled: null }
  },
  // The cord and what it depends on are locked once it has been pulled.
  handles(sim, reaches, x) {
    const { couple, tasks } = sim, ready = couple.state === 'ready', open = tasks.couple.state === 'set'
    if (ridesOwn(sim)) return ready && open && reaches(X + COUPLE.cord) ? 'cord' : null
    if (couple.side.state === 'ready' && reaches(SIDING.x + SIDING.post)) return 'shunts'
    if (open && reaches(X + COUPLE.grip)) return 'brake'
    return ready && Math.abs(x - X - couple.c) < HALF + 0.65 ? 'sends' : null
  },
  work: {
    shunts: ({ couple }) => { trySiding(couple.side) },
    sends: ({ couple }) => { tryCouple(couple) },
    brake: (sim) => takeHold(sim, 'couple'),
    cord(sim) {
      const { x } = sim.player.translation(), seat = ownSeat(sim.couple)
      sim.coupled = (x - seat.x) / Math.cos(seat.angle)
      pullCouple(sim.couple, sim.tasks.couple.set)
      pullCord(sim, 'couple')
    },
  },
  // Whoever falls off the rails without a pull has the same night again, and the mark of the test ride is still there.
  keep(sim, { couple, tasks }) {
    if (couple.known && sameNight(tasks.couple, sim.tasks.couple)) Object.assign(sim.couple, { known: true, marked: 1 })
  },
  run,
}
