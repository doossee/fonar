import { HALF, THROW } from '../throw.js'
import { clamp, near } from './ease.js'
import { drawParcel } from './things.js'
import { drawBolt, drawThrowBelt, drawThrowCord, drawThrowCrank, throwCordGrip, throwCrankGrip } from './throwbelt.js'
import { PIN, drawRollBridge, pinTop } from './throwbridge.js'
import { drawBucket, drawGantry, drawTrolley, drawWay, drawWire } from './throwbucket.js'
import { drawTossPost } from './throwpost.js'

// The place where a belt throws a box into a bucket over the pit.
// What the moving parts remember between two pictures: the cord, the bolt, the strap of the drive, the crank, and the strap of the box.
const records = new WeakMap()
function recall(sim, time) {
  const { tasks: { throw: { set, state: task } }, thrower: { state } } = sim, pulled = task === 'set' ? 0 : 1, grip = state === 'runs' ? 1 : 0
  if (!records.has(sim)) records.set(sim, { time, cord: pulled, bolt: pulled, grip, crank: set, parcel: {} })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  return Object.assign(m, { time, cord: near(m.cord, pulled, 14, dt), bolt: near(m.bolt, pulled, 30, dt), grip: near(m.grip, grip, 22, dt), crank: near(m.crank, set, 16, dt) })
}
export const cordGrip = (sim) => throwCordGrip(records.get(sim)?.cord ?? 0)
export const crankGrip = (sim) => throwCrankGrip(records.get(sim)?.crank ?? sim.tasks.throw.set)

// The bucket goes down under the box and swings itself still.
const dipOf = ({ caught: t }) => THROW.dip * (1 - Math.exp(-7 * t) * (Math.cos(16 * t) + 0.4 * Math.sin(16 * t)))
const inFrame = (pen, draw) => pen.frame(THROW.edge, THROW.top, 0, draw)

export function drawThrow(pen, { sim, time }) {
  if (!pen.sees(THROW.edge + THROW.tries - 2, THROW.edge + THROW.bank + 3)) return
  const { thrower } = sim, m = recall(sim, time), dip = dipOf(thrower), { box } = thrower, pinned = 1 - clamp(dip / THROW.dip)
  inFrame(pen, () => {
    drawTossPost(pen, thrower)
    drawGantry(pen)
    drawWay(pen, thrower.q.x)
    drawTrolley(pen, thrower, dip)
    drawWire(pen, thrower, dip, pinTop(pinned), PIN)
    drawThrowBelt(pen, thrower, m.grip)
  })
  if (thrower.state !== 'gone') drawParcel(pen, { x: THROW.edge + box.x, y: THROW.top + box.y + HALF - (thrower.caught ? dip : 0), angle: box.angle, size: THROW.size }, m.parcel, time)
  inFrame(pen, () => {
    drawBucket(pen, thrower, dip)
    drawBolt(pen, m.bolt)
    drawRollBridge(pen, thrower.bridge, pinned)
    drawThrowCrank(pen, m.crank, sim.tasks.throw.set)
    drawThrowCord(pen, m.cord, m.bolt, time)
  })
}
