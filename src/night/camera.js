import { clamp, during } from './look/ease.js'
import { PLACES } from './places/index.js'
import { GROUND, area } from './world.js'

// How a place wants to be seen, its `camera`:
//   whole:  { x, from, to }: between these places of the hero the picture stays on x, so that both sides of a machine can be compared.
//           It can be a list. `fits`: only in a view that is so many metres wide. `small`: the x for a phone. `left` and `right`: a machine that stands high; on a
//           wide screen the title and the buttons cover the upper left corner, and it moves out from under them as far as it stays in view
//   far:    [from, to], where the view steps back, because the machine is tall or the way of a lesson is long
//   across: [metres, least, most]: so many metres have to fit across the view there, as far as the zoom may go; `acrossFrom` is where it begins
//   chase:  (sim) => the place to look at now, or null: on a narrow screen, where a machine is never whole in view, the picture goes along with
//           what it has thrown
//   lift:   (sim, small) => so many metres the picture goes up besides, for what flies high. `small` tells that it is a phone, where the title
//           and the buttons cover much of the sky
//   level:  [from, to, (y, sim) => ..], where the picture does not follow the height y of the hero, because something low or high has to stay in view
const CAMERAS = Object.fromEntries(PLACES.map(({ id, camera }) => [id, camera]))
const WHOLE = PLACES.flatMap(({ camera: { whole = [] } }) => whole)
// So many metres before the machine the picture begins to come over to it, and so many after it the hero has it back.
const EASE = 2.5
function levelAt(sim, x, y) {
  const [from, to, level] = CAMERAS[area(sim)].level ?? [Infinity, Infinity]
  return x > from && x < to ? level(y, sim) : Math.max(y, 0)
}
// At least so many metres stand in view when nothing is far.
export const VIEW_HEIGHT = 7.6, VIEW_MIN_WIDTH = 8.5
const AHEAD = 1.4, ABOVE = 1.3
// A screen on which more metres than this fit across is wide: a tablet is not, and there is no room for words beside a machine.
export const WIDE = 12
// A screen with fewer pixels in a metre than this is a phone.
const SMALL = 60
// A machine that moves out from under the title gets smaller for it, but not below this zoom.
const BESIDE = 0.7
// The rock at the beginning of the way never fills more than this much of the view.
const ROCK = 1.6

function zoomFor(sim, x, { width, base, heading }) {
  if (sim.finished) return 0.85
  const { far, whole, across, acrossFrom = -Infinity } = CAMERAS[area(sim)], [from, to] = far ?? [Infinity, Infinity]
  if (x < from || x > to) return 1
  // On an upright phone so few metres fit across that everything would get too small.
  if (width < 700 && width / base < 10) return 0.85
  const [metres, least, most] = (x >= acrossFrom && across) || [1, 0.72, 0.72]
  const { left, right } = whole ?? {}, beside = left && width / base > WIDE ? Math.max(BESIDE, (width - heading) / (base * (right - left))) : Infinity
  return clamp(Math.min(width / (base * metres), beside), least, most)
}
// `half` is half of the width of the view in metres, `look` tells how far the view has turned to where the hero faces.
function placeFor(sim, { x, y, look }, half, { width, base, heading }) {
  const small = base < SMALL
  const middle = ({ x: usual, small: own = usual, left, right }) => { const x = small ? own : usual; return left && width / base > WIDE ? Math.max(right - half, Math.min(x, left + half - (heading / width) * 2 * half)) : x }
  const along = Math.max(x + look * AHEAD, GROUND[0].x0 + half - ROCK)
  const framed = WHOLE.filter(({ fits = 0 }) => 2 * half >= fits).reduce((at, whole) =>
    at + during(x, whole.from - EASE, whole.to + EASE, EASE) * (clamp(middle(whole), x - half + 1.6, x + half - 1.6) - along), along)
  const thrown = 2 * half < WIDE ? CAMERAS[area(sim)].chase?.(sim) ?? null : null
  return { x: sim.finished ? x + 2.4 : thrown ?? framed, y: levelAt(sim, x, y) + ABOVE + (CAMERAS[area(sim)].lift?.(sim, small) ?? 0) }
}

// Follows a goal like a weight on a damped spring: it neither sets off nor stops with a jerk and never swings past.
function glide(part, goal, rate, dt) {
  const off = part.at - goal, push = (part.speed + rate * off) * dt, fade = Math.exp(-rate * dt)
  part.at = goal + (off + push) * fade
  part.speed = (part.speed - rate * push) * fade
}

export function createCamera() {
  const x = { at: 0, speed: 0 }, y = { at: 0, speed: 0 }, zoom = { at: 1, speed: 0 }
  let floor = 0, look = 1
  const halfOf = ({ width, base }) => width / (base * zoom.at) / 2
  return {
    // `base` is the number of pixels in a metre when nothing is far.
    begin(sim, screen) {
      const p = sim.player.translation()
      floor = p.y
      look = sim.face
      Object.assign(zoom, { at: zoomFor(sim, p.x, screen), speed: 0 })
      const place = placeFor(sim, { ...p, look }, halfOf(screen), screen)
      Object.assign(x, { at: place.x, speed: 0 })
      Object.assign(y, { at: place.y, speed: 0 })
    },
    // Moves softly after the hero, who is drawn at `p`. In a jump it stays at the height from which the hero has jumped.
    follow(sim, p, screen, dt) {
      if (sim.grounded || p.y < floor) floor = p.y
      glide(zoom, zoomFor(sim, p.x, screen), 3.2, dt)
      // It turns after the hero with a delay: a short step the other way must not jerk the picture.
      look += (sim.face - look) * (1 - Math.exp(-5 * dt))
      const goal = placeFor(sim, { x: p.x, y: floor, look }, halfOf(screen), screen)
      glide(x, goal.x, 5.2, dt)
      glide(y, goal.y, 5.2, dt)
      return { x: x.at, y: y.at, zoom: zoom.at }
    },
  }
}
