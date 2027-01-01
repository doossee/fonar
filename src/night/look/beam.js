import { BEAM } from '../beam.js'
import { number } from '../lessons.js'
import { TASKS } from '../tasks/index.js'
import { UPPER } from '../world.js'
import { drawEye, drawIron, ironSize, lowOf, middleOf } from './beamirons.js'
import { clamp, near, smooth } from './ease.js'
import { drawPiece, join, nut, piece, strap, timber } from './joinery.js'
import { wind } from './parts.js'
import { PAINT, drawSign, paintText } from './sign.js'
import { rect, ring } from './shapes.js'
import { stone } from './tackle.js'
import { drawTassel, tasselGrip } from './tassel.js'
import { drawToothRail } from './toothrail.js'

// The great beam. Everything is measured from the foot of its post; what turns with the beam is drawn in the frame of its pin.
const { half: HALF, y: PIN } = BEAM, THICK = 0.17, TOP = THICK / 2
// The tongue points down from the middle between the two posts; the slot under it lies in a block that joins them.
const TONGUE = 0.72, SLOT = PIN - TONGUE - 0.03, DEEP = 0.12, GAP = 0.165
const TIE = (y, h) => ({ solids: [rect(-0.27, y - h / 2, 0.27, y + h / 2)], lines: [[[-0.25, y + h / 2 - 0.012], [0.25, y + h / 2 - 0.012]]], bolts: [[-0.215, y], [0.215, y]] })
const POST = piece(join(
  ...[-1, 1].flatMap((s) => [
    timber([s * 0.98, 0], [s * 0.24, 1.12], 0.085, { seed: 31 + s, wear: 0.05 }),
    timber([s * 0.22, -0.35], [s * 0.215, PIN + 0.34], 0.11, { seed: 34 + s, wear: 0.05, end: 0.095, knots: 5, flat: s }),
    { solids: [stone(s * 1.0, 0.01, 0.24, 0.14, 4 + s), stone(s * 0.38, 0.01, 0.2, 0.13, 7 + s)] }, strap(s * 0.22 - 0.066, 0.05, s * 0.22 + 0.066, 0.18, [[s * 0.22, 0.115]]),
  ]),
  TIE(1.06, 0.12), TIE(0.32, 0.08), TIE(PIN + 0.36, 0.09),
))
const TRUSS = 0.52
const side = (s) => [
  { solids: [rect(Math.min(s * HALF, s * (HALF - 0.13)), -TOP - 0.012, Math.max(s * HALF, s * (HALF - 0.13)), TOP + 0.012)], bolts: [[s * (HALF - 0.035), 0], [s * (HALF - 0.095), 0]] },
  strap(s * 1.05 - 0.03, -TOP - 0.008, s * 1.05 + 0.03, TOP + 0.008, [[s * 1.05, 0]]), strap(s * 2.45 - 0.03, -TOP - 0.008, s * 2.45 + 0.03, TOP + 0.008, [[s * 2.45, 0]]),
  nut(s * 0.2, TOP + 0.02), nut(s * 0.2, -TOP - 0.02, -1),
]
const BODY = piece(join(
  timber([-HALF, 0], [HALF, 0], THICK, { seed: 36, wear: 0.03, flat: 1, knots: 7, count: 3 }), ...side(-1), ...side(1),
  // The iron cheek with the pin, and the short strut that carries the tie rods.
  { solids: [[[-0.045, 0], [0.045, 0], [0.03, TRUSS], [-0.03, TRUSS]]], lines: [[[0, 0.14], [0, TRUSS - 0.05]]] },
  { solids: [[[-0.27, -TOP - 0.02], [0.27, -TOP - 0.02], [0.27, TOP + 0.02], [0.12, TOP + 0.1], [-0.12, TOP + 0.1], [-0.27, TOP + 0.02]]], lines: [ring(0, 0, 0.066, 18)], bolts: [[-0.13, 0.03], [0.13, 0.03], [-0.13, -0.05], [0.13, -0.05]] },
))
const TONGUE_IRON = piece(join(
  { solids: [[[-0.034, 0], [0.034, 0], [0.02, -TONGUE + 0.1], [0.034, -TONGUE + 0.08], [0.018, -TONGUE], [-0.018, -TONGUE], [-0.034, -TONGUE + 0.08], [-0.02, -TONGUE + 0.1]]], lines: [[[0, -0.14], [0, -TONGUE + 0.12]]] },
))
// Half of the block with the slot. Its mouth is a funnel, but only a tongue that points straight down finds it.
const half = (s) => [[s * 0.024, 0], [s * 0.024, -DEEP - 0.01], [0, -DEEP - 0.01], [0, -DEEP - 0.07], [s * 0.28, -DEEP - 0.07], [s * 0.28, 0.03], [s * 0.1, 0.03]]
const FORK = piece({ solids: [half(-1), half(1)], bolts: [-1, 1].flatMap((s) => [[s * 0.215, -0.02], [s * 0.215, -0.14], [s * 0.08, -0.08]]) })
// The wedge fills the gap on both sides of the tongue; its two legs are joined under the block, in front of it.
const leg = (s) => [[s * 0.044, 0.3], [s * (GAP - 0.012), 0.33], [s * (GAP - 0.022), 0.05], [s * 0.115, -0.27], [s * 0.055, -0.27]]
const WEDGE = piece(join({ solids: [leg(-1), leg(1)], lines: [-1, 1].flatMap((s) => [[[s * 0.075, 0.27], [s * 0.08, -0.2]], [[s * 0.12, 0.25], [s * 0.105, -0.1]]]) },
  { solids: [rect(-0.14, -0.31, 0.14, -0.23)], lines: [[[-0.12, -0.27], [0.12, -0.268]]], bolts: [[-0.085, -0.27], [0.085, -0.27]] }))
const CORD = { x: BEAM.cord, y: SLOT - 0.3, long: 0.62 }
// So far the cord and the wedge on it come down.
const DROP = 0.4

// What the moving parts remember between two pictures: how far the wedge is out, and how the loads sway: angle and speed of each.
const records = new WeakMap()
const LOADS = ['m1', 'm2', 'm3'], SWING = 16, FADE = 1.1
function recall(sim, time) {
  const { beam } = sim, out = beam.state === 'wedged' ? 0 : 1
  if (!records.has(sim)) records.set(sim, { time, out, shoe: beam.shoe, tilt: beam.tilt, run: 0, loads: LOADS.map(() => ({ a: 0, v: 0 })) })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.05)
  if (!dt) return Object.assign(m, { time })
  const run = (beam.shoe - m.shoe) / dt, turn = (beam.tilt - m.tilt) / dt
  m.loads.forEach((load, i) => {
    const push = i === 2 ? (run - m.run) * 0.16 : 0
    load.v += -push - (SWING * load.a + 2 * FADE * load.v) * dt + turn * (0.6 + i * 0.25) * dt * 4
    load.a = clamp(load.a + load.v * dt, -0.16, 0.16)
  })
  return Object.assign(m, { time, run, shoe: beam.shoe, tilt: beam.tilt, out: near(m.out, out, 13, dt) })
}
const outOf = (sim) => DROP * (records.get(sim)?.out ?? 0)
export const beamCordGrip = (sim) => ({ x: BEAM.x + CORD.x, y: UPPER + tasselGrip(CORD.y, CORD.long, outOf(sim)) })

// A place of the beam, `m` metres to the right of the pin and `up` over its middle line, from the foot of the post.
export function onBeam({ tilt }, m, up = 0) {
  const c = Math.cos(tilt), s = Math.sin(tilt)
  return { x: m * c + up * s, y: PIN - m * s + up * c }
}
const SLING = 0.13, TAIL = 0.78
// A hand on the rope keeps the load from swinging far.
const swayOf = (sim, { loads }) => loads[2].a * (sim.hold?.id === 'beam' ? 0.4 : 1)
export function leadGrip(sim) {
  const { x, y } = onBeam(sim.beam, sim.beam.shoe, -TOP), sway = records.has(sim) ? swayOf(sim, records.get(sim)) : 0
  return { x: BEAM.x + x + Math.sin(sway) * (y - TAIL - 0.1), y: UPPER + TAIL + 0.1 }
}
// How high over the floor the plates with the arms hang while the beam is level: the near one over the far one.
export const PLATES = [2.02, 1.68]
function drawLoad(pen, beam, m, kg, seed, sway, below) {
  const { x, y } = onBeam(beam, m, -TOP), { w, h } = ironSize(kg)
  pen.frame(x, y, sway, () => {
    pen.rope([[0, 0], [0, -SLING - 0.01]], 0.026)
    pen.frame(0, -SLING, 0, () => {
      drawIron(pen, w, h, seed)
      paintText(pen, `${number(kg)} кг`, 0, middleOf(h), Math.max(0.175, 12 / pen.scale()))
      drawEye(pen, 0, lowOf(h))
      below(PIN - TOP - SLING, lowOf(h) - 0.04)
    })
  })
}
// A band of iron round the beam with the ring for a rope, where a load hangs.
const BAND = piece(join(strap(-0.032, -TOP - 0.014, 0.032, TOP + 0.014, [[0, TOP - 0.03], [0, -TOP + 0.03]])))
function drawArm(pen, m, plate, seed) {
  return (level, low) => {
    pen.chain([[0, low + 0.02], [0, plate - level + 0.13]], 0, 0.045)
    drawSign(pen, 0, 0, [`${number(m)} м`], { seed, size: 0.21, middle: plate - level })
  }
}
// The runner: two wheels on the toothed rail, two cheeks over the beam, and a pawl that points at the tooth on which it stands.
const RUNNER = piece(join(
  { solids: [[[-0.15, 0.11], [0.15, 0.11], [0.15, 0.17], [0.05, 0.2], [-0.05, 0.2], [-0.15, 0.17]], rect(-0.036, -TOP - 0.05, 0.036, 0.17), rect(-0.06, -TOP - 0.05, 0.06, -TOP - 0.015)], bolts: [[0, 0.15], [0, -TOP - 0.032], [0, 0.0], [-0.05, 0.145], [0.05, 0.145]] },
))
function drawRunner(pen, shoe) {
  pen.frame(shoe, 0, 0, () => {
    for (const x of [-0.105, 0.105]) pen.wheel(x, TOP + 0.145, 0.055, -shoe / 0.055, { spokes: 4, rim: 0.3, hub: 0.36 })
    drawPiece(pen, RUNNER)
  })
}
function drawTail(pen, sway) {
  return (level, low) => {
    const end = TAIL - level
    pen.rope([[0, low + 0.02], [Math.sin(sway) * 0.1, (low + end) / 2], [0, end + 0.16]], 0.024)
    pen.shape([[-0.02, end], [0.02, end], [0.027, end + 0.09], [0.015, end + 0.2], [-0.015, end + 0.2], [-0.027, end + 0.09]])
    pen.trace([[[-0.014, end + 0.05], [0.015, end + 0.054]], [[-0.014, end + 0.13], [0.014, end + 0.134]]], 0.008)
  }
}
const DIAL = TASKS.beam.dial, METRES = [-3, -2, -1, 1, 2, 3]
function drawTurning(pen, beam) {
  pen.frame(0, PIN, -beam.tilt, () => {
    for (const s of [-1, 1]) pen.line([[0, TRUSS - 0.02], [s * (HALF - 0.1), TOP + 0.01]], 0.02)
    drawToothRail(pen, 0, TOP, { from: DIAL.from, to: DIAL.to(), step: DIAL.step, seen: true })
    drawPiece(pen, BODY)
    // White marks tell the metres on both sides.
    for (const m of METRES) pen.line([[m, -TOP + 0.02], [m, TOP - 0.02]], 0.02, PAINT)
    for (const m of [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5]) pen.line([[m, -TOP + 0.05], [m, TOP - 0.05]], 0.012, PAINT)
    for (const m of [-beam.q.l1, -beam.q.l2]) pen.frame(m, 0, 0, () => drawPiece(pen, BAND))
    pen.frame(0, -DEEP * beam.tongue, 0, () => drawPiece(pen, TONGUE_IRON))
    drawRunner(pen, beam.shoe)
    pen.disc(0, 0, 0.05)
    pen.rimRound(0, 0, 0.05)
    pen.bolts([[0, 0]], 0.014)
  })
}
// The tongue presses a rod down through the block. A rocker on the post turns that into a pull at the wire, which goes along the floor
// to the bolt of the gate.
const ROCKER = { x: -0.03, y: 1.32, r: 0.1 }, FLOOR = 0.09, GATE = BEAM.gate, BOLT = 1.02, SHOVE = 0.34
function drawWire(pen, pressed) {
  const turn = pressed * 0.6, wheel = [ROCKER.x - ROCKER.r, 0.17], rod = ROCKER.x + 0.07, elbow = [GATE - 0.62, 0.17]
  pen.line([[rod, SLOT - DEEP - 0.06], [rod, ROCKER.y + 0.02 - pressed * 0.05]], 0.024)
  pen.line([[ROCKER.x - ROCKER.r * Math.cos(turn), ROCKER.y + ROCKER.r * Math.sin(turn)], [wheel[0], wheel[1]]], 0.011)
  pen.frame(ROCKER.x, ROCKER.y, -turn, () => {
    pen.shape([[-0.1, -0.02], [0.12, -0.016], [0.12, 0.016], [0, 0.034], [-0.1, 0.02]])
    pen.bolts([[0, 0], [-0.09, 0]], 0.009)
  })
  pen.line([[wheel[0], FLOOR], [elbow[0], FLOOR]], 0.013)
  for (let x = 1.2; x < GATE - 0.9; x += 1.15) {
    pen.shape([[x - 0.02, -0.04], [x + 0.02, -0.04], [x + 0.014, FLOOR + 0.03], [x - 0.014, FLOOR + 0.03]])
    pen.line([[x + 0.3 + pressed * 0.12, FLOOR], [x + 0.37 + pressed * 0.12, FLOOR]], 0.028)
  }
  pen.line([[elbow[0] - 0.08, 0.17], [elbow[0] - 0.08, BOLT - 0.02]], 0.011)
  pen.line([[elbow[0] - 0.08, BOLT - 0.02], [elbow[0] - 0.03, BOLT + 0.115], [GATE - 0.47 - SHOVE * pressed, BOLT + 0.115]], 0.011)
  for (const [x, y] of [wheel, elbow]) pen.wheel(x, y, 0.075, -pressed * 3, { spokes: 3, rim: 0.26, hub: 0.36 })
}
const KEEPER = piece(join({ solids: [rect(-0.03, -0.075, 0.03, 0.075)], bolts: [[0, 0.055], [0, -0.055]] }))
// The bolt lies across the gate until the tongue has slid home.
export function drawBeamBolt(pen, { beam }) {
  if (!pen.sees(BEAM.x + GATE - 1.2, BEAM.x + GATE + 1)) return
  pen.frame(BEAM.x + GATE, UPPER + BOLT, 0, () => {
    pen.shape(rect(-0.76, -0.32, -0.7, 0.09))
    pen.shape([[-0.76, -1.06], [-0.7, -1.06], [-0.7, -0.3], [-0.76, -0.3]])
    pen.frame(-SHOVE * smooth(beam.tongue), 0, 0, () => {
      const bar = rect(-0.5, -0.036, 0.3, 0.036)
      pen.shape(bar)
      pen.line([[-0.47, 0], [-0.47, 0.11]], 0.03)
      pen.disc(-0.47, 0.115, 0.03)
      pen.trace([[[-0.44, 0.012], [0.27, 0.014]]], 0.008)
      pen.rim(bar, 0.014)
    })
    for (const x of [-0.224, 0.224]) pen.frame(x, 0, 0, () => drawPiece(pen, KEEPER))
  })
}

export function drawBeam(pen, { sim, time }) {
  if (!pen.sees(BEAM.x - HALF - 0.6, BEAM.x + GATE + 0.6)) return
  const { beam } = sim, { q } = beam, m = recall(sim, time), out = outOf(sim), gust = wind(time, BEAM.x) * 0.006
  pen.frame(BEAM.x, UPPER, 0, () => {
    drawWire(pen, beam.tongue)
    drawPiece(pen, POST)
    pen.frame(0, SLOT, 0, () => drawPiece(pen, FORK))
    // The loads hang behind the beam, the far one behind the near one.
    drawLoad(pen, beam, -q.l2, q.m2, 12, m.loads[1].a + gust, drawArm(pen, q.l2, PLATES[1], 4))
    drawLoad(pen, beam, -q.l1, q.m1, 11, m.loads[0].a + gust, drawArm(pen, q.l1, PLATES[0], 7))
    drawLoad(pen, beam, beam.shoe, q.m3, 13, swayOf(sim, m) + (sim.hold ? 0 : gust), drawTail(pen, swayOf(sim, m)))
    drawTurning(pen, beam)
    // Once it is out, the wedge hangs on its cord from the fork.
    if (out > 0.05) pen.chain([[-0.2, SLOT - 0.18], [-0.2, SLOT - 0.34], [-0.11, SLOT - 0.26 - out]], 0, 0.04)
    pen.frame(0, SLOT - out, -0.12 * smooth(out / DROP), () => drawPiece(pen, WEDGE))
    drawTassel(pen, CORD.x, CORD.y - out, CORD.long, 0, wind(time, BEAM.x + 1) * 0.014)
  })
}
