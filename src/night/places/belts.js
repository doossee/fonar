import { moveGate } from '../gates.js'
import { DT } from '../units.js'
import { AT } from '../way.js'
import { BUTTON, GATE0, LOG, OPEN_TIME } from '../world.js'

// The plate goes down under whoever has trodden on it for so many seconds without a break: a hop over it is too short.
const TREAD = 0.2
// The gate needs some time to fall, so it begins so many seconds before the count is over.
const SHUTTING = 0.5
function runButton(sim) {
  const x = sim.player.translation().x, treads = sim.grounded && Math.abs(x - BUTTON.x) < BUTTON.w / 2
  sim.trodden = treads ? sim.trodden + DT : 0
  const onButton = treads && (sim.onButton || sim.trodden >= TREAD)
  if (onButton && !sim.onButton) sim.events.push('plate')
  if (onButton) sim.trail = null
  if (sim.onButton && !onButton && x > BUTTON.x) sim.trail = { time: 0, marks: [x] }
  sim.onButton = onButton
  const before = sim.timer
  sim.timer = onButton ? OPEN_TIME : Math.max(0, sim.timer - DT)
  if (!onButton && Math.ceil(before) > Math.ceil(sim.timer)) sim.events.push('tick')
  moveGate(sim, 'gate0', GATE0, sim.timer > SHUTTING, 2)
}
// The run to the gate leaves a mark behind every second.
function leaveMarks(sim) {
  const { trail } = sim, { x } = sim.player.translation()
  if (!trail || !sim.timer || x >= GATE0.x) return
  trail.time += DT
  if (trail.time >= trail.marks.length - 1e-6) trail.marks.push(x)
}

export const place = {
  gates: { gate0: GATE0 },
  camera: { far: [AT.belts + 20, AT.meet + 2] },
  create({ slab }) {
    slab(LOG.x, LOG.y, LOG.w, LOG.h)
    return { trail: null, timer: 0, trodden: 0 }
  },
  run(sim) {
    runButton(sim)
    leaveMarks(sim)
  },
}
