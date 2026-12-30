import { TAU } from '../units.js'
import { STAR } from '../star.js'
import { smooth } from './ease.js'
import { random } from './parts.js'

// Dust in the light of the star, seen from its middle. Air holds dust back, so it sinks as fast as it is pulled: r² · r' = -SINK.
// That gives the way in, r³ = r0³ - 3 · SINK · t, and a little turn at the beginning winds it round the star.
const SINK = 0.6, WIND = 1.35, GONE = STAR.size
const next = random(5521)
const FALLING = Array.from({ length: 24 }, () => {
  const r0 = 1.5 + next() * 2
  return { r0, whole: (r0 ** 3 - GONE ** 3) / 3 / SINK, phase: next(), a0: next() * TAU, w: 0.006 + next() ** 2 * 0.012 }
})
// The rest hangs in the mist, goes slowly round and never settles.
const HANGING = Array.from({ length: 44 }, () => ({ r: 0.95 + next() * 4, a0: next() * TAU, phase: next() * TAU, turn: 0.5 + next(), w: 0.007 + next() ** 2 * 0.011 }))

const fallen = ({ r0, a0, whole }, t, round) => {
  const r = Math.cbrt(Math.max(GONE ** 3, r0 ** 3 - 3 * SINK * Math.min(t, whole))), a = a0 + round * 2.4 + WIND * (r0 - r)
  return [Math.cos(a) * r, Math.sin(a) * r, r]
}
// `shadow` is the child who stands in the light: nothing behind them shines.
export function drawDust(g, time, { x, y }) {
  const from = Math.hypot(x, y), dark = (u, v, r) => r > from && (u * x + v * y) / r / from > 1 - 0.045 / from
  g.lineCap = 'round'
  g.strokeStyle = '#f7faf9'
  const speck = (alpha, w, [u, v], [u2, v2]) => {
    g.globalAlpha = alpha
    g.lineWidth = w
    g.beginPath()
    g.moveTo(u, v)
    g.lineTo(u2, v2)
    g.stroke()
  }
  for (const mote of FALLING) {
    const at = time / mote.whole + mote.phase, round = Math.floor(at), t = (at - round) * mote.whole, here = fallen(mote, t, round)
    if (!dark(...here)) speck(smooth(t / 2.5) * smooth((here[2] - GONE) / 0.12) * 0.95, mote.w, fallen(mote, t - 0.03, round), here)
  }
  for (const { r, a0, phase, turn, w } of HANGING) {
    const a = a0 + (time * 0.11) / r ** 1.5, far = r + Math.sin(time * 0.17 + phase) * 0.12, u = Math.cos(a) * far, v = Math.sin(a) * far + Math.sin(time * 0.23 + phase) * 0.08
    if (!dark(u, v, r)) speck(Math.max(0, 1 - r / 5.2) * (0.25 + 0.75 * Math.sin(time * turn + phase) ** 2), w, [u, v], [u + 0.001, v])
  }
  g.globalAlpha = 1
  g.lineCap = 'butt'
}
