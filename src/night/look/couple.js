import { COUPLE, SIDING, riseAt } from '../couple.js'
import { ownSeat, otherSeat } from '../places/couple.js'
import { brakeHandle, drawBrake } from './couplebrake.js'
import { drawBridge, drawStop, drawWaySign } from './couplebridge.js'
import { drawSiding, leverLean, sidingGrip } from './couplesiding.js'
import { drawCoupleTrack } from './coupletrack.js'
import { drawEmptyWagon, drawOwnWagon } from './couplewagons.js'
import { clamp, near } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { wind } from './parts.js'
import { ring } from './shapes.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'

const { x: X, y: Y, half: HALF, cord: CORD, plank: PLANK } = COUPLE
// The gallows on the hill carries the cord. Its cord draws the wedge away from under the front wheel.
const GALLOWS = { x: -17.62, y: 2.16, long: 0.42 }, TETHER = { x: PLANK + 0.36, y: 0.42, r: 0.13 }
const FRAME = piece(join(
  timber([GALLOWS.x, -1.2], [GALLOWS.x, GALLOWS.y + 0.1], 0.09, { seed: 651, wear: 0.06, end: 0.075, count: 2, knots: 3 }), timber([GALLOWS.x - 0.1, GALLOWS.y], [CORD + 0.14, GALLOWS.y], 0.065, { seed: 652, wear: 0.05 }),
  timber([GALLOWS.x + 0.02, GALLOWS.y - 0.4], [GALLOWS.x + 0.36, GALLOWS.y - 0.03], 0.045, { seed: 653, count: 1 }), strap(GALLOWS.x - 0.05, GALLOWS.y - 0.045, GALLOWS.x + 0.05, GALLOWS.y + 0.045, [[GALLOWS.x, GALLOWS.y]]),
))
const TRESTLE = piece(join(
  timber([TETHER.x - 0.14, -0.05], [TETHER.x, TETHER.y + 0.05], 0.055, { seed: 661, count: 1 }), timber([TETHER.x + 0.14, -0.05], [TETHER.x, TETHER.y + 0.05], 0.055, { seed: 662, count: 1 }),
))
const WEDGE = piece({ solids: [[[0, 0], [0.17, 0], [0.17, 0.12], [0.13, 0.12]], ring(0.15, 0.13, 0.026)] })

// What the moving parts remember between two pictures.
const records = new WeakMap()
function recall(sim, time) {
  const { couple, tasks } = sim, { state, clock, plan, q, latched, side } = couple, running = state === 'runs'
  const goals = {
    cord: tasks.couple.state === 'set' ? 0 : 1, wedge: state === 'ready' ? 0 : 1, set: tasks.couple.set, linked: clock === null ? 0 : 1, lean: leverLean(side),
    grips: running && plan.held && couple.time > plan.grip && couple.time < plan.loose ? 1 : 0, settled: latched ? 1 : 0,
    flap: latched || (clock !== null && couple.buffer < 0.5 && clock < q.T) ? 0 : 1,
  }
  if (!records.has(sim)) records.set(sim, { ...goals, time })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  for (const [name, rate] of Object.entries({ cord: 14, wedge: 12, set: 16, linked: 24, lean: 14, grips: 22, settled: 3, flap: 18 })) m[name] = near(m[name], goals[name], rate, dt)
  return Object.assign(m, { time })
}
// The tether is wound on a small barrel. For the real ride it has been cast off.
function drawTether(pen, { state, c, q }) {
  const high = riseAt(q, PLANK), tied = state !== 'runs' && state !== 'stopped', far = c - HALF - TETHER.x
  pen.frame(0, high, 0, () => {
    drawPiece(pen, TRESTLE)
    pen.wheel(TETHER.x, TETHER.y, TETHER.r, tied ? -c / TETHER.r : 0, { spokes: 4, rim: 0.26, hub: 0.26 })
  })
  const from = [TETHER.x + TETHER.r - 0.02, high + TETHER.y]
  if (!tied) return pen.rope([from, [from[0] + 0.02, high + 0.14], [from[0] + 0.12, high + 0.07]], 0.018)
  const points = []
  for (let i = 0; i <= 14; i++) {
    const k = i / 14, x = from[0] + (c - HALF + 0.03 - from[0]) * k, line = from[1] + (riseAt(q, c - HALF) + 0.4 - from[1]) * k - (state === 'home' ? 0.02 : 0.07) * Math.min(1, far / 3) * 4 * k * (1 - k)
    points.push([x, Math.max(line, riseAt(q, x) + 0.15)])
  }
  pen.rope(points, 0.018, -c)
}
export function drawCouple(pen, { sim, poses, time }) {
  const { couple, tasks } = sim, { q, state, plan } = couple, m = recall(sim, time)
  if (!pen.sees(SIDING.x - 1.5, X + 18)) return
  drawSiding(pen, couple, m.lean)
  const own = poses.get(sim.coupleOwn) ?? ownSeat(couple), other = poses.get(sim.coupleOther) ?? otherSeat(couple)
  const foot = ({ x, y, angle = 0 }) => ({ x: x - X + Math.sin(angle) * (COUPLE.top - COUPLE.h / 2), y: y - Y - Math.cos(angle) * (COUPLE.top - COUPLE.h / 2), angle })
  const worked = plan && state === 'runs' ? clamp(couple.time - plan.grip, 0, plan.held) : plan?.held ?? 0
  pen.frame(X, Y, 0, () => {
    const high = riseAt(q, GALLOWS.x)
    pen.frame(0, high, 0, () => drawPiece(pen, FRAME))
    if (pen.sees(X + q.d - 1, X + q.d + COUPLE.bridge + 1)) drawBridge(pen, couple, m.settled)
    drawCoupleTrack(pen, couple)
    drawWaySign(pen, couple)
    if (pen.sees(X + COUPLE.grip - 1, X)) drawBrake(pen, couple, tasks.couple.set, m.set, worked, m.grips)
    drawStop(pen, couple, m.flap)
    drawTether(pen, { ...couple, c: own.x - X })
    drawEmptyWagon(pen, foot(other), other.x - X, q.m2)
    drawOwnWagon(pen, foot(own), own.x - X, q.m1, m.linked)
    const wedge = -16.7 + COUPLE.axle + 0.1
    pen.frame(wedge + 0.02 + m.wedge * 0.1, riseAt(q, wedge) + COUPLE.rail - m.wedge * 0.22, -0.05, () => drawPiece(pen, WEDGE))
    pen.frame(0, high, 0, () => drawTassel(pen, CORD, GALLOWS.y - 0.03, GALLOWS.long, TUG * m.cord, wind(time, own.x) * 0.02))
  })
}
export const coupleGrips = {
  shunts: sidingGrip,
  brake: ({ tasks }) => { const { x, y } = brakeHandle(tasks.couple.set); return { x: X + x, y: Y + y } },
  sends: ({ couple }) => { const { x, y } = ownSeat(couple); return { x: x - HALF + 0.17, y: y + 0.5 } },
  pulled: (sim) => ({ x: X + CORD, y: Y + riseAt(sim.couple.q, GALLOWS.x) + tasselGrip(GALLOWS.y - 0.03, GALLOWS.long, TUG * (records.get(sim)?.cord ?? 0)) }),
}
