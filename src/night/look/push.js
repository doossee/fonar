import { IRONS } from '../tasks/irons.js'
import { EMPTY } from '../tasks/push.js'
import { ironAt } from '../irons.js'
import { SPRING } from '../spring.js'
import { WAGONS, otherX, ownX } from '../wagons.js'
import { UPPER } from '../way.js'
import { clamp, near } from './ease.js'
import { drawOnlyIrons, drawRack } from './irons.js'
import { wind } from './parts.js'
import { drawPushPost, pushCord } from './pushpost.js'
import { drawBell, drawBumper, drawTrack, drawWire } from './pushtrack.js'
import { drawOther, drawOwn, ironSlot } from './pushwagons.js'
import { drawSpringBench, springGrip as latchAt } from './spring.js'

// The place where the hero pushes one wagon off another. What the moving parts remember between two pictures.
const records = new WeakMap()
function recall(sim, time) {
  const { wagons, spring, tasks } = sim, pulled = tasks.push.state === 'set' ? 0 : 1, goals = { cord: pulled, away: pulled, gate: +wagons.hooks.gate, bell: +wagons.hooks.bell, latch: spring.state === 'rolls' || spring.state === 'rests' ? 1 : 0 }
  if (!records.has(sim)) records.set(sim, { ...goals, time })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  // A hook leaps up and falls back a little slower.
  for (const name of ['cord', 'gate', 'bell', 'latch']) m[name] = near(m[name], goals[name], goals[name] ? 40 : 9, dt)
  return Object.assign(m, { time, away: near(m.away, goals.away, 4, dt) })
}
const POST = 2 * WAGONS.half + WAGONS.gap / 2
const postX = ({ q }) => WAGONS.x + q.bell + POST

export function drawPush(pen, { sim, poses, time }) {
  const { wagons, spring, irons } = sim, m = recall(sim, time), { q, moments } = wagons
  if (pen.sees(SPRING.x - 3.2, SPRING.x + 3.2)) pen.frame(SPRING.x, UPPER, 0, () => drawSpringBench(pen, spring, m.latch))
  if (!pen.sees(WAGONS.x - 1.2, WAGONS.x + WAGONS.gate + 1)) return
  const own = poses.get(sim.ownBody).x, other = poses.get(sim.otherBody).x
  const since = moments && wagons.time >= 0 ? wagons.time - moments.bell : moments ? -1 : wagons.state === 'open' ? 99 : -1
  pen.frame(postX(wagons), UPPER, 0, () => drawPushPost(pen, q, m.cord, wind(time, own) * 0.02))
  const chosen = sim.beside === 'push' ? IRONS.reduce((best, _, i) => (Math.abs(ironAt(irons, i) - sim.player.translation().x) < Math.abs(ironAt(irons, best) - sim.player.translation().x) ? i : best), 0) : -1
  pen.frame(WAGONS.x, UPPER, 0, () => {
    drawWire(pen, since)
    drawTrack(pen)
    drawBell(pen, since, Math.max(0, WAGONS.x + WAGONS.half - other))
    drawBumper(pen, Math.max(0, own + WAGONS.half - WAGONS.x - WAGONS.end), [m.gate, m.bell])
  })
  const start = { own: ownX({ q, own: { s: 0 } }), other: otherX({ q, other: { s: 0 } }) }
  // From the cord on the second wagon rolls past the rack.
  drawRack(pen, irons, m.away)
  drawOther(pen, other, UPPER, other - start.other, EMPTY)
  drawOnlyIrons(pen, irons, ironSlot(other, UPPER), { chosen, faint: m.away, swing: clamp(-wagons.other.v * 0.02, -0.05, 0.05) })
  drawOwn(pen, own, UPPER, own - start.own, q.own)
}
const recordOf = (sim) => records.get(sim) ?? { cord: 0, latch: 0 }
export const springGrip = (sim) => latchAt(recordOf(sim).latch)
export function cordGrip(sim) {
  const { x, y } = pushCord(recordOf(sim).cord)
  return { x: postX(sim.wagons) + x, y: UPPER + y }
}
export const ironGrip = ({ irons }) => ({ x: ironAt(irons, irons.last ?? 0), y: UPPER + 1.05 })
