import { CART, cartSeat } from './cart.js'
import { GATES } from './places/index.js'
import { UPPER } from './world.js'
import { ferryX } from './clock.js'
import { DROP } from './drop.js'
import { DRUM } from './drum.js'
import { MEET } from './meet.js'
import { HAUL, seatOf } from './haul.js'
import { COUPLE, SIDING, siblingX } from './couple.js'
import { SLOPE } from './slope.js'
import { STAR, pullOf } from './star.js'
import { THROW } from './throw.js'
import { JOINTS, otherX, ownX } from './wagons.js'
import { SCALES } from './scales.js'
import { SPRING } from './spring.js'
import { WHEEL } from './wheel.js'
import { WINCH } from './winch.js'

// How the machines sound where the hero stands. The endless sounds are played faster when the machine moves faster,
// and a wheel knocks at every joint of the rails, so the ear can compare speeds as well.
const HEARD = 9
const LINK = 0.35
const TRAVEL = 2.8
// The joints of a straight track, over which the wheels knock.
const railsOf = ({ x, joints, axle }) => ({ joints: joints.map((m) => x + m), axle })
const LINE = railsOf({ ...CART, axle: 0.45 }), HAULED = railsOf(HAUL), COUPLED = railsOf(COUPLE)
const TRACK = { joints: JOINTS, axle: 0.55 }

// The light belts of the trestles run more quietly than those in the ground.
const LIGHT = 0.4
const lightBelts = ({ q }) => [[MEET.from, -q.L, q.v], [-q.L, 0, q.u]].map(([x0, x1, speed]) => ({ x0: MEET.x + x0, x1: MEET.x + x1, speed, quiet: LIGHT }))
const closeness = (x, from, to = from) => Math.max(0, 1 - Math.max(from - x, x - to, 0) / HEARD) ** 2
const loudest = (sounds) => sounds.reduce((a, b) => (b.level > a.level ? b : a), { level: 0, speed: 0 })
const shareOf = (speed, most) => Math.min(1, speed / most)

const vehicles = ({ cart, drop, haul, scales, winch, wagons, spring, lift, wheel, drum, clock, couple }) => {
  return [
    { x: cartSeat(cart).x, v: cart.v, way: LINE },
    { x: DROP.x + drop.wagon.x, v: drop.wagon.v },
    { x: seatOf(haul).x, v: haul.v, way: HAULED },
    { x: HAUL.x + HAUL.siding.x + haul.side.s, v: haul.side.v },
    { x: SCALES.x, v: scales.v * 0.7 },
    { x: WINCH.x + WINCH.drum, v: winch.v * 0.7 },
    { x: ownX(wagons), v: wagons.own.v, way: TRACK },
    { x: otherX(wagons), v: wagons.other.v, way: TRACK },
    { x: SPRING.x, v: spring.right.v * 0.6 },
    // So slow a cabin would not be heard at all, but the ear should tell that it moves.
    { x: SLOPE.topX - 1, v: lift.v && lift.v + Math.sign(lift.v) * 0.7 },
    { x: WHEEL.x, v: wheel.speed * 1.4 },
    // The chain of the ferry.
    { x: ferryX(clock), v: clock.v * 0.8 },
    { x: COUPLE.x + couple.c, v: couple.v, way: COUPLED },
    { x: COUPLE.x + couple.f - COUPLE.half, v: couple.clock === null ? 0 : couple.v, way: COUPLED },
    { x: SIDING.x + couple.side.a, v: couple.side.v },
    { x: SIDING.x + siblingX + couple.side.b, v: couple.side.u },
    { x: DRUM.x, v: drum.state === 'up' ? 1.8 : 0 },
  ]
}
function knocks({ way }, before, now) {
  if (!way || before === now) return 0
  return [-way.axle, way.axle].filter((a) => way.joints.some((j) => (before + a - j) * (now + a - j) <= 0 && now + a !== j)).length
}

// The stronger the star pulls the hero, the higher it sings.
function singing(sim) {
  const { x, y } = sim.player.translation(), a = pullOf(x - STAR.x, y - STAR.y)
  return { level: closeness(x, STAR.x) * 0.55, rate: Math.min(1.9, 0.8 + Math.hypot(a.x, a.y) * 0.04) }
}

export function createHum({ play, setLoop }) {
  let past = null
  const knock = (name, strength) => { if (strength > 0.03) play(name, strength) }
  const look = (sim) => ({ rolling: vehicles(sim), gates: GATES.map(({ name }) => sim[name]), bridge: sim.thrower.bridge })
  return {
    begin() { past = null },
    // `x` is where the hero stands. Call it once per step of the physics. Returns the places where something heavy has just come down.
    step(sim, x) {
      const now = look(sim), slams = []
      const raised = { x0: THROW.edge + THROW.tail, x1: THROW.edge, speed: sim.thrower.v }
      const belt = loudest([...sim.belts, ...lightBelts(sim.meet), raised].map((b) => ({ speed: Math.abs(b.speed), level: (b.quiet ?? 1) * closeness(x, b.x0, b.x1) * shareOf(Math.abs(b.speed), 3) })))
      const wheels = loudest(now.rolling.map((r) => ({ speed: Math.abs(r.v), level: closeness(x, r.x) * shareOf(Math.abs(r.v), 4) })))
      setLoop('belt', belt.level, belt.speed)
      setLoop('wheels', wheels.level, 0.5 + wheels.speed / 3)
      const { level, rate } = singing(sim)
      setLoop('star', level, rate)
      if (past) {
        now.rolling.forEach((r, i) => { if (knocks(r, past.rolling[i].x, r.x)) knock('joint', closeness(x, r.x) * shareOf(Math.abs(r.v), 4)) })
        now.gates.forEach((level, i) => {
          const loud = closeness(x, GATES[i].x), links = (v) => Math.floor((v * TRAVEL) / LINK)
          if (links(level) !== links(past.gates[i])) knock('link', loud)
          if (level || !past.gates[i]) return
          knock('slam', loud)
          slams.push({ x: GATES[i].x, y: GATES[i].bottom })
        })
        if (now.bridge === 1 && past.bridge < 1) {
          knock('slam', closeness(x, THROW.edge, THROW.edge + THROW.bank))
          slams.push({ x: THROW.edge, y: UPPER })
        }
      }
      past = now
      return slams
    },
  }
}
