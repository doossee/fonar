import { CART, cartSeat, railAt } from '../../cart.js'
import { number } from '../../lessons.js'
import { BUFFER } from '../../tasks/cart.js'
import { drawShoePlate, halfOfShoePlate, ropeGrip } from '../cartpost.js'
import { CHALK } from '../chalk.js'
import { clamp } from '../ease.js'
import { FRICTION, PUSH, SPEED, at, thing } from '../lensparts.js'
import { bar } from '../light.js'
import { cartGrip, drawGondola } from '../rails.js'

// How far the gondola has come after one second and after two, counted from the post: that is what the experiment is about.
function wayAfterSeconds({ view, row, text, wide, thumbs }, { marks, every, place }, y) {
  const low = y - 0.34 * row, look = { color: PUSH, size: 0.21 }, told = []
  let free = Infinity
  for (const t of [2, 1]) {
    const way = marks[t / every]
    if (way === undefined) continue
    const words = `${t} с · ${number(way, 2)} м`, half = wide(words, look.size) / 2
    // The last mark may lie on the very edge of a narrow view, its words stay inside.
    const x = Math.min(place(way), free - half, place(way) < view.right + 0.6 ? view.right - half - 0.15 : Infinity)
    told.unshift({ t, way, words, x })
    free = x - half - 0.2
  }
  // On a small screen the buttons may leave no room under the marks, then both ways stand side by side.
  const edge = view.left + thumbs(low)
  if (thumbs(low) && told.length && free + 0.2 < edge && place(0) > view.left)
    return text(edge + 0.1, low, told.map(({ t, way }) => `за ${t} с ${number(way, 2)} м`).join(', '), { ...look, align: 'left' })
  for (const { words, x } of told) text(x, low, words, look)
}
// Before the cord only what is painted, what is measured and the setting: no result of a law. What is painted on a board is not
// written once more, and how a night has ended stands in `outcome` below.
function lens(o) {
  const { sim, p, view, row, text, strokes, arrow, wide } = o, { cart, tasks } = sim, { state, v, q, time, marks, every, braked } = cart
  const { x } = cartSeat(cart), shoe = at(o, thing(sim, 'shoe')), place = (m) => railAt(cart, m), hook = place(q.D)
  const metres = [...Array.from({ length: Math.ceil(q.D) }, (_, m) => m), q.D], named = (m) => m === q.D || (m % 3 === 0 && q.D - m > 1.2)
  const setAt = -0.46 - 0.4 * row, setting = `колодка на ${number(tasks.cart.set)} м`
  // The marks of the experiment stand in the same row as the setting, if they are far enough from it.
  const apart = every < 1 && tasks.cart.set - wide(setting, 0.24) / 2 > (marks.at(-1) ?? 0) + 0.5, marksAt = setAt - (apart ? 0 : 0.42 * row)
  strokes(metres.map((m) => [[place(m), -0.06], [place(m), named(m) ? -0.26 : -0.16]]))
  for (const m of metres) if (named(m)) text(place(m), -0.46, number(m), { size: 0.24, color: m === q.D ? PUSH : CHALK, still: true })
  // The running words of the gondola need the place under the hook.
  if (state !== 'stopped' && hook - x > 2) text(hook + 0.2, 2.95, 'крюк', { color: PUSH, size: 0.24, align: 'left' })
  text(shoe.x, setAt, setting, { color: FRICTION, size: 0.24 })
  // Beside the shoe, on the side where nobody stands. The number is on the shoe already, if the letters there are large enough.
  const side = p.x < shoe.x ? 1 : -1, painted = view.scale * CART.paint >= 11.5 ? '' : ` ${number(q.b)} м/с²`
  text(shoe.x + side * (halfOfShoePlate(view.scale) + 0.06), shoe.y + 0.02, `тормоз${painted}`, { color: FRICTION, size: 0.24, align: side > 0 ? 'left' : 'right', share: clamp(Math.abs(p.x - shoe.x) * 4 - 0.4) })
  // Only the experiment is marked: in the real ride one should watch the gondola.
  if (every < 1 && marks.length > 1) {
    o.dots(marks.map((m) => [place(m), marksAt]), 0.06, PUSH)
    wayAfterSeconds(o, { marks, every, place }, marksAt)
  }
  if (state !== 'run' && state !== 'trial') return
  // At the start it keeps clear of the board on the post.
  const clock = `${number(time)} с: ${number(v)} м/с`, board = place(CART.rope) + 0.5 * row
  text(Math.max(x, board + wide(clock, 0.3) / 2 + 0.1), 2.74 - 0.2 * (row - 1), clock, { size: 0.3 })
  const way = braked ? -1 : 1
  if (state === 'run') arrow(x + way * (CART.half + 0.12), 1.32, way * (braked ? q.b : q.a) * 0.35, 0, braked ? FRICTION : SPEED)
}
// How the machine has ended, in words. It is seen without the lens too: whoever has missed has to see by how much.
function outcome({ sim, row, text, view, thumbs }) {
  const { cart: { state, s, q }, tasks } = sim, won = tasks.cart.state === 'won'
  if (state !== 'stopped') return
  const words = s >= q.D + BUFFER ? 'проехала крюк, остановил упор' : `встала на ${number(s, won ? 2 : 1)} м, крюк на ${number(q.D)} м`
  // In the ground, where the marks of the experiment stood: over the rails it would cover the child and the hook.
  const y = -0.46 - 0.82 * row, hook = railAt(sim.cart, q.D)
  text(Math.min(hook, view.right - thumbs(y - 0.16 * row) - 0.1), y, words, { size: 0.28, color: won ? CHALK : PUSH, align: 'right' })
}
function shoeGrip(sim) {
  const { x, y } = thing(sim, 'shoe').body.translation()
  return { x, y: y + 0.25 }
}

export const look = {
  back: drawGondola,
  plates: drawShoePlate,
  casters: ({ sim, poses }) => [bar(poses.get(sim.cartBody), CART.half, CART.h)],
  lens,
  outcome,
  grips: { rope: ropeGrip, shoe: shoeGrip, pulled: cartGrip },
}
