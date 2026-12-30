import { BUTTON, GATE, GATE0, GATE1, GATE2, LEVER, PLATE, POSTS, UPPER } from '../world.js'
import { towards } from '../units.js'
import { WAGONS } from '../wagons.js'
import { INK, random } from './parts.js'
import { box, sapling } from './craft.js'
import { grain, hewn, part, stamp } from './tackle.js'
import { pathOf, rect } from './shapes.js'

const fullTravel = (gate) => gate.h - 0.6
export const gateFoot = (gate, level) => gate.bottom + level * fullTravel(gate)

// A gate hangs on a chain that runs over a wheel on the head beam to a counterweight. The two nearly balance,
// so a thin wire is enough to open it. Places are measured from the middle of the gate and from the ground.
const BEAM = 6.4
const WHEEL = { x: -0.24, y: 6.9, r: 0.24 }
const WEIGHT = { x: WHEEL.x - WHEEL.r, top: 6.36, h: 0.54 }
const POST = 0.224
const PULLEY = 0.07
const LOW_PULLEY = { x: WEIGHT.x - PULLEY, y: 2.88 }
const DEG = Math.PI / 180

const mirrored = (points) => points.map(([x, y]) => [-x, y]).reverse()

function stake(x, w, seed) {
  const next = random(seed)
  const side = (s) => {
    const points = [[x + s * w * 0.27, 0.05 + next() * 0.05], [x + s * w * 0.5, 0.18 + next() * 0.1]]
    for (let y = 0.45 + next() * 0.3; y < 3.05; y += 0.25 + next() * 0.4) points.push([x + s * (w * 0.5 - next() ** 2 * 0.011), y])
    return [...points, [x + s * w * 0.48, 3.2 + next() * 0.06], [x + s * w * 0.2, 3.36 + next() * 0.03]]
  }
  return [[x + (next() - 0.5) * 0.02, -0.05], ...side(1), ...side(-1).reverse()]
}
// Three pointed stakes in four iron bands; the ends of the bands are shoes that slide in the grooves of the posts.
const LEAF = (() => {
  const places = [-0.118, 0, 0.118], stakes = places.map((x, i) => stake(x, 0.115, 31 + i * 7)), heights = [0.44, 1.32, 2.2, 3.08]
  const band = (y) => {
    const half = [[0.172, y - 0.034], [0.18, y - 0.06], [0.205, y - 0.06], [0.205, y + 0.06], [0.18, y + 0.06], [0.172, y + 0.034]]
    return [...half, ...mirrored(half)]
  }
  return {
    stakes,
    wood: pathOf(stakes, true),
    iron: pathOf(heights.map(band), true),
    grain: pathOf(places.flatMap((x, i) => [...grain([x, 0.25], [x, 3.34], 0.09, 5 + i, 2), [[x, -0.03], [x + 0.012, 0.1], [x - 0.006, 0.24]]])),
    edges: pathOf(heights.flatMap((y) => [[[-0.2, y - 0.028], [0.2, y - 0.028]], [[-0.2, y + 0.028], [0.2, y + 0.028]]])),
    rivets: heights.flatMap((y) => places.map((x) => [x, y])),
  }
})()
function drawLeaf(pen) {
  const { g } = pen
  g.fillStyle = INK
  g.fill(LEAF.wood)
  g.fill(LEAF.iron)
  pen.line([[-0.13, 3.1], [0, 3.5], [0.13, 3.1]], 0.026)
  pen.tracePath(LEAF.grain, 0.009, 0.75)
  pen.tracePath(LEAF.edges, 0.01)
  pen.bolts(LEAF.rivets, 0.014)
  for (const outline of LEAF.stakes) pen.rim(outline, 0.014)
}

// Pigs of cast iron threaded on a rod, with a ring for the chain above and an eye for the wire below.
const PIGS = Array.from({ length: 4 }, (_, i) => {
  const next = random(60 + i), y = -0.1 - i * 0.096, up = 0.076 + next() * 0.008, down = 0.098 + next() * 0.008
  return [[-up, y], [up + next() * 0.004, y], [down, y - 0.07], [down - 0.01, y - 0.087], [-down + 0.012, y - 0.087], [-down, y - 0.072]]
})
function drawWeight(pen) {
  pen.line([[0, -0.03], [0, -WEIGHT.h]], 0.022)
  for (const pig of PIGS) pen.shape(pig)
  pen.rect(-0.045, -0.498, 0.09, 0.018)
  for (const y of [-0.035, -WEIGHT.h + 0.012]) {
    pen.g.lineWidth = 0.016
    pen.g.strokeStyle = INK
    pen.g.beginPath()
    pen.g.arc(0, y, 0.026, 0, Math.PI * 2)
    pen.g.stroke()
  }
  pen.trace(PIGS.map(([a, b]) => [[a[0] + 0.01, a[1] - 0.014], [b[0] - 0.01, b[1] - 0.014]]), 0.009)
  for (const pig of PIGS) pen.rim(pig, 0.014)
}

// Two slender posts with a groove for the gate between them carry the head beam.
const FRAME = (() => {
  const posts = [-1, 1].map((s) => hewn([s * POST, -0.4], [s * POST, BEAM + 0.05], 0.074, 0.066, 40 + s))
  const straps = [-1, 1].flatMap((s) => [box(s * POST, 0.02, 0.096, 0.26), box(s * POST, BEAM + 0.03, 0.098, 0.42)])
  return {
    posts,
    solid: pathOf([...posts, ...straps], true),
    lines: pathOf([-1, 1].flatMap((s) => [
      [[s * (POST - 0.019), 0.16], [s * (POST - 0.019), 6.2]],
      ...grain([s * (POST + 0.012), 0.2], [s * (POST + 0.012), 6.2], 0.03, 50 + s, 1),
      [[s * (POST - 0.04), 0.14], [s * (POST + 0.04), 0.14]],
    ])),
    bolts: [-1, 1].flatMap((s) => [[s * POST, 0.09], [s * POST, 6.27], [s * POST, 6.42], [s * POST, 6.56]]),
  }
})()
// The beam lies on the posts with its lower corners cut off, and carries a wheel at each of the places `wheels`.
const headBeam = (from, wheels) => {
  const timber = hewn([from, BEAM + 0.1], [0.52, BEAM + 0.1], 0.2, 0.185, 71, 0.4), under = timber.slice(1, timber.length / 2 - 1)
  const outline = [[from, BEAM + 0.075], [from + 0.05, BEAM], ...under, [0.475, BEAM + 0.008], [0.52, BEAM + 0.075], ...timber.slice(timber.length / 2)]
  return { outline, wheels, lines: pathOf(grain([from + 0.06, BEAM + 0.1], [0.46, BEAM + 0.1], 0.17, 73, 3)) }
}
const SHORT_BEAM = headBeam(-0.425, [WHEEL.x])

function drawHeadWheel(pen, x, travel) {
  pen.wheel(x, WHEEL.y, WHEEL.r - 0.024, travel / WHEEL.r, { spokes: 5, rim: 0.15 })
}
function drawBracket(pen, x) {
  pen.line([[x - 0.115, 6.6], [x, WHEEL.y], [x + 0.115, 6.6]], 0.034)
  pen.rect(x - 0.165, 6.59, 0.33, 0.032)
  pen.disc(x, WHEEL.y, 0.038)
  pen.bolts([[x, WHEEL.y], [x - 0.15, 6.606], [x + 0.15, 6.606]], 0.009)
}
function drawFrame(pen, beam) {
  const { g } = pen
  g.fillStyle = INK
  g.fill(FRAME.solid)
  pen.shape([[0.21, 5.86], [0.262, 5.9], [0.475, 6.41], [0.415, 6.41], [0.21, 5.95]])
  pen.shape(beam.outline)
  for (const x of beam.wheels) drawBracket(pen, x)
  pen.tracePath(FRAME.lines, 0.009, 0.8)
  pen.tracePath(beam.lines, 0.009, 0.8)
  pen.bolts(FRAME.bolts, 0.013)
  for (const post of FRAME.posts) pen.rim(post, 0.014)
}

// From the ring of the gate up, over the wheel and down to the counterweight. The links keep their distance from the gate.
function chainOver(travel, { shake, hop }) {
  const from = 3.5 + travel, to = WEIGHT.top - travel + hop, points = []
  for (let i = 0; i <= 8; i++) points.push([Math.sin((i / 8) * Math.PI) * shake, from + ((WHEEL.y - from) * i) / 8])
  for (let i = 1; i < 8; i++) points.push([WHEEL.x + Math.cos((i / 8) * Math.PI) * WHEEL.r, WHEEL.y + Math.sin((i / 8) * Math.PI) * WHEEL.r])
  for (let i = 0; i <= 8; i++) points.push([WEIGHT.x + Math.sin((i / 8) * Math.PI) * shake * 0.6, WHEEL.y + ((to - WHEEL.y) * i) / 8])
  return points
}
function drawGate(pen, gate, level, beam, quiver, pull) {
  const travel = level * fullTravel(gate)
  pen.frame(gate.x, gate.bottom, 0, () => {
    pen.chain(chainOver(travel, quiver), 0, 0.09)
    pull?.(travel)
    drawHeadWheel(pen, WHEEL.x, travel)
    pen.frame(0, travel, 0, () => drawLeaf(pen))
    pen.frame(WEIGHT.x, WEIGHT.top - travel + quiver.hop, quiver.shake * 0.8, () => drawWeight(pen))
    drawFrame(pen, beam)
  })
}

// The gate behind the wagons stands on the very edge of the pit, so one post is spiked to the rock below.
const FOOTHOLD = pathOf([
  hewn([-POST, -0.95], [-POST, -0.3], 0.05, 0.074, 88),
  box(-0.13, -0.3, 0.26, 0.032), box(-0.12, -0.72, 0.28, 0.032), box(-POST, -0.3, 0.1, 0.075), box(-POST, -0.72, 0.09, 0.075),
], true)
function drawFoothold(pen) {
  pen.frame(GATE1.x, GATE1.bottom, 0, () => {
    pen.g.fillStyle = INK
    pen.g.fill(FOOTHOLD)
    pen.bolts([[-POST, -0.3], [-POST, -0.72]], 0.013)
  })
}

// The end of the lever winds its chain off a small drum. The big wheel on the same axle moves the gate 3.7 times as far.
const DRUM = { r: WHEEL.r / 3.71 }
DRUM.x = LEVER.x + LEVER.half - 0.1 + DRUM.r - GATE2.x
const ONCE_ROUND = Array.from({ length: 15 }, (_, i) => Math.PI / 2 + i * 0.38)
const HOIST = {
  beam: headBeam(DRUM.x - 0.34, [WHEEL.x, DRUM.x]),
  strut: pathOf([hewn([-0.215, 4.66], [-1.72, BEAM + 0.04], 0.085, 0.075, 81), box(-0.22, 4.77, 0.1, 0.34)], true),
  lines: pathOf(grain([-0.25, 4.72], [-1.72, BEAM + 0.04], 0.06, 82, 1)),
  upper: [[WHEEL.x, WHEEL.y + WHEEL.r], ...ONCE_ROUND.map((a) => [DRUM.x + Math.cos(a) * WHEEL.r, WHEEL.y + Math.sin(a) * WHEEL.r])],
  lower: [[DRUM.x - DRUM.r, WHEEL.y], [DRUM.x - DRUM.r, BEAM + 0.06]],
}
function drawLeverPull(pen, travel) {
  const { g } = pen
  g.fillStyle = INK
  g.fill(HOIST.strut)
  pen.tracePath(HOIST.lines, 0.009)
  pen.chain(HOIST.upper, travel, 0.09)
  pen.chain(HOIST.lower, (travel * DRUM.r) / WHEEL.r, 0.09)
  drawHeadWheel(pen, DRUM.x, travel)
  pen.disc(DRUM.x, WHEEL.y, DRUM.r + 0.012)
}

// The wire of an old railway signal: from the counterweight round small pulleys to the plate that gives the command.
// The third number of a point tells how much it hangs down when the wire is slack.
function layWire(gate, turns, end) {
  const points = []
  for (const { x, y, from, to } of turns) {
    const at = (deg) => [x + Math.cos(deg * DEG) * PULLEY, y + Math.sin(deg * DEG) * PULLEY], last = points.at(-1)
    if (last) {
      const [bx, by] = at(from), span = Math.abs(bx - last[0])
      for (let u = 0.1; u < 0.95; u += 0.1) points.push([last[0] + (bx - last[0]) * u, last[1] + (by - last[1]) * u, 4 * u * (1 - u) * span * 0.2])
    }
    for (let i = 0; i <= 4; i++) points.push([...at(from + ((to - from) * i) / 4), 0])
  }
  points.push([...end, 0])
  return { gate, turns, points, from: end[0] - 0.2, to: gate.x }
}
// `reach` is how far the last pole stands from its pulley, so that it never hides the catch at the plate.
function overPoles(gate, poles, end, reach = 0) {
  const y = gate.bottom + LOW_PULLEY.y - PULLEY * 2, last = end + PULLEY
  return {
    ...layWire(gate, [
      { x: gate.x + LOW_PULLEY.x, y: gate.bottom + LOW_PULLEY.y, from: 0, to: -90, spin: -1, arm: gate.x - POST },
      ...poles.map((x) => ({ x, y, from: 90, to: 90, spin: 1 })), { x: last, y, from: 90, to: 180, spin: 1, arm: reach ? last + reach : undefined },
    ], [end, gate.bottom]),
    poles: [...poles, last + reach].map((x, i) => sapling(x, gate.bottom - 0.6, y + (x === last + reach && reach ? 0.05 : -0.05), 0.066, 0.042, 90 + i)),
  }
}
// The wire from the bell comes along the rail of the wagons, so only its last pulley is seen.
function alongRail(gate, rail) {
  const x = gate.x + LOW_PULLEY.x
  return { ...layWire(gate, [{ x, y: rail + PULLEY, from: 0, to: -90, spin: -1, arm: gate.x - POST }], [x - 1, rail]), poles: [] }
}
const WIRES = new Map([
  [GATE0, overPoles(GATE0, [-49.4, -55.4], BUTTON.x - 0.62, -0.19)],
  [GATE, overPoles(GATE, [], PLATE.x + 0.86)],
  [GATE1, alongRail(GATE1, WAGONS.top - 0.37)],
])

// Splices every metre and a half show how far the wire has moved.
function splices(points) {
  const marks = []
  let next = 1.1, passed = 0
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i], d = Math.hypot(bx - ax, by - ay)
    for (; next < passed + d; next += 1.5) {
      const at = (s) => [ax + ((bx - ax) * s) / d, ay + ((by - ay) * s) / d], s = next - passed
      marks.push([at(s - 0.035), at(s + 0.035)])
    }
    passed += d
  }
  return marks
}
function drawWire(pen, { gate, turns, points, poles, from, to }, level, quiver) {
  if (!pen.sees(from, to)) return
  const travel = level * fullTravel(gate), { g } = pen
  const slack = 0.1 - Math.min(1, level * 5) * 0.07 + quiver.shake * 0.9
  const path = [[gate.x + WEIGHT.x, gate.bottom + WEIGHT.top - WEIGHT.h - travel + quiver.hop], ...points.map(([x, y, hang]) => [x, y - hang * slack])]
  for (const pole of poles) pen.shape(pole)
  pen.line(path, 0.013)
  g.lineWidth = 0.028
  g.stroke(pathOf(splices(path)))
  for (const { x, y, spin, arm } of turns) {
    pen.wheel(x, y, PULLEY - 0.004, (spin * travel) / PULLEY, { spokes: 3, rim: 0.24, hub: 0.36 })
    if (arm) pen.line([[x, y], [arm, y]], 0.026)
    else pen.shape([[x - 0.026, y - 0.17], [x + 0.026, y - 0.17], [x + 0.014, y + 0.014], [x - 0.014, y + 0.014]])
  }
  for (const pole of poles) pen.rim(pole, 0.012)
}

// What the picture remembers of a world between two frames: when a gate struck its stop, how deep the button is.
const memories = new WeakMap()
function recall(sim, time) {
  if (!memories.has(sim)) memories.set(sim, { time, gates: new Map(), button: 0 })
  return memories.get(sim)
}
// After a gate has struck its stop the chain shivers and the counterweight hops on it.
function quiverOf(memory, gate, level, time) {
  const last = memory.gates.get(gate) ?? { level, time, speed: 0, at: -9, power: 0 }
  const dt = time - last.time, speed = dt > 0 ? Math.abs(level - last.level) / dt : last.speed
  if (level !== last.level && (level === 0 || level === 1)) {
    Object.assign(last, { at: time, power: Math.min(1, Math.max(speed, last.speed) / 4) * (level ? 0.4 : 1) })
  }
  memory.gates.set(gate, Object.assign(last, { level, time, speed }))
  const since = time - last.at, fade = last.power * Math.exp(-since * 4.5)
  return fade < 0.01 ? { shake: 0, hop: 0 } : { shake: fade * 0.035 * Math.sin(since * 41), hop: fade * 0.06 * Math.abs(Math.sin(since * 11)) }
}
export function drawGates(pen, { sim, time }) {
  const memory = recall(sim, time)
  for (const [gate, level] of [[GATE0, sim.gate0], [GATE, sim.gate], [GATE1, sim.gate1], [GATE2, sim.gate2]]) {
    const quiver = quiverOf(memory, gate, level, time)
    if (gate !== GATE2) drawWire(pen, WIRES.get(gate), level, quiver)
    if (!pen.sees(gate.x - (gate === GATE2 ? 3.4 : 0.8), gate.x + 0.7)) continue
    if (gate === GATE1) drawFoothold(pen)
    if (gate === GATE2) drawGate(pen, gate, level, HOIST.beam, quiver, (travel) => drawLeverPull(pen, travel))
    else drawGate(pen, gate, level, SHORT_BEAM, quiver)
  }
}

// A catch holds the wire over the mouth of a shaft. The plate tips it, and a weight in the shaft pulls the wire down.
function drawCatch(pen, { wire, pivot: [x, y], arm, side }, sunk) {
  const mouth = y + 0.012
  const shaft = [[0.045, -0.02], [0.027, 0.03], [0.027, mouth - 0.022], [0.038, mouth]]
  pen.shape([...shaft, ...mirrored(shaft)].map(([a, b]) => [wire + a, b]))
  pen.trace([[[wire - 0.026, mouth - 0.024], [wire + 0.026, mouth - 0.024]], [[wire - 0.026, 0.032], [wire + 0.026, 0.032]]], 0.007)
  pen.shape([[x - 0.02, -0.02], [x + 0.02, -0.02], [x + 0.012, y], [x - 0.012, y]])
  const long = Math.abs(wire - x) + 0.012, turn = Math.asin(Math.min(1, sunk / arm)) * -side
  pen.frame(x, y, turn, () => {
    pen.shape([[side * arm, -0.03], [side * arm, -0.016], [0, 0.017], [-side * long, 0.058], [-side * (long + 0.004), 0.036], [0, -0.014]])
    pen.disc(0, 0, 0.018)
    pen.bolts([[0, 0]], 0.007)
  })
}
const slab = (half, thick, worn) => {
  const upper = [
    [-half, -worn * 1.4], [-half + worn, -worn * 0.3], [-half + worn * 3, 0],
    [half - worn * 4, 0], [half - worn, -worn * 0.4], [half, -worn * 1.5],
  ]
  return [...upper.reverse(), [-half + 0.004, -thick], [half - 0.004, -thick]]
}
// A light plate on springs, enough for a foot.
const TREAD = slab(BUTTON.w / 2, 0.02, 0.008), TREAD_UP = 0.08
export const TREAD_DOWN = 0.03
function drawButton(pen, sunk) {
  const half = BUTTON.w / 2, top = TREAD_UP - sunk
  pen.frame(BUTTON.x, 0, 0, () => {
    for (const x of [-0.4, 0, 0.4]) pen.coil(x, -0.01, x, top - 0.016, 0.026, 3, 0.011)
    pen.shape(TREAD.map(([x, y]) => [x, y + top]))
    const guide = [[0.505, -0.03], [0.55, -0.03], [0.55, 0.012], [0.522, 0.016], [0.522, 0.095], [0.505, 0.095]]
    for (const s of [-1, 1]) pen.shape(guide.map(([x, y]) => [s * x, y]))
    pen.edge([[-half + 0.03, top - 0.003], [half - 0.04, top - 0.003]], 0.008)
    drawCatch(pen, { wire: -0.62, pivot: [-0.55, 0.115], arm: 0.066, side: 1 }, sunk)
  })
}
// A thick slab on iron blocks between two ramps: it moves only under a real load.
const HEAVY = slab(PLATE.w / 2, 0.056, 0.012)
const RAMP = [[0.712, -0.05], [0.712, 0.062], [0.722, 0.076], [0.745, 0.079], [0.99, 0.006], [0.99, -0.05]]
const RIVETS = [-0.62, -0.31, 0, 0.31, 0.62].map((x) => [x, -0.03])
function drawPlate(pen, sunk) {
  const half = PLATE.w / 2, top = 0.08 - sunk
  pen.frame(PLATE.x, PLATE.top - 0.08, 0, () => {
    drawCatch(pen, { wire: 0.86, pivot: [0.768, 0.114], arm: 0.09, side: -1 }, sunk)
    for (const x of [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6]) pen.shape([[x - 0.07, -0.02], [x + 0.07, -0.02], [x + 0.04, top - 0.03], [x - 0.04, top - 0.03]])
    pen.shape(HEAVY.map(([x, y]) => [x, y + top]))
    pen.trace([[[-half + 0.02, top - 0.014], [half - 0.02, top - 0.014]]], 0.007)
    pen.bolts(RIVETS.map(([x, y]) => [x, y + top]), 0.011)
    for (const s of [-1, 1]) {
      const ramp = RAMP.map(([x, y]) => [s * x, y])
      pen.shape(ramp)
      pen.edge(ramp.slice(1, 5), 0.009)
    }
    pen.edge([[-half + 0.04, top - 0.003], [half - 0.05, top - 0.003]], 0.01)
  })
}
// The two posts before the gate: the farther one stands a little aside, so that light is seen between them.
const PAIR = part(({ shape, line, rivets }) => {
  const { x, w, h } = POSTS, foot = UPPER - 0.2, top = UPPER + h
  for (const [at, wide, high, seed] of [[x + 0.16, w * 0.78, top - 0.045, 3], [x, w, top, 5]]) {
    shape(hewn([at, foot], [at, high - 0.02], wide, wide * 0.94, seed, 0.12))
    shape([[at - wide * 0.47, high - 0.03], [at + wide * 0.47, high - 0.03], [at + wide * 0.3, high], [at - wide * 0.34, high - 0.004]])
    line(...grain([at, UPPER + 0.05], [at, high - 0.13], wide * 0.8, seed))
    shape(rect(at - wide * 0.53, high - 0.115, at + wide * 0.53, high - 0.075))
    line([[at - wide * 0.5, high - 0.115], [at + wide * 0.5, high - 0.115]], [[at - wide * 0.5, high - 0.075], [at + wide * 0.5, high - 0.075]])
    rivets([[at - wide * 0.2, high - 0.095]], 0.007)
  }
})
export function drawPlates(pen, { sim, time }) {
  const memory = recall(sim, time), step = Math.max(0, time - memory.time) * 0.8
  memory.time = time
  memory.button = towards(memory.button, sim.onButton ? TREAD_UP - TREAD_DOWN : 0, step)
  if (pen.sees(BUTTON.x - 1, BUTTON.x + 1)) drawButton(pen, memory.button)
  if (pen.sees(PLATE.x - 1, PLATE.x + 1)) drawPlate(pen, sim.plateSag)
  if (pen.sees(POSTS.x - 1, POSTS.x + 1)) stamp(pen, PAIR)
}
