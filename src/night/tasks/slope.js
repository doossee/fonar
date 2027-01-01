import { G } from '../units.js'

// A cart rolls down a slope and draws a cabin up by a rope. The foot of the slope is moved along the floor.
// The numbers of a night: `M` kilograms of the loaded cart, `m` of the cabin with whoever stands in it, `H` metres from the floor to
// the upper end of the slope.
const METRE = { m: 1 }, KILOGRAM = { kg: 1 }
// The cabin rises as far on every night, whatever the slope is like.
export const RISE = 3
// The stop at the top bears an arrival up to this speed, in m/s.
export const SOFT = 0.8
// Nobody likes to watch the right cabin creep up for longer, in seconds.
const LONGEST = 13
const STEP = 0.2, FROM = 2
const lengthFor = ({ H }, foot) => Math.hypot(H, foot)
// The acceleration of the cabin, from the force with which the cart pulls more than gravity pulls the cabin.
const gain = (q, foot) => (((q.M * q.H) / lengthFor(q, foot) - q.m) * G) / (q.M + q.m)
export const timeFor = (acceleration) => Math.sqrt((2 * RISE) / acceleration)
const balance = ({ M, m, H }) => Math.sqrt(Math.max(0, ((M * H) / m) ** 2 - H ** 2))

export const slope = {
  id: 'slope',
  draw: (r) => ({ M: r.from(60, 180, 5), m: r.from(40, 75, 1), H: r.from(3, 5, 0.1) }),
  allowed: (q) => {
    const acceleration = gain(q, FROM + STEP * Math.floor((balance(q) - FROM) / STEP + 1e-6))
    return acceleration > 0 && timeFor(acceleration) <= LONGEST
  },
  first: [
    [70, 56, 3.6], [90, 72, 3.6], [75, 60, 3.6], [60, 48, 3.6], [140, 60, 3], [70, 40, 4], [70, 50, 5], [60, 50, 5],
    [80, 64, 4.4], [90, 72, 4.4], [70, 56, 4.4], [175, 75, 3], [105, 45, 3], [105, 60, 4], [80, 70, 4.2], [105, 75, 5],
    [70, 50, 3], [80, 66, 3.3], [80, 45, 3.6], [90, 60, 4.8], [80, 60, 4.5], [80, 60, 3.3], [90, 60, 4.4], [60, 40, 4.4],
    [60, 50, 3.5], [70, 60, 4.2], [60, 40, 4.8], [60, 50, 4.5], [75, 66, 4.4], [90, 60, 5], [80, 50, 3], [70, 50, 4],
    [90, 50, 4], [60, 40, 5], [130, 70, 4.2], [90, 66, 3.3], [100, 66, 3.3], [70, 45, 4.5], [90, 68, 3.4], [80, 46, 4.6],
    [100, 62, 3.1], [60, 48, 4.2], [65, 40, 3.2], [90, 74, 3.7], [60, 45, 4.5], [60, 44, 4.4], [65, 40, 4.8], [70, 56, 3.4],
  ].map(([M, m, H]) => ({ M, m, H })),
  example: { M: 150, m: 60, H: 2 },
  sizes: { M: [20, 300] },
  round: 'down',
  dial: { tool: 'rail', from: FROM, to: () => 6.6, step: STEP, unit: METRE },
  given: [
    { key: 'M', name: 'вагонетка', unit: KILOGRAM, how: 'painted' },
    { key: 'm', name: 'кабина с тобой', unit: KILOGRAM, how: 'painted' },
    { key: 'H', name: 'высота склона', unit: METRE, how: 'painted' },
  ],
  method: ({ M, m, H }, round) => {
    const length = round((M * H) / m), square = round(length ** 2 - H ** 2)
    return [
      { name: 'длина для равновесия', sum: '{M} × {H} : {m}', value: length, unit: METRE },
      { name: 'под корнем', sum: '({1})² − ({H})²', value: square, unit: { m: 2 } },
      { name: 'место башмака', sum: '√({2})', value: round(Math.sqrt(Math.max(0, square))), unit: METRE, answer: true },
    ]
  },
  // `pull` is the mass of a hanging weight that would pull like the cart, `hit` the speed at the top, null if the cabin stays below.
  outcome: (q, set) => {
    const length = lengthFor(q, set), acceleration = gain(q, set)
    return { length, pull: (q.M * q.H) / length, acceleration, hit: acceleration > 0 ? Math.sqrt(2 * acceleration * RISE) : null }
  },
  wins: (q, { hit }) => hit !== null && hit <= SOFT + 1e-9,
  wrong: {
    lengthAsFoot: ({ M, m, H }) => (M * H) / m,
    steepest: () => FROM,
    lengthMinusHeight: ({ M, m, H }) => (M * H) / m - H,
    addedSquares: ({ M, m, H }) => Math.hypot((M * H) / m, H),
    upsideDown: ({ M, m, H }) => (m * H) / M,
  },
}
