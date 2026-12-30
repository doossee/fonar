import { CART, cartSeat } from './cart.js'
import { GATE, GATE0, GATE1, GATE2 } from './world.js'
import { DRUM } from './drum.js'
import { SLOPE } from './slope.js'
import { STAR, pullOf } from './star.js'
import { THROW } from './throw.js'
import { WAGONS, wagonSeats } from './wagons.js'
import { WHEEL } from './wheel.js'

// How the machines sound where the hero stands. The endless sounds are played faster when the machine moves faster,
// and a wheel knocks at every joint of the rails, so the ear can compare speeds as well.
const HEARD = 9
const LINK = 0.35
const TRAVEL = 2.8
const LINE = { joints: CART.joints.map((m) => CART.x + m), axle: 0.45 }
const TRACK = { joints: WAGONS.joints, axle: 0.55 }
const GATES = [['gate0', GATE0], ['gate', GATE], ['gate1', GATE1], ['gate2', GATE2]]

const closeness = (x, from, to = from) => Math.max(0, 1 - Math.max(from - x, x - to, 0) / HEARD) ** 2
const loudest = (sounds) => sounds.reduce((a, b) => (b.level > a.level ? b : a), { level: 0, speed: 0 })
const shareOf = (speed, most) => Math.min(1, speed / most)

const vehicles = ({ cart, wagons, lift, wheel, drum }) => {
  const { own, other } = wagonSeats(wagons)
  return [
    { x: cartSeat(cart).x, v: cart.v, way: LINE },
    { x: own.x, v: wagons.own.v, way: TRACK },
    { x: other.x, v: wagons.other.v, way: TRACK },
    { x: SLOPE.topX - 1, v: lift.state === 'back' ? SLOPE.back : lift.v },
    { x: WHEEL.x, v: wheel.speed * 1.4 },
    { x: DRUM.x, v: (drum.state === 'down' && drum.y < DRUM.drop) || drum.state === 'up' ? 1.8 : 0 },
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
  const look = (sim) => ({ rolling: vehicles(sim), gates: GATES.map(([key]) => sim[key]), bridge: sim.thrower.bridge })
  return {
    begin() { past = null },
    // `x` is where the hero stands. Call it once per step of the physics. Returns the places where something heavy has just come down.
    step(sim, x) {
      const now = look(sim), slams = []
      const belt = loudest(sim.belts.map((b) => ({ speed: Math.abs(b.speed), level: closeness(x, b.x0, b.x1) * shareOf(Math.abs(b.speed), 3) })))
      const wheels = loudest(now.rolling.map((r) => ({ speed: Math.abs(r.v), level: closeness(x, r.x) * shareOf(Math.abs(r.v), 4) })))
      setLoop('belt', belt.level, belt.speed)
      setLoop('wheels', wheels.level, 0.5 + wheels.speed / 3)
      const { level, rate } = singing(sim)
      setLoop('star', level, rate)
      if (past) {
        now.rolling.forEach((r, i) => { if (knocks(r, past.rolling[i].x, r.x)) knock('joint', closeness(x, r.x) * shareOf(Math.abs(r.v), 4)) })
        now.gates.forEach((level, i) => {
          const loud = closeness(x, GATES[i][1].x), links = (v) => Math.floor((v * TRAVEL) / LINK)
          if (links(level) !== links(past.gates[i])) knock('link', loud)
          if (level || !past.gates[i]) return
          knock('slam', loud)
          slams.push({ x: GATES[i][1].x, y: GATES[i][1].bottom })
        })
        if (now.bridge === 1 && past.bridge < 1) {
          knock('slam', closeness(x, THROW.edge, THROW.bank))
          slams.push({ x: THROW.edge, y: THROW.top })
        }
      }
      past = now
      return slams
    },
  }
}
