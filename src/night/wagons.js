// Two wagons on one track. The hero stands on `own` and pushes `other` away: the force on both is the same.
// Distances `s` are measured in metres from the place where the wagons stand together.
export const WAGONS = {
  otherX: 48.1, ownX: 50, half: 0.9, h: 0.3, top: 1.9, mass: { own: 35, other: 40 },
  force: 300, arms: 0.5, toBell: 5, toGate: 10, bounce: 0.8, open: 1.3, wait: 1.5, back: 2.5, haul: 1.5, clamp: 3,
  // Where the rails are joined: the wheels knock there.
  joints: [44.15, 47.15, 50.15, 53.15, 56.15, 59.15],
}
export const createWagons = () => ({
  state: 'ready', own: { s: 0, v: 0, mass: 0 }, other: { s: 0, v: 0, mass: 0 },
  idle: 0, timer: 0, rung: false, met: false, docked: false, time: 0, pushTime: 0, marks: [], pushed: null, rope: { s: 0, v: 0 },
  // The own wagon with its boxes but without the hero: what they push back when they walk on it.
  empty: WAGONS.mass.own,
})
export const wagonSeats = ({ own, other }) => ({
  own: { x: WAGONS.ownX + own.s, y: WAGONS.top - WAGONS.h / 2 },
  other: { x: WAGONS.otherX - other.s, y: WAGONS.top - WAGONS.h / 2 },
})

export function pushOff(wagons) {
  if (wagons.state !== 'ready') return false
  Object.assign(wagons, {
    state: 'push', idle: 0, time: 0, rung: false, met: false, docked: false, marks: [[0, 0]],
    pushed: { own: wagons.own.mass, other: wagons.other.mass },
  })
  return true
}

function roll(wagons, dt) {
  const { own, other } = wagons, events = []
  if (wagons.docked) own.v = 0
  own.s = Math.max(0, own.s + own.v * dt)
  if (own.s === 0) own.v = Math.max(0, own.v)
  other.s += other.v * dt
  if (own.s >= WAGONS.toGate && !wagons.docked) {
    own.s = WAGONS.toGate
    // The shut gate has a spring in front of it, the open one lets the wagon dock and holds it.
    wagons.docked = wagons.timer > 0
    own.v = wagons.docked ? 0 : -Math.abs(own.v) * WAGONS.bounce
    if (!wagons.met) events.push('stop')
    wagons.met = true
  }
  if (other.s >= WAGONS.toBell && !wagons.rung) {
    Object.assign(other, { s: WAGONS.toBell, v: 0 })
    Object.assign(wagons, { rung: true, timer: WAGONS.open })
    events.push('bell')
  }
  wagons.time += dt
  if (!wagons.met && !wagons.rung && wagons.time >= wagons.marks.length - 1e-6) wagons.marks.push([own.s, other.s])
  return events
}

// `mass.own` includes the hero while they stand on the wagon. Returns the events of the step.
export function stepWagons(wagons, mass, dt) {
  const { own, other } = wagons
  own.mass = mass.own
  other.mass = mass.other
  wagons.timer = Math.max(0, wagons.timer - dt)
  if (wagons.state === 'push') {
    own.v += (WAGONS.force / own.mass) * dt
    other.v += (WAGONS.force / other.mass) * dt
    const events = roll(wagons, dt)
    if (own.s + other.s >= WAGONS.arms) Object.assign(wagons, { state: 'run', pushTime: wagons.time })
    return events
  }
  if (wagons.state === 'run') {
    const events = roll(wagons, dt)
    // A wagon that lost its speed on the way never meets the gate.
    const still = Math.abs(own.v) < 0.05
    if (wagons.rung && (wagons.met || still) && !wagons.timer) wagons.idle += dt
    if (wagons.idle > WAGONS.wait) wagons.state = 'back'
    return events
  }
  if (wagons.state === 'back') {
    // An endless rope takes both wagons home. Their clamps let it slip through when they are nearly there.
    const { rope } = wagons
    rope.v = Math.min(WAGONS.back, rope.v + WAGONS.haul * dt)
    rope.s += rope.v * dt
    for (const w of [own, other]) {
      w.v = w.s > 0 ? -Math.min(Math.max(rope.v, -w.v), 0.15 + Math.sqrt(2 * WAGONS.clamp * w.s)) : 0
      w.s = Math.max(0, w.s + w.v * dt)
    }
    if (!own.s && !other.s) {
      own.v = other.v = rope.v = 0
      wagons.state = 'ready'
    }
  }
  return []
}
