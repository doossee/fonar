import { G } from '../units.js'

// A pebble goes round a star in a circle. The player goes half round the same star, farther out, from one pole to the other, and gets
// the speed for it by sliding down the pole.
// The numbers of a night: `r` metres from the star to the pebble, `R` to the poles, `t` seconds for five rounds of the pebble.
const METRE = { m: 1 }, SECOND = { s: 1 }, PER_SECOND_SQUARED = { m: 1, s: -2 }
const TAUGHT_G = 9.8, FAR = 4
export const ROUNDS = 5
// So far to the side the hands still catch the pole, in metres.
export const REACH = 0.2
// How strong the star is: at a distance of d metres it pulls with `strengthOf(q)` : d² m/s².
export const strengthOf = ({ r, t }) => (4 * Math.PI ** 2 * r ** 3 * ROUNDS ** 2) / t ** 2
const rightHeight = (q) => strengthOf(q) / q.R / 2 / G
// Whoever comes back so near to the star has fallen into it on the way, and so far from it the wall of the pit stands.
const BURNS = 0.77, WALL = 4.68
// The least and the greatest way of sliding that the pole has room for.
const LOW = 0.4, HIGH = 2.4

export const star = {
  id: 'star',
  draw: (r) => ({ r: r.from(1.4, 2.6, 0.1), R: FAR, t: r.from(5.5, 14, 0.1) }),
  allowed: (q) => rightHeight(q) >= LOW && rightHeight(q) <= HIGH,
  first: [
    [2, 10], [2, 7], [2, 8], [2, 9], [2, 12], [2, 11], [2, 7.5], [2, 9.5], [2, 6.5], [2, 11.5], [2, 12.5], [2, 10.5], [2, 13.5],
    [2.5, 10], [2, 9.4], [2, 9.1], [1.6, 8], [2, 9.8], [2, 8.7], [1.6, 6], [1.6, 7], [1.6, 9], [1.6, 5.5], [1.6, 7.5],
    [1.6, 11], [2.5, 13], [1.6, 9.5], [2.5, 11], [2.5, 9.5], [2.5, 14], [1.6, 6.5], [1.6, 8.5], [1.6, 10.5], [2.5, 13.5],
    [2.5, 11.5], [2.5, 12.5], [2.5, 10.5], [1.6, 6.3], [1.6, 8.8], [1.6, 7.3], [1.6, 5.9], [1.6, 9.4], [1.6, 8.2], [2.5, 9.8],
    [2.5, 9.4], [2.5, 9.9], [2.5, 9.7], [2.5, 9.2],
  ].map(([r, t]) => ({ r, R: FAR, t })),
  example: { r: 2, R: 6, t: 7 },
  dial: { tool: 'crank', from: 0.3, to: () => 2.6, step: 0.02, unit: METRE },
  given: [
    { key: 'r', name: 'от звезды до камешка', unit: METRE, how: 'painted' },
    { key: 't', name: 'пять кругов камешка', unknown: 'ещё не измерены', unit: SECOND, how: 'measured' },
    { key: 'R', name: 'от звезды до шеста', unit: METRE, how: 'painted' },
    { key: 'g', name: 'ускорение падения g', unit: PER_SECOND_SQUARED, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ r, R, t }, round) => {
    const once = round(t / ROUNDS), speed = round((2 * Math.PI * r) / once), near = round(speed ** 2 / r)
    const times = round(R / r), far = round(near / times ** 2), own = round(Math.sqrt(far * R))
    return [
      { name: 'один круг камешка', sum: '{t} : 5', value: once, unit: SECOND },
      { name: 'скорость камешка', sum: '2 × π × {r} : {1}', value: speed, unit: { m: 1, s: -1 } },
      { name: 'притяжение у камешка', sum: '({2})² : {r}', value: near, unit: PER_SECOND_SQUARED },
      { name: 'во сколько раз шест дальше', sum: '{R} : {r}', value: times, unit: {} },
      { name: 'притяжение у шеста', sum: '{3} : {4}²', value: far, unit: PER_SECOND_SQUARED },
      { name: 'твоя скорость', sum: '√({5} × {R})', value: own, unit: { m: 1, s: -1 } },
      { name: 'высота ступеньки', sum: '({6})² : (2 × {g})', value: round(own ** 2 / (2 * TAUGHT_G)), unit: METRE, answer: true },
    ]
  },
  // Below the ring only the star pulls. Whoever starts straight down beside it crosses its level again on the other side, `at` metres
  // from it, or never comes back: then `at` is Infinity. `v` is the speed at the ring. `why` tells how the flight ends: it `burns` in the
  // star, passes too `near`, the hands have `caught` the pole, or it goes by too `far` or into the `wall`.
  outcome: (q, set) => {
    const share = set / rightHeight(q), at = share < 2 ? (q.R * share) / (2 - share) : Infinity
    const why = at < BURNS ? 'burns' : at < q.R - REACH - 1e-9 ? 'near' : at <= q.R + REACH + 1e-9 ? 'caught' : at < WALL ? 'far' : 'wall'
    return { at, v: Math.sqrt(2 * G * set), why }
  },
  wins: (q, { why }) => why === 'caught',
  wrong: {
    twiceAsFarHalfThePull: (q) => strengthOf(q) / q.r / 2 / G,
    samePull: (q) => (strengthOf(q) * q.R) / q.r ** 2 / 2 / G,
    noTwo: (q) => 2 * rightHeight(q),
    distanceBetween: (q) => (strengthOf(q) * q.R) / (q.R - q.r) ** 2 / 2 / G,
    pullAsHeight: (q) => strengthOf(q) / q.R ** 2,
  },
}
