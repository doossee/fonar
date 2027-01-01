import { JOINTS, WAGONS } from '../wagons.js'
import { clamp } from './ease.js'
import { drawPiece, drawSpring, join, piece, strap, timber } from './joinery.js'
import { random } from './parts.js'
import { arc, mirror, rect, ring } from './shapes.js'
import { part, stamp } from './tackle.js'

// The track of the two wagons: the bell with its stop at the left end, the bumper of the gate at the right one, and the wire
// that tells the gate of the bell. All places are metres from the bumper of the bell stop and from the ground.
export const RAIL = 0.15
const { end: END, gate: GATE } = WAGONS, FROM = -0.3, TO = END + 0.3, BUFFER = 0.4
const TRACK = part(({ shape, line, rivets }) => {
  const next = random(73)
  for (let x = FROM + 0.14; x < TO; x += 0.5) {
    const w = 0.09 + next() * 0.02, top = 0.082 + next() * 0.008, heart = [x + (next() - 0.5) * 0.06, -0.01 + next() * 0.05]
    shape([[x - w, -0.06], [x + w, -0.06], [x + w - 0.004, top - 0.01], [x + w - 0.02, top], [x - w + 0.014, top], [x - w, top - 0.014]])
    for (const r of [0.028, 0.05]) line(arc(...heart, r, 0.3, 2.9, 7))
    shape([[x - 0.062, top - 0.006], [x + 0.062, top - 0.006], [x + 0.03, 0.118], [x - 0.03, 0.118]])
    rivets([[x - 0.045, top + 0.004], [x + 0.045, top + 0.004]], 0.006)
  }
  for (const [low, high] of [[0.104, 0.114], [0.112, 0.128], [0.126, RAIL]]) shape(rect(FROM, low, TO, high))
  for (const x of JOINTS.map((joint) => joint - WAGONS.x)) {
    shape(rect(x - 0.15, 0.108, x + 0.15, 0.142))
    rivets([-0.11, -0.04, 0.04, 0.11].map((d) => [x + d, 0.125]), 0.006)
  }
})
export function drawTrack(pen) {
  stamp(pen, TRACK, 0.007)
  pen.edge([[FROM, RAIL - 0.003], [TO, RAIL - 0.003]], 0.009)
}

// The bell hangs from the arm of its mast. The wagon pushes the plunger in, a small crank turns that into a pull on two wires: a
// short one up to the hammer and a long one to the gate.
const MAST = -0.62, BELL = { x: -0.16, y: 2.16, size: 1.35 }, HAMMER = { x: -0.5, y: 1.72 }, CRANK = { x: -0.42, y: BUFFER }
const STOP = piece(join(
  timber([-0.98, -0.1], [-0.6, 0.62], 0.08, { seed: 8 }), timber([MAST, -0.35], [MAST, 2.5], 0.105, { seed: 12, wear: 0.06, end: 0.085, knots: 4 }),
  timber([MAST - 0.16, 2.36], [BELL.x + 0.16, 2.36], 0.085, { seed: 14, wear: 0.05 }), timber([MAST, 1.98], [MAST + 0.3, 2.33], 0.055, { seed: 15, count: 1 }),
  strap(MAST - 0.06, 2.3, MAST + 0.06, 2.42, [[MAST, 2.36]]), strap(MAST - 0.06, 0.04, MAST + 0.06, 0.12, [[MAST, 0.08]]),
  // The iron box in which the plunger slides.
  strap(MAST - 0.062, BUFFER - 0.075, MAST + 0.066, BUFFER + 0.075, [[MAST, BUFFER + 0.045], [MAST, BUFFER - 0.045]]),
  { solids: [rect(MAST + 0.06, BUFFER - 0.05, -0.2, BUFFER - 0.03), rect(MAST + 0.06, BUFFER + 0.03, -0.2, BUFFER + 0.05), rect(-0.225, BUFFER - 0.06, -0.195, BUFFER + 0.06)] },
))
const SIDE = [
  [0.028, -0.05], [0.052, -0.055], [0.078, -0.065], [0.094, -0.083], [0.1, -0.11], [0.103, -0.15], [0.109, -0.195],
  [0.119, -0.24], [0.134, -0.28], [0.155, -0.313], [0.176, -0.333], [0.18, -0.345], [0.17, -0.352], [0.13, -0.349],
].map((point) => point.map((v) => v * BELL.size))
const CAST = piece({
  solids: [[...SIDE, ...mirror(SIDE)], rect(-0.03, -0.09, 0.03, 0.01), ring(0, 0.03, 0.045)],
  lines: [-0.14, -0.16, -0.385, -0.41].map((y, i) => [[-(i > 1 ? 0.19 : 0.135), y], [i > 1 ? 0.19 : 0.135, y]]),
})
const TONGUE = piece({ solids: [[[-0.01, -0.2], [0.01, -0.2], [0.014, -0.46], [-0.014, -0.46]], ring(0, -0.47, 0.034)] })
const ARM = piece({
  solids: [[[-0.012, -0.06], [0.012, -0.06], [0.01, 0.22], [-0.01, 0.22]], [[-0.03, 0.19], [0.05, 0.185], [0.06, 0.2], [0.06, 0.25], [0.05, 0.262], [-0.03, 0.258]], ring(0, 0, 0.026)],
  bolts: [[0, 0, 0.018]],
})
// `since` are the seconds from the stroke, negative before it; `pressed` is how far the plunger has been pushed in.
export function drawBell(pen, since, pressed) {
  const rung = since >= 0, t = Math.max(0, since), swing = rung ? 0.17 * Math.exp(-t * 0.75) * Math.sin(t * 6.6) : 0, late = Math.max(0, t - 0.1)
  const tongue = rung ? clamp(0.26 * Math.exp(-late * 0.6) * Math.sin(late * 6.2), swing - 0.3, swing + 0.3) : 0
  // The hammer leaps to the bell and falls back at once, as the hooks of the gate do.
  const struck = rung ? Math.exp(-t * 9) * Math.cos(t * 9) : 0
  pen.frame(BELL.x, BELL.y, tongue, () => drawPiece(pen, TONGUE))
  pen.frame(BELL.x, BELL.y, swing, () => drawPiece(pen, CAST))
  pen.line([[BELL.x, BELL.y + 0.03], [BELL.x, 2.33]], 0.022)
  pen.line([[HAMMER.x, HAMMER.y], [MAST, HAMMER.y]], 0.03)
  pen.frame(HAMMER.x, HAMMER.y, 0.12 - struck * 0.34, () => drawPiece(pen, ARM))
  pen.line([[HAMMER.x - 0.02, HAMMER.y - 0.05], [CRANK.x - 0.07, CRANK.y + 0.03 + pressed * 0.4]], 0.009)
  drawPiece(pen, STOP)
  const head = -pressed
  drawSpring(pen, -0.19, Math.max(-0.175, head - 0.02), BUFFER, 0.045, 4, 0.016)
  pen.rect(-0.4, BUFFER - 0.014, head + 0.4 - 0.01, 0.028)
  pen.rect(head - 0.022, BUFFER - 0.07, 0.022, 0.14)
  pen.rim(rect(head - 0.022, BUFFER - 0.07, head, BUFFER + 0.07), 0.012)
}

const WIRE = 0.3, STAKES = Array.from({ length: 8 }, (_, i) => 1.1 + i * 2.3)
const PINS = piece({ solids: STAKES.flatMap((x) => [rect(x - 0.009, -0.05, x + 0.009, WIRE), ring(x, WIRE, 0.026)]), bolts: STAKES.map((x) => [x, WIRE, 0.012]) }, false)
// The wire shivers along its whole length after the stroke.
export function drawWire(pen, since) {
  const points = []
  for (let x = -0.4; x < END - 0.2; x += 0.23) {
    const late = since - x / 60, hang = 0.012 * Math.abs(Math.sin(((x - 1.1) / 2.3) * Math.PI))
    points.push([x, WIRE - hang + (late > 0 && late < 2.5 ? 0.03 * Math.exp(-late * 2) * Math.sin(late * 34 + x * 2.7) : 0)])
  }
  pen.line([...points, [HOOKS.x - HOOKS.tail[1], WIRE], [HOOKS.x - HOOKS.tail[1], 0.9]], 0.011)
  drawPiece(pen, PINS)
}

// Two hooks bar the gate. The lower one is thrown up by the bumper, the upper one by the wire from the bell; each falls back by itself.
const HOOKS = { x: GATE - 0.29, rows: [1.62, 2.02], tail: [0.3, 0.42] }
const HOOK = (tail) => piece({
  solids: [
    [[-tail, -0.02], [0, -0.03], [0.3, -0.026], [0.36, -0.03], [0.375, -0.1], [0.41, -0.1], [0.405, 0.015], [0.38, 0.032], [0, 0.034], [-tail, 0.018]],
    ring(0, 0, 0.05), ring(-tail, -0.002, 0.062),
  ],
  lines: [[[0.06, 0.004], [0.36, 0.004]]], bolts: [[0, 0, 0.026], [-tail, 0, 0.02]],
})
const PAIR = HOOKS.tail.map(HOOK)
const BLOCK = piece(join(
  timber([GATE - 0.05, -0.2], [GATE - 0.27, 0.6], 0.09, { seed: 91 }), strap(GATE - 0.262, BUFFER - 0.09, GATE - 0.22, BUFFER + 0.09, [[GATE - 0.241, BUFFER]]),
  { solids: HOOKS.rows.map((y) => rect(HOOKS.x - 0.035, y - 0.05, HOOKS.x + 0.1, y + 0.05)) },
))
// `thrown` is how far each of the hooks is up, 0 to 1, `pressed` how far the wagon has pushed the bumper in.
export function drawBumper(pen, pressed, thrown) {
  const head = END + pressed, low = [BUFFER + 0.02, 0.9]
  drawPiece(pen, BLOCK)
  drawSpring(pen, head + 0.02, GATE - 0.26, BUFFER, 0.055, 4, 0.02)
  pen.rect(head, BUFFER - 0.08, 0.024, 0.16)
  pen.rim(rect(head, BUFFER - 0.08, head + 0.024, BUFFER + 0.08), 0.012)
  HOOKS.rows.forEach((y, i) => {
    const angle = thrown[i] * 0.75, tail = HOOKS.tail[i], x = HOOKS.x - Math.cos(angle) * tail
    pen.line([[x, y - Math.sin(angle) * tail], [HOOKS.x - tail, low[i]]], 0.014)
    pen.frame(HOOKS.x, y, angle, () => {
      drawPiece(pen, PAIR[i])
      // A ring of paint on the end shows from afar whether the hook is up.
      pen.traceRing(-tail, -0.002, 0.045, 0.026)
    })
  })
}
