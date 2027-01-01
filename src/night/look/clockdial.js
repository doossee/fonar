import { CLOCK } from '../clock.js'
import { number } from '../lessons.js'
import { TAU } from '../units.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { PAINT, drawSign, paintText } from './sign.js'
import { rect } from './shapes.js'
import { part, stamp } from './tackle.js'

// A hand on a dial: `turn` seconds go once round, there is a line at every second and a long one at every `long` of them.
export function drawDial(pen, x, y, r, { time, turn, long, words = false }) {
  const at = (s, k) => { const a = Math.PI / 2 - (s / turn) * TAU; return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k] }
  pen.disc(x, y, r)
  pen.traceRing(x, y, r - 0.02, 0.011)
  pen.rimRound(x, y, r)
  const size = Math.max(0.17, 12 / pen.scale()), roomy = words && size < r * 0.45
  for (let s = 0; s < turn; s++) pen.line([at(s, s % long ? 0.84 : 0.76), at(s, 0.93)], s % long ? 0.011 : 0.022, PAINT)
  if (roomy) for (let s = 0; s < turn; s += long) paintText(pen, `${s}`, ...at(s, 0.54), size)
  // The way that the hand has gone stays marked, so that a glance is enough.
  if (time > 0) {
    pen.g.strokeStyle = 'rgba(222,224,212,0.34)'
    pen.g.lineWidth = 0.03
    pen.g.beginPath()
    pen.g.arc(x, y, r * 0.88, Math.PI / 2, Math.PI / 2 - (time / turn) * TAU, true)
    pen.g.stroke()
  }
  pen.line([at((time ?? 0) + turn / 2, 0.16), at(time ?? 0, 0.8)], 0.026, PAINT)
  pen.disc(x, y, 0.04)
  pen.traceRing(x, y, 0.03, 0.01)
}

// The post at the landing with the bell of the ferry and the dial of its time.
const FACE = { y: 2.86, r: 0.44 }, BELL = { x: -0.42, y: 1.62 }, PULL = 0.95
const POST = piece(join(
  timber([0, -0.1], [0, FACE.y], 0.11, { seed: 52, end: 0.09, knots: 2, wear: 0.05 }),
  { solids: [rect(BELL.x - 0.05, BELL.y - 0.016, 0, BELL.y + 0.016), [[-0.03, BELL.y - 0.24], [0, BELL.y - 0.24], [BELL.x + 0.2, BELL.y], [BELL.x + 0.16, BELL.y]]] },
  strap(-0.065, BELL.y - 0.04, 0.065, BELL.y + 0.04, [[0, BELL.y]]), strap(-0.066, 0.02, 0.066, 0.12, [[0, 0.07]]),
))
const CUP = part(({ shape, line, disc }) => {
  shape([[-0.13, -0.24], [-0.1, -0.19], [-0.08, -0.08], [-0.045, -0.03], [0.045, -0.03], [0.08, -0.08], [0.1, -0.19], [0.13, -0.24]])
  shape(rect(-0.014, -0.04, 0.014, 0.01))
  disc(0, -0.262, 0.028)
  line([[-0.098, -0.2], [0.098, -0.2]], [[-0.086, -0.115], [0.086, -0.115]])
})
const swingOf = (since) => (since < 5 ? 0.42 * Math.exp(-0.9 * since) * Math.sin(9 * since) : 0)
const pulledOf = (since) => (since < 0.5 ? 0.1 * Math.sin((since / 0.5) * Math.PI) : 0)
export const bellGrip = () => ({ x: CLOCK.bell + BELL.x + 0.02, y: CLOCK.deck + PULL + 0.1 })
// `since` is how long ago the bell was rung.
export function drawBell(pen, { watch, known, q }, since) {
  pen.frame(CLOCK.bell, CLOCK.deck, 0, () => {
    drawPiece(pen, POST)
    const end = PULL - pulledOf(since)
    pen.rope([[BELL.x + 0.02, BELL.y - 0.26], [BELL.x + 0.02, end]], 0.017)
    pen.shape([[-0.02, 0], [0.02, 0], [0.026, 0.08], [0.014, 0.16], [-0.014, 0.16], [-0.026, 0.08]].map(([x, y]) => [BELL.x + 0.02 + x, end + y - 0.04]))
    pen.frame(BELL.x, BELL.y, swingOf(since), () => stamp(pen, CUP))
    drawDial(pen, 0, FACE.y, FACE.r, { time: watch ?? (known ? q.t : 0), turn: 20, long: 5, words: true })
    drawSign(pen, 0, 0, [known ? `${number(q.t, 2)} с` : '? с'], { seed: 15, size: 0.24, middle: FACE.y - FACE.r - 0.24 })
  })
}
