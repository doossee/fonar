import { number } from '../lessons.js'
import { CHALK } from './chalk.js'

// What the lenses of the places share: the colours, the measures of the arrows and some notes in chalk. The pieces that a lens draws
// with come from slate.js.
export const PUSH = '#ffd27a', FRICTION = '#ff9f6b', WEIGHT = '#8cc6ff', SPEED = '#9ff0b4'
// Metres of an arrow for one newton, and for one metre per second in a flight.
export const FORCE_SCALE = 0.6 / 300, FLIGHT_SCALE = 0.17
const signed = (v) => `${v > 0 ? '+' : ''}${number(v)}`
export const thing = (sim, id) => sim.things.find((t) => t.id === id)
export const at = ({ poses }, { body }) => poses.get(body)

export function beltSpeeds({ p, view, row, seen, wide, thumbs, text, arrow }, list) {
  for (const b of list) {
    const x = Math.max(b.x0 + 1.4, Math.min(b.x1 - 1.4, p.x)), v = b.speed, moving = Math.abs(v) > 0.05
    const words = moving ? `лента ${signed(v)} м/с` : 'лента стоит', aside = thumbs(b.top - 0.93)
    // The words of a belt that leaves the view must not run into the words of the next one.
    const room = Math.min(b.x1, view.right - aside) - Math.max(b.x0, view.left + aside)
    if (room >= Math.min(wide(words, 0.26), b.x1 - b.x0)) text(x, b.top - 0.8, words, { color: moving ? SPEED : CHALK, size: 0.26 })
    if (moving && seen(x)) arrow(x - v * 0.25, b.top - 0.8 - 0.32 * row, v * 0.5, 0, SPEED)
  }
}
export const inLantern = ({ sim, p, text }, y) =>
  sim.lantern?.kind === 'speed' && text(p.x, y, `в фонаре ${signed(sim.lantern.amount)} м/с`, { color: SPEED, size: 0.26 })
// Marks that were left after equal times, and the metres between them.
export function secondMarks({ row, text, strokes, dots }, places, y) {
  if (!places.length) return
  const gaps = places.slice(1).map((x, i) => [places[i], x])
  strokes(gaps.filter(([a, b]) => Math.abs(b - a) > 0.25).map(([a, b]) => [[a + 0.1, y], [b - 0.1, y]]), PUSH, 0.016)
  dots(places.map((x) => [x, y]), 0.06, PUSH)
  for (const [a, b] of gaps) if (b - a > 0.6) text((a + b) / 2, y - 0.24 * row, `${number(b - a)} м`, { color: PUSH, size: 0.21 })
}
