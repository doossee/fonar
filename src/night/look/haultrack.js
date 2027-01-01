import { HAUL } from '../haul.js'
import { number } from '../lessons.js'
import { BUFFER } from '../tasks/haul.js'
import { HOOK } from './cartpost.js'
import { clamp } from './ease.js'
import { drawPiece, drawSpring, join, nut, piece, placed, strap, timber } from './joinery.js'
import { random } from './parts.js'
import { rect } from './shapes.js'
import { drawSign } from './sign.js'
import { stone } from './tackle.js'

// The rails of the wagon, the beam with the hook over them and the buffer behind it. All places are metres from the start of the wagon
// and from the ground.
export const RAIL = 0.1, EYE = 2.2
const FROM = -1.55, TO = HAUL.winch - 0.75, [LEFT, RIGHT] = HAUL.beam, BEAM = 3.02

export function rails(from, to, seed) {
  const next = random(seed), solids = [], bolts = []
  for (let x = from + 0.14; x < to; x += 0.52) {
    const [a, b, c] = Array.from({ length: 3 }, () => (next() - 0.5) * 0.024)
    solids.push([[x - 0.085 + a, -0.03], [x + 0.085 + b, -0.03], [x + 0.078 + c, 0.062 + a * 0.3], [x - 0.078 + b, 0.062]])
    bolts.push([x - 0.028, 0.068], [x + 0.028, 0.068])
  }
  return { solids: [...solids, rect(from, RAIL - 0.034, to, RAIL)], bolts }
}
const FISHPLATE = { solids: [rect(-0.17, 0.062, 0.17, 0.094)], bolts: [-0.12, -0.05, 0.05, 0.12].map((x) => [x, 0.078]) }
// A stub of timber keeps the wagon at its start.
const STUB = join(timber([FROM + 0.12, -0.25], [FROM + 0.12, 0.62], 0.13, { seed: 13, wear: 0.06, end: 0.12 }), strap(FROM + 0.045, 0.42, FROM + 0.195, 0.5, [[FROM + 0.12, 0.46]]))
const post = (x, side, seed) => join(
  timber([x, -0.3], [x, BEAM - 0.05], 0.12, { seed, wear: 0.05, end: 0.1, count: 3, knots: 4 }),
  timber([x + side * 0.04, BEAM - 0.62], [x + side * 0.55, BEAM - 0.04], 0.06, { seed: seed + 1, wear: 0.04 }),
  strap(x - 0.07, BEAM - 0.16, x + 0.07, BEAM - 0.06, [[x, BEAM - 0.11]]), strap(x - 0.068, 0.05, x + 0.068, 0.13),
  { solids: [stone(x - 0.16, 0.01, 0.2, 0.13, seed + 2), stone(x + 0.15, 0.01, 0.18, 0.12, seed + 3)] },
)
const LINE = piece(join(
  post(LEFT, 1, 141), post(RIGHT, -1, 151),
  timber([LEFT - 0.35, BEAM + 0.02], [RIGHT + 0.35, BEAM + 0.02], 0.13, { seed: 161, wear: 0.04, flat: 1, count: 3 }),
  ...[LEFT, (LEFT + RIGHT) / 2, RIGHT].flatMap((x) => [nut(x - 0.05, BEAM + 0.085), nut(x + 0.05, BEAM + 0.085)]),
))
const TRACK = piece(join(rails(FROM, TO, 171), ...HAUL.joints.map((x) => placed(FISHPLATE, x)), STUB))
export function drawTrackAndBeam(pen) {
  drawPiece(pen, LINE)
  drawPiece(pen, TRACK)
  pen.edge([[FROM, RAIL - 0.004], [TO, RAIL - 0.004]], 0.01)
}

// The hook snaps down at the stroke. If it catches nothing, its spring draws it back up.
function hookDown({ struck, hooked, q, time }) {
  if (!struck) return 0
  const since = time - q.T
  return since < 0.06 ? since / 0.06 : hooked ? 1 : 1 - clamp((since - 0.09) / 0.3)
}
const RISE = 0.36, WHEEL = { y: BEAM - 0.17, r: 0.075 }
export function drawHook(pen, haul) {
  const { q: { d }, s, hooked } = haul, down = hookDown(haul), drawn = hooked ? Math.max(0, s - d) : 0
  const x = hooked ? d + (s - d) * down : d, low = EYE + RISE * (1 - down)
  // The chain comes from the hook over the wheel, along the beam and down its last post, and as a wire it runs on to the gate.
  const top = [d + (drawn > 0.1 ? 0.05 : 0), WHEEL.y - (drawn > 0.1 ? 0.05 : 0)], lean = Math.atan2(x - top[0], top[1] - low), long = 0.27
  const end = [x - Math.sin(lean) * long, low + Math.cos(lean) * long]
  pen.shape([[d - 0.13, BEAM + 0.1], [d + 0.13, BEAM + 0.1], [d + 0.13, BEAM - 0.06], [d + 0.045, WHEEL.y - 0.03], [d - 0.045, WHEEL.y - 0.03], [d - 0.13, BEAM - 0.06]])
  pen.bolts([[d - 0.095, BEAM + 0.05], [d + 0.095, BEAM + 0.05], [d - 0.095, BEAM - 0.02], [d + 0.095, BEAM - 0.02]], 0.014)
  pen.chain([top, end], drawn - down * RISE, 0.07)
  const hem = BEAM - 0.085
  pen.line([[d, hem], [RIGHT + 0.115, hem], [RIGHT + 0.115, 0.13]], 0.016)
  for (let k = 1.2 - (drawn % 1.2); k < RIGHT - d; k += 1.2) pen.line([[d + k - 0.035, hem], [d + k + 0.035, hem]], 0.032)
  pen.wheel(d, WHEEL.y, WHEEL.r, drawn / WHEEL.r, { spokes: 4, rim: 0.24, hub: 0.34 })
  pen.wheel(RIGHT + 0.07, hem - 0.05, 0.055, -drawn / 0.055, { spokes: 3, rim: 0.28, hub: 0.38 })
  pen.frame(x, low, lean, () => drawPiece(pen, HOOK))
  drawSign(pen, d, 0, [`${number(d)} м`], { size: 0.27, seed: 23, middle: BEAM + 0.34 })
}
// The wire goes on along the ground, behind the winch.
export function drawGateWire(pen, { q: { d }, s, hooked }) {
  const drawn = hooked ? Math.max(0, s - d) : 0, from = RIGHT + 0.17, to = HAUL.gate - 0.7
  pen.line([[RIGHT + 0.115, 0.16], [from, 0.1], [to, 0.1]], 0.013)
  for (let k = 0.6 + (drawn % 1.5); k < to - from; k += 1.5) pen.line([[from + k - 0.035, 0.1], [from + k + 0.035, 0.1]], 0.028)
  pen.wheel(from, 0.155, 0.055, drawn / 0.055, { spokes: 3, rim: 0.28, hub: 0.38 })
  for (const x of [from + 1.4, from + 2.8]) pen.shape([[x - 0.016, -0.03], [x + 0.016, -0.03], [x + 0.01, 0.125], [x - 0.01, 0.125]])
}

// A bale of straw on a spring. `pressed` is how far it is pushed in.
const PAD = { deep: 0.3, low: 0.26, high: 0.86 }, SPRING = 1.32
const straw = (() => {
  const next = random(301), { deep, low, high } = PAD, side = (x, out) => Array.from({ length: 9 }, (_, i) => [x + out * next() * 0.03, low + ((high - low) * i) / 8])
  const outline = [...side(0, -1), ...side(deep, 1).reverse()], stalks = []
  for (let i = 0; i < 26; i++) {
    const y = low + 0.03 + next() * (high - low - 0.06), x = next() * (deep - 0.12)
    stalks.push([[x, y], [x + 0.06 + next() * 0.09, y + (next() - 0.5) * 0.05]])
  }
  const tufts = Array.from({ length: 22 }, () => {
    const left = next() < 0.5, y = low + next() * (high - low), x = left ? 0.01 : deep - 0.01
    return [[x, y], [x + (left ? -1 : 1) * (0.03 + next() * 0.05), y + (next() - 0.6) * 0.07]]
  })
  return { outline, stalks, tufts }
})()
const STANCHION = piece(join(
  timber([0, -0.3], [0, 1.02], 0.14, { seed: 311, wear: 0.05, end: 0.12, count: 3 }), timber([0.02, 0.78], [0.36, 0.0], 0.09, { seed: 312, wear: 0.05 }),
  strap(-0.08, 0.5, 0.08, 0.64, [[-0.04, 0.57], [0.04, 0.57]]), { solids: [stone(-0.13, 0.02, 0.2, 0.14, 5)] },
))
export function drawBuffer(pen, { q: { d }, s }) {
  const face = d + BUFFER + HAUL.half + 0.05, pressed = Math.max(0, s - d - BUFFER), stop = face + PAD.deep + SPRING - 0.27
  const from = face + pressed
  pen.frame(stop, 0, 0, () => drawPiece(pen, STANCHION))
  pen.line([[from + PAD.deep, 0.57], [stop + 0.22 + pressed, 0.57]], 0.035)
  pen.disc(stop + 0.22 + pressed, 0.57, 0.045)
  drawSpring(pen, from + PAD.deep + 0.03, stop - 0.08, 0.57, 0.13, 7, 0.026)
  pen.frame(from, 0, 0, () => {
    for (const stalk of straw.tufts) pen.line(stalk, 0.009)
    pen.shape(straw.outline)
    pen.trace(straw.stalks, 0.008)
    for (const x of [0.08, 0.22]) pen.line([[x, PAD.low - 0.012], [x, PAD.high + 0.012]], 0.018)
    pen.rect(PAD.deep - 0.005, PAD.low + 0.05, 0.045, PAD.high - PAD.low - 0.1)
    pen.line([[0.15, PAD.low], [0.12, RAIL + 0.01]], 0.03)
    pen.line([[0.15, PAD.low], [0.24, RAIL + 0.01]], 0.03)
    pen.rim(straw.outline, 0.013)
  })
}
