import { UPPER } from '../way.js'
import { SCALES } from '../scales.js'
import { winch as TASK } from '../tasks/winch.js'
import { WINCH } from '../winch.js'
import { crankHandle, drawCrank } from './crank.js'
import { clamp, near } from './ease.js'
import { wind } from './parts.js'
import { drawScales, leverAt } from './scales.js'
import { cordAt, drawCabin } from './winchcabin.js'
import { drawClock } from './winchclock.js'
import { LOCKED, LOW, drawCounter, drawWinch } from './winchdrum.js'
import { drawBarrier, drawCatches, drawHeight, drawSacks, drawShaft } from './winchshaft.js'

// The place where a winch pulls a cabin up a shaft, and the little lift with the scales beside it.
const { from } = TASK.dial, SPAN = TASK.dial.to() - from
const LOADED = ['caught', 'rises', 'open']
// What the moving parts remember between two pictures.
const records = new WeakMap()
function goalsOf({ winch, scales, tasks }) {
  const { state, since } = winch, free = WINCH.bank - winch.s
  return {
    cord: tasks.winch.state === 'set' ? 0 : 1, turn: (tasks.winch.set - from) / SPAN, press: state === 'runs' && !winch.buffered ? 1 : 0,
    out: state === 'caught' || (state === 'missed' && since < WINCH.snap) ? 1 : 0, up: winch.s === WINCH.bank ? 1 : 0,
    counter: LOADED.includes(state) ? LOW + free : LOCKED, give: 0, pointer: scales.reads, lever: scales.state === 'ready' ? 0 : 1,
  }
}
const RATES = { cord: 14, turn: 9, press: 14, out: 60, up: 7, counter: 7, pointer: 26, lever: 12 }
function recall(sim, time) {
  const goals = goalsOf(sim)
  if (!records.has(sim)) records.set(sim, { ...goals, time, driven: 0 })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1), { winch } = sim
  for (const [name, rate] of Object.entries(RATES)) m[name] = near(m[name], goals[name], rate, dt)
  // The sacks come back to their shape slower than the cabin has pressed them.
  const pressed = Math.max(0, winch.s - winch.q.h - 0.8)
  m.give = Math.max(pressed, near(m.give, pressed, 4, dt))
  m.driven += m.press * dt * Math.max(1.2, winch.v)
  return Object.assign(m, { time })
}
const turnOf = (turn) => -turn * 40
// `late` is by how many seconds the picture is behind the world.
export function drawWinchPlace(pen, { sim, poses, time }) {
  if (!pen.sees(SCALES.x - 1.5, WINCH.x + 3)) return
  const { winch, scales, tasks } = sim, m = recall(sim, time), s = poses.get(sim.cabinBody).y + WINCH.h / 2 - UPPER
  // The pits under both floors are dark.
  pen.rect(SCALES.x - SCALES.half - 0.05, UPPER - SCALES.h - 0.03, SCALES.half * 2 + 0.1, SCALES.h + 0.03)
  const strains = winch.state === 'runs' && winch.s < 0.02 && winch.time > 0.15 ? Math.sin(time * 70) * 0.012 : 0
  pen.frame(SCALES.x, UPPER, 0, () => drawScales(pen, { ...scales, s: poses.get(sim.scalesBody).y + SCALES.h / 2 - UPPER }, m.pointer, m.lever))
  pen.frame(WINCH.x, UPPER, 0, () => {
    drawSacks(pen, winch.q.h, m.give)
    drawCounter(pen, m.counter)
    drawWinch(pen, { s, share: m.turn, press: m.press, driven: m.driven, shake: strains })
    drawShaft(pen)
    drawClock(pen, winch.q.T, winch.time, ['waits', 'runs'].includes(winch.state) ? -1 : winch.since || (winch.state === 'open' ? 9 : 0))
    drawHeight(pen, winch.q.h)
    drawCatches(pen, winch.q.h, m.out, winch.state === 'caught' ? winch.held : 0)
    pen.frame(0, s, 0, () => drawCabin(pen, winch.q.cabin, m.cord, wind(time, WINCH.x) * 0.012 - clamp(winch.v * 0.004, -0.02, 0.02)))
    drawBarrier(pen, m.up)
  })
  pen.frame(WINCH.x + WINCH.crank, UPPER, 0, () => drawCrank(pen, 0, 0, turnOf(m.turn), `${tasks.winch.set} Н`, { chain: 1.23 }))
}
const recordOf = (sim) => records.get(sim) ?? { cord: 0, turn: 0, lever: 0 }
export const crankGrip = (sim) => crankHandle(WINCH.x + WINCH.crank, UPPER, turnOf(recordOf(sim).turn))
export function cordGrip(sim) {
  const [x, y] = cordAt(recordOf(sim).cord)
  return { x: WINCH.x + x, y: UPPER + sim.winch.s + y }
}
export function scalesGrip(sim) {
  const [x, y] = leverAt(recordOf(sim).lever)
  return { x: SCALES.x + x, y: UPPER + sim.scales.s + y }
}
