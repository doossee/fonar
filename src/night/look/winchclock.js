import { number } from '../lessons.js'
import { TAU } from '../units.js'
import { drawPiece, join, piece, strap } from './joinery.js'
import { arc, rect, ring } from './shapes.js'
import { PAINT, drawSign } from './sign.js'
import { TOP } from './winchshaft.js'

// The clock over the bank. Its hand goes round in `ROUND` seconds; the one notch on the dial is where the hammer is let go.
const ROUND = 4, X = 1.98, Y = 5.62, R = 0.62, BELL = Y + R + 0.3
const HANGER = piece(join(
  { solids: [rect(X - 0.4, Y + 0.3, X - 0.355, TOP + 0.02), rect(X + 0.355, Y + 0.3, X + 0.4, TOP + 0.02)] },
  ...[-1, 1].map((side) => strap(X + side * 0.378 - 0.04, TOP - 0.02, X + side * 0.378 + 0.04, TOP + 0.14, [[X + side * 0.378, TOP + 0.05]])),
  { solids: [ring(X, Y, R, 40)], lines: [ring(X, Y, R - 0.035, 40), ring(X, Y, R - 0.06, 40)], bolts: [0.4, 1.17, 1.97, 2.74, 3.54, 4.31, 5.1, 5.88].map((a) => [X + Math.cos(a) * (R - 0.017), Y + Math.sin(a) * (R - 0.017)]) },
))
const BELLS = piece(join(
  { solids: [[[X - 0.17, BELL - 0.1], [X + 0.17, BELL - 0.1], [X + 0.135, BELL - 0.04], [X + 0.1, BELL + 0.08], [X + 0.045, BELL + 0.13], [X - 0.045, BELL + 0.13], [X - 0.1, BELL + 0.08], [X - 0.135, BELL - 0.04]]], lines: [[[X - 0.14, BELL - 0.065], [X + 0.14, BELL - 0.065]], arc(X, BELL - 0.02, 0.07, 0.9, 2.2, 5)] },
  { solids: [rect(X - 0.42, BELL + 0.12, X + 0.42, BELL + 0.155)] },
))
const on = (part, r) => [X + Math.sin(part * TAU) * r, Y + Math.cos(part * TAU) * r]
// `time` is how long the winch has been running, `since` how long ago the clock has struck, below zero before.
export function drawClock(pen, T, time, since) {
  drawPiece(pen, HANGER)
  const ringing = since >= 0 ? Math.exp(-since * 3) * Math.sin(since * 30) * 0.12 : 0
  pen.frame(X, BELL + 0.13, ringing, () => pen.frame(-X, -BELL - 0.13, 0, () => drawPiece(pen, BELLS)))
  // The hammer waits drawn back and stands at the bell after the stroke.
  const back = since < 0 ? 0.55 : 0.55 * (1 - Math.min(1, since / 0.05))
  pen.frame(X + 0.36, BELL - 0.22, -back, () => {
    pen.line([[0, 0], [-0.1, 0.17]], 0.022)
    pen.disc(-0.115, 0.185, 0.042)
  })
  const seconds = Array.from({ length: ROUND * 2 }, (_, i) => i / (ROUND * 2))
  for (const part of seconds) pen.line([on(part, R - 0.09), on(part, R - (part * ROUND) % 1 ? R - 0.13 : R - 0.17)], part ? 0.012 : 0.03, PAINT)
  // The notch is a wedge that points at the way of the hand.
  const at = T / ROUND, g = pen.g
  g.fillStyle = PAINT
  g.beginPath()
  for (const [part, r] of [[at - 0.021, R - 0.075], [at + 0.021, R - 0.075], [at, R - 0.24]]) g.lineTo(...on(part, r))
  g.fill()
  const now = Math.min(time, T) / ROUND
  pen.line([on(now + 0.5, 0.1), on(now, R - 0.25)], 0.036, PAINT)
  pen.disc(X, Y, 0.05)
  pen.traceRing(X, Y, 0.026)
  drawSign(pen, X, Y - R - 0.04, ['удар через', `${number(T)} с`], { seed: 27, size: 0.21 })
}
export const CLOCK = { x: X, y: Y, r: R }
