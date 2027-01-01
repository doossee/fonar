import { HAUL } from '../haul.js'
import { number } from '../lessons.js'
import { TAU } from '../units.js'
import { clamp, smooth } from './ease.js'
import { HITCH } from './haulwagon.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { PAINT, drawSign } from './sign.js'
import { polar, ring } from './shapes.js'
import { stone } from './tackle.js'

// The winch, and over it the clock that strikes. All places are metres from the start of the wagon and from the ground.
const X = HAUL.winch, DRUM = { y: 0.62, r: 0.24 }, FACE = { y: 2.72, r: 0.5 }, TURN = 8
const FRAME = piece(join(
  timber([0.02, -0.3], [0.02, FACE.y + 0.95], 0.13, { seed: 221, wear: 0.05, end: 0.1, count: 3, knots: 5 }),
  timber([-0.42, -0.02], [-0.02, DRUM.y + 0.1], 0.085, { seed: 222, wear: 0.05 }), timber([0.46, -0.02], [0.06, DRUM.y + 0.1], 0.085, { seed: 223, wear: 0.05 }),
  timber([-0.56, 0.05], [0.6, 0.05], 0.1, { seed: 224, wear: 0.05, flat: 1 }),
  strap(-0.06, FACE.y - 0.74, 0.1, FACE.y - 0.66, [[0.02, FACE.y - 0.7]]), strap(-0.055, 1.02, 0.095, 1.1, [[0.02, 1.06]]),
  { solids: [stone(-0.5, 0.0, 0.2, 0.1, 31), stone(0.56, 0.0, 0.24, 0.12, 33)] },
))
const CASE = piece({ solids: [ring(0, 0, FACE.r, 44)], lines: [ring(0, 0, FACE.r - 0.012, 44), ring(0, 0, FACE.r - 0.05, 44)], bolts: Array.from({ length: 8 }, (_, i) => polar(FACE.r - 0.03, ((i + 0.5) / 8) * TAU)) })
const PULL = { x: -1.3, y: 2.55 }
const ARM = piece(timber([0.02, PULL.y], [PULL.x - 0.3, PULL.y], 0.07, { seed: 226, wear: 0.05 }))
const BELL = { x: -0.4, y: 0.62 }
const CUP = piece({
  solids: [[[-0.15, -0.09], [-0.12, -0.02], [-0.1, 0.05], [-0.05, 0.09], [0.05, 0.09], [0.1, 0.05], [0.12, -0.02], [0.15, -0.09]], ring(0, 0.1, 0.025)],
  lines: [[[-0.13, -0.06], [0.13, -0.06]], [[-0.1, 0.02], [-0.06, 0.065]]],
})
const angleAt = (t) => Math.PI / 2 - (t / TURN) * TAU

function drawClock(pen, { q: { T }, time, struck, state }) {
  const since = struck ? time - T : -1, shown = state === 'ready' ? 0 : Math.min(time, T)
  // The hammer stands back, falls on the bell at the stroke and hops off it.
  const back = since < 0 ? 0.55 : since < 0.05 ? 0.55 * (1 - since / 0.05) : 0.22 * smooth((since - 0.05) / 0.2)
  const swing = since > 0 ? 0.2 * Math.exp(-since * 1.4) * Math.sin(since * 13) : 0
  pen.frame(0, FACE.y, 0, () => {
    pen.line([[BELL.x, BELL.y + 0.1], [BELL.x, BELL.y + 0.17], [0, BELL.y + 0.17]], 0.03)
    pen.frame(BELL.x, BELL.y + 0.1, swing, () => pen.frame(0, -0.1, 0, () => drawPiece(pen, CUP)))
    pen.frame(-0.02, 0.44, back - 0.02, () => {
      pen.line([[0, 0], [-0.2, 0.13]], 0.022)
      pen.disc(-0.2, 0.13, 0.042)
    })
    drawPiece(pen, CASE)
    for (let i = 0; i < TURN; i++) pen.line([polar(i % 2 ? 0.37 : 0.33, angleAt(i)), polar(0.43, angleAt(i))], i % 2 ? 0.014 : 0.024, PAINT)
    // The notch at which it strikes.
    pen.frame(0, 0, angleAt(T), () => {
      pen.g.fillStyle = PAINT
      pen.g.beginPath()
      for (const [x, y] of [[0.3, 0], [0.45, 0.05], [0.45, -0.05]]) pen.g.lineTo(x, y)
      pen.g.fill()
    })
    pen.frame(0, 0, angleAt(shown), () => pen.line([[-0.09, 0], [0.29, 0]], 0.026, PAINT))
    pen.disc(0, 0, 0.045)
    pen.bolts([[0, 0]], 0.018)
  })
  drawSign(pen, -0.25, 0, [`${number(T)} с`], { size: 0.27, seed: 27, middle: FACE.y + 0.98 })
}

// How far the rope has fallen: it is let go at the stroke, or when the wagon comes to the buffer.
function looseFor({ state, hit, time, q: { T }, struck, s }) {
  if (state === 'ready' || (!struck && !hit)) return -1
  return state === 'stopped' && time > T + 30 ? 9 : struck ? time - T : s && hit ? 0.3 : 0
}
export function drawRope(pen, haul) {
  const { s, state, time } = haul, from = [s + HITCH.x, HITCH.y], to = [X - DRUM.r * 0.72, DRUM.y - DRUM.r * 0.72], loose = looseFor(haul), count = 26
  const taut = state === 'ready' ? 0 : smooth(clamp(time / 0.12)), fall = loose < 0 ? 0 : clamp(loose / 0.35) ** 2
  if (to[0] - from[0] < 0.1) return
  // Let go, it slips off the hitch and lies on the ground.
  const points = Array.from({ length: count + 1 }, (_, i) => {
    const u = i / count, x = from[0] + 0.25 * fall + (to[0] - from[0] - 0.25 * fall) * u, y = from[1] + (to[1] - from[1]) * u
    const sag = (1 - taut) * 0.26 * 4 * u * (1 - u), lies = 0.05 + 0.02 * Math.sin(x * 3.1) + clamp((u - 0.93) / 0.07) * (to[1] - 0.05)
    return [x, Math.max(0.05, (y - sag) * (1 - fall) + lies * fall)]
  })
  pen.rope(points, 0.03, -s)
}
export function drawWinch(pen, haul) {
  const { q, s } = haul, turn = -s / DRUM.r
  pen.frame(X, 0, 0, () => {
    drawPiece(pen, FRAME)
    pen.wheel(0.02, DRUM.y, 0.36, turn, { spokes: 6, rim: 0.12, hub: 0.2, teeth: 28 })
    pen.disc(0.02, DRUM.y, DRUM.r)
    for (const r of [0.12, 0.165, 0.21]) pen.traceRing(0.02, DRUM.y, r, 0.012)
    pen.frame(0.02, DRUM.y, turn, () => pen.bolts([[0.06, 0], [-0.03, 0.052], [-0.03, -0.052]], 0.016))
    drawPiece(pen, ARM)
    drawClock(pen, haul)
    // So far to the left it is still in view from the irons, and the wagon passes under it.
    drawSign(pen, PULL.x, 0, [`${q.F} Н`], { size: 0.3, seed: 25, middle: PULL.y })
  })
  // The wire that lets the hook fall runs from the clock to the beam.
  const [, end] = HAUL.beam
  pen.line([[X - 0.5, FACE.y + 0.12], [end + 0.35, 3.0]], 0.011)
}
