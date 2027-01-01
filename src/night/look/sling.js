import { SLING, drawnBack, isInWood } from '../sling.js'
import { clamp, near } from './ease.js'
import { drawBoards, drawGutterBack, drawGutterCord, drawGutterCrank, drawTrough, gutterCordGrip, gutterCrankGrip } from './slinggutter.js'
import { CATCH, drawFootbridge } from './slingbridge.js'
import { drawBundle, drawLevelCord, drawNetBack, drawNetFront, drawNetWire } from './slingnet.js'
import { drawPair } from './slingpair.js'

// The place where a spring throws a bundle over a gap into a net.
// What the moving parts remember between two pictures: the cord, the crank and the pusher of the spring.
const records = new WeakMap()
function recall(sim, time) {
  const { tasks: { sling: { set, state: task } }, slinger: { state } } = sim, pulled = task === 'set' ? 0 : 1, shot = state === 'ready' ? 0 : 1
  if (!records.has(sim)) records.set(sim, { time, cord: pulled, shot, crank: set })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  return Object.assign(m, { time, cord: near(m.cord, pulled, 14, dt), shot: near(m.shot, shot, 40, dt), crank: near(m.crank, set, 16, dt) })
}
export const cordGrip = (sim) => gutterCordGrip(records.get(sim)?.cord ?? 0)
export const crankGrip = (sim) => gutterCrankGrip(records.get(sim)?.crank ?? sim.tasks.sling.set)

// The net gives under the bundle and swings itself still.
const sunkOf = ({ caught: t }) => SLING.sinks * (1 - Math.exp(-5 * t) * (Math.cos(11 * t) + 0.45 * Math.sin(11 * t)))
// Whether the bundle is behind everything: it has flown past the net, or lies in the wood.
const isBehind = (slinger) => slinger.state === 'astray' && slinger.bundle.x > slinger.q.R + SLING.half

export function drawSling(pen, { sim, time }) {
  if (!pen.sees(SLING.x + SLING.rope - 1, SLING.x + SLING.hinge + SLING.long + 1)) return
  const { slinger } = sim, m = recall(sim, time), sunk = sunkOf(slinger), full = clamp(slinger.caught * 4), { bundle, state } = slinger
  const inNet = slinger.caught > 0, behind = isBehind(slinger)
  pen.frame(SLING.x, SLING.top, 0, () => {
    const one = () => drawBundle(pen, inNet ? { ...bundle, y: bundle.y - sunk } : bundle)
    if (behind) one()
    drawPair(pen, slinger)
    drawLevelCord(pen, slinger)
    drawNetBack(pen, slinger, sunk, full)
    drawNetWire(pen, slinger, CATCH)
    drawGutterBack(pen, slinger)
    if (!behind && !(state === 'gone' && isInWood(slinger))) one()
    drawNetFront(pen, slinger, sunk, full)
    drawTrough(pen, slinger, state === 'ready' ? drawnBack(m.crank) : drawnBack(slinger.set), m.shot)
    drawBoards(pen, slinger)
    drawFootbridge(pen, slinger.bridge, clamp(sunk / SLING.sinks))
    drawGutterCrank(pen, slinger, m.crank, sim.tasks.sling.set)
    drawGutterCord(pen, slinger, m.cord, time)
  })
}
