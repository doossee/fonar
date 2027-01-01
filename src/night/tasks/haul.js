import { G } from '../units.js'
import { ironDial } from './irons.js'

// A winch pulls a wagon from rest with an even force against friction. At the stroke of a clock a hook falls, and the wagon has
// to be under it. The numbers of a night: `F` the pull in newtons, `d` metres to the hook, `T` seconds to the stroke, `mu` the
// coefficient of friction.
const METRE = { m: 1 }, PER_SECOND_SQUARED = { m: 1, s: -2 }, KILOGRAM = { kg: 1 }
// The hook takes a wagon that is so near to it, in metres.
export const REACH = 0.2
// The soft buffer stands so far behind the hook.
export const BUFFER = 2.5
// The wagon alone, and with the child on it.
export const WAGON = 45, LOADED = 80
const TAUGHT_G = 9.8
// Metres per second that the picture bears: at the hook, and at the buffer if no iron lies on the wagon.
const FASTEST = 6.5, WILDEST = 9.5
const speeding = ({ F, mu }, set) => Math.max(0, F / (LOADED + set) - mu * G)

export const haul = {
  id: 'haul',
  sizes: { F: [80, 1000], mu: [0.01, 0.5] },
  draw: (r) => {
    const d = r.from(9, 14, 0.5), T = r.from(3, 6, 0.2), mu = r.from(0.04, 0.2, 0.01)
    return { d, T, mu, F: Math.round((LOADED + r.from(20, 120, 2)) * ((2 * d) / T ** 2 + mu * TAUGHT_G)) }
  },
  allowed: (q) => (2 * q.d) / q.T <= FASTEST && Math.sqrt(2 * speeding(q, 0) * (q.d + BUFFER)) <= WILDEST,
  first: [
    [99, 9, 6, 0.05], [170, 9, 5, 0.1], [249, 9, 3, 0.05], [178, 10, 5, 0.1], [129, 10, 5, 0.05], [209, 11.5, 5, 0.1], [296, 9, 6, 0.1],
    [242, 9, 5, 0.05], [150, 9.5, 5, 0.05], [274, 11, 5, 0.05], [252, 14, 5, 0.1], [261, 12, 5, 0.05], [348, 9.5, 5, 0.1], [364, 10.5, 5, 0.2],
    [282, 11.5, 5, 0.05], [330, 13, 5, 0.2], [282, 11, 5, 0.15], [306, 13.5, 5, 0.15], [370, 9, 3, 0.1], [200, 12.5, 5, 0.05], [230, 12.5, 5, 0.1],
    [210, 12, 5, 0.1], [200, 10.5, 5, 0.1], [290, 11, 5, 0.1], [293, 12, 4, 0.1], [160, 10.5, 5, 0.05], [259, 12, 4, 0.05], [280, 13.5, 6, 0.1],
    [161, 13.5, 6, 0.05], [300, 9, 6, 0.2], [100, 9, 6, 0.04], [370, 10, 5, 0.2], [420, 9, 3, 0.2], [300, 10, 5, 0.15], [260, 9, 6, 0.15],
    [409, 9, 3, 0.15], [320, 12.5, 5, 0.2], [351, 12.5, 5, 0.15], [255, 13.5, 6, 0.09], [205, 11.5, 5, 0.04], [450, 9, 5, 0.2], [330, 10, 4, 0.1],
    [240, 10, 4, 0.05], [310, 9.5, 5, 0.2], [190, 13, 5, 0.05], [360, 12, 4, 0.2], [180, 14, 5, 0.05], [300, 11.5, 5, 0.2],
  ].map(([F, d, T, mu]) => ({ F, d, T, mu })),
  example: { d: 12, T: 4, mu: 0.1, F: 372 },
  dial: ironDial,
  given: [
    { key: 'F', name: 'тяга лебёдки', digits: 0, unit: { kg: 1, m: 1, s: -2 }, how: 'painted' },
    { key: 'd', name: 'путь до крюка', unit: METRE, how: 'painted' },
    { key: 'T', name: 'время до удара', unit: { s: 1 }, how: 'painted' },
    { key: 'mu', name: 'коэффициент трения', digits: 2, unit: {}, how: 'painted' },
    { key: 'M', name: 'вагонетка с тобой', unit: KILOGRAM, how: 'constant', of: () => LOADED },
    { key: 'g', name: 'ускорение падения g', unit: PER_SECOND_SQUARED, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ F, d, T, mu }, round) => {
    const a = round((2 * d) / T ** 2), friction = round(mu * TAUGHT_G), both = round(a + friction), mass = round(F / both)
    return [
      { name: 'нужное ускорение', sum: '2 × {d} : ({T})²', value: a, unit: PER_SECOND_SQUARED },
      { name: 'на трение каждому кг', sum: '{mu} × {g}', value: friction, unit: PER_SECOND_SQUARED },
      { name: 'всего каждому кг', sum: '{1} + {2}', value: both, unit: PER_SECOND_SQUARED },
      { name: 'вся масса', sum: '{F} : {3}', value: mass, unit: KILOGRAM },
      { name: 'масса гирь', sum: '{4} − {M}', value: round(mass - LOADED), unit: KILOGRAM, answer: true },
    ]
  },
  // `law` is where the wagon would be at the stroke if nothing stood behind the hook, `at` where it is. `a` is 0 if friction holds it.
  outcome: (q, set) => {
    const a = speeding(q, set), law = (a * q.T ** 2) / 2, buffer = law > q.d + BUFFER
    return { a, law, at: Math.min(law, q.d + BUFFER), buffer }
  },
  wins: ({ d }, { law }) => Math.abs(law - d) <= REACH + 1e-9,
  wrong: {
    frictionForgotten: ({ F, d, T }) => F / ((2 * d) / T ** 2) - LOADED,
    wagonForgotten: ({ F, d, T, mu }) => F / ((2 * d) / T ** 2 + mu * TAUGHT_G),
    noTwo: ({ F, d, T, mu }) => F / (d / T ** 2 + mu * TAUGHT_G) - LOADED,
    noSquare: ({ F, d, T, mu }) => F / ((2 * d) / T + mu * TAUGHT_G) - LOADED,
    coefficientForForce: ({ F, d, T, mu }) => F / ((2 * d) / T ** 2 + mu) - LOADED,
    frictionSubtracted: ({ F, d, T, mu }) => F / Math.max(0.01, (2 * d) / T ** 2 - mu * TAUGHT_G) - LOADED,
    weightForMass: ({ F }) => F / TAUGHT_G,
  },
}
