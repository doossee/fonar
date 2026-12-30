import { area, GATE2, GROUND, LEVER } from './world.js'
import { clamp, during } from './look/ease.js'
import { SLOPE } from './slope.js'
import { SWING } from './swing.js'
import { THROW } from './throw.js'
import { WAGONS } from './wagons.js'
import { WHEEL } from './wheel.js'
import { STAR } from './star.js'
import { DRUM } from './drum.js'

// From `from` to `to` the picture stays on the whole machine, so that both its sides can be compared.
const WHOLE = {
  push: { x: 51.9, from: 47, to: WAGONS.ownX + WAGONS.toGate - 0.2 }, throw: { x: THROW.edge - 1, from: 73.6, to: THROW.bank - 2.4 },
  slope: { x: SLOPE.topX - 1.9, from: 90, to: SLOPE.liftX + 1 }, swing: { x: SWING.x - 0.6, from: SWING.x - 6.7, to: SWING.x + 2.6 },
  wheel: { x: WHEEL.x - 0.1, from: WHEEL.shifter - 2.4, to: WHEEL.x + WHEEL.wall + 0.2, left: WHEEL.x - WHEEL.r - 0.25, right: WHEEL.x + WHEEL.wall + 1.4 },
  star: { x: STAR.x, from: STAR.x - 7, to: STAR.x + 5.2, left: STAR.x - STAR.bank - 0.85, right: STAR.x + STAR.bank + 0.25 },
  drum: { x: DRUM.x + 0.4, from: DRUM.lever - 0.4, to: DRUM.x + 3.6 },
  lever: { x: LEVER.x, from: LEVER.x - 4, to: GATE2.x - 2 },
}
// So many metres before the machine the picture begins to come over to it, and so many after it the hero has it back.
const EASE = 2.5
// Where the view steps back, because the machine is tall or the way of a lesson is long.
const FAR = {
  belts: [-66, Infinity], cart: [-Infinity, Infinity], forest: [-Infinity, -12], weight: [26.5, Infinity], push: [37, Infinity],
  throw: [-Infinity, Infinity], slope: [-Infinity, 101], swing: [WHOLE.swing.from, Infinity], wheel: [-Infinity, WHOLE.wheel.to + 1],
  star: [-Infinity, Infinity], drum: [-Infinity, DRUM.x + 6], lever: [-Infinity, Infinity],
}
const DRUM_LEVEL = 1.5
// Where the picture does not follow the height `y` of the hero, because the distances under a track, a bucket down in a pit, the
// top of a wheel or a way through the deep have to stay in view.
const LEVEL = {
  push: [37, Infinity, (y) => Math.min(y, WAGONS.top + 0.6)], throw: [72, Infinity, () => 0.55],
  swing: [WHOLE.swing.from, Infinity, (y) => Math.min(y, 2.1)], wheel: [-Infinity, WHOLE.wheel.to, () => 2.9],
  star: [WHOLE.star.from, Infinity, () => -0.07], drum: [-Infinity, WHOLE.drum.to, () => DRUM_LEVEL],
}
function levelAt(name, x, y) {
  const [from, to, level] = LEVEL[name] ?? [Infinity, Infinity]
  return x > from && x < to ? level(y) : Math.max(y, 0)
}
const AHEAD = 1.4, ABOVE = 1.3
// From where to where the last pole of the star goes, with the glow of its ring.
const POLE = [STAR.x + STAR.far - 0.9, STAR.x + STAR.far + 0.75]
// The middle of the picture that stays on the drum, when half of it is so many metres wide. The pole at its left edge is whole in
// it or not in it at all.
export function drumView(half) {
  const [from, to] = POLE, { x } = WHOLE.drum, left = x - half
  return { x: left <= from || left >= to ? x : left - from < to - left ? from + half : to + half, y: DRUM_LEVEL + ABOVE }
}
// A screen on which more metres than this fit across is wide: a tablet is not, and there is no room for words beside a machine.
export const WIDE = 12
// On a wide screen the title of the task and the buttons under it cover the upper left corner. A machine that stands high there,
// from its `left` to its `right`, moves out from under them, as far as it stays in view, and gets smaller for it, but not below
// this zoom.
const BESIDE = 0.7
// So many metres have to fit across the view, as far as the picture may get smaller and larger for them: the track from the bell
// to the gate, the belts and the bucket, the slope and the words beside the lift, the pit of the swing with both its edges, the
// whole wheel, both poles by the star, the drum with the lever and the bough.
const ACROSS = {
  push: [20.6, 0.4, 0.72], throw: [21, 0.64, 0.69], slope: [17.6, 0.69, 0.72], swing: [12.5, 0.5, 1], wheel: [14.4, 0.5, 0.86],
  star: [15.6, 0.5, 0.82], drum: [14.4, 0.5, 0.86],
}
// The rock at the beginning of the way never fills more than this much of the view.
const ROCK = 1.6

function zoomFor(sim, x, { width, base, heading }) {
  if (sim.finished) return 0.85
  const name = area(sim), [from, to] = FAR[name] ?? [Infinity, Infinity]
  if (x < from || x > to) return 1
  // On an upright phone so few metres fit across that everything would get too small.
  if (width < 700 && width / base < 10) return 0.85
  const atMachine = name !== 'push' || x >= WHOLE.push.from, [metres, least, most] = (atMachine && ACROSS[name]) || [1, 0.72, 0.72]
  const { left, right } = WHOLE[name] ?? {}, beside = left && width / base > WIDE ? Math.max(BESIDE, (width - heading) / (base * (right - left))) : Infinity
  return clamp(Math.min(width / (base * metres), beside), least, most)
}
// `half` is half of the width of the view in metres, `look` tells how far the view has turned to where the hero faces.
function placeFor(sim, { x, y, look }, half, { width, base, heading }) {
  const middle = ({ x, left, right }) =>
    x === WHOLE.drum.x ? drumView(half).x : left && width / base > WIDE ? Math.max(right - half, Math.min(x, left + half - (heading / width) * 2 * half)) : x
  const along = Math.max(x + look * AHEAD, GROUND[0].x0 + half - ROCK)
  const framed = Object.values(WHOLE).reduce((at, whole) =>
    at + during(x, whole.from - EASE, whole.to + EASE, EASE) * (clamp(middle(whole), x - half + 1.6, x + half - 1.6) - along), along)
  return { x: sim.finished ? x + 2.4 : framed, y: levelAt(area(sim), x, y) + ABOVE }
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
