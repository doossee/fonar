import { ironDial } from './irons.js'

// A drum with the child on it falls on springs, comes up first and meets the child from below. The blow is elastic.
// The numbers of a night: `h` metres to fall, `own` the drum's mass in kg. Irons hang under the drum.
const METRE = { m: 1 }, KILOGRAM = { kg: 1 }
export const CHILD = 35
// So high above the place of the blow the child's feet have to come.
export const BOUGH = 4
// The hands take the bough if the feet are so near to that height at the top of the flight, in metres.
export const REACH = 0.03
// The child's speed after the blow: so many times that of the fall. A drum lighter than a third of the child does not throw it up.
const timesOf = (mass) => (3 * mass - CHILD) / (mass + CHILD)
const massFor = (times) => (CHILD * (1 + times)) / (3 - times)

export const drum = {
  id: 'drum',
  // The whole mass is drawn and the fall follows from it. Were the fall drawn evenly, most nights would lie where the mass is very
  // nearly a constant divided by the fall, and nobody would need the momentum.
  draw: (r) => ({ h: +(BOUGH / timesOf(r.from(75, 176, 1)) ** 2).toFixed(2), own: r.from(20, 50, 1) }),
  first: [
    [0.81, 48], [0.81, 46], [0.81, 50], [0.81, 36], [0.81, 42], [0.81, 24], [0.81, 28], [0.8, 39], [0.8, 33], [0.8, 31],
    [0.8, 41], [0.8, 37], [0.8, 47], [0.8, 27], [0.9, 45], [0.9, 29], [0.9, 23], [0.9, 49], [0.9, 31], [0.9, 33],
    [0.9, 21], [1.2, 46], [1.2, 20], [0.92, 49], [0.92, 25], [0.86, 44], [0.93, 27], [0.96, 50], [0.76, 44], [0.86, 22],
    [0.92, 43], [0.86, 34], [0.76, 38], [0.94, 32], [0.93, 25], [0.86, 48], [0.77, 41], [1.2, 50], [0.93, 45], [0.84, 23],
    [0.84, 31], [1.2, 30], [0.76, 39], [1.2, 34], [0.96, 24], [0.96, 48], [0.76, 37], [0.84, 33],
  ].map(([h, own]) => ({ h, own })),
  example: { h: 2.04, own: 32.5 },
  dial: ironDial,
  given: [
    { key: 'h', name: 'высота падения', unit: METRE, how: 'painted', digits: 2 },
    { key: 'H', name: 'высота ветки', unit: METRE, how: 'constant', of: () => BOUGH },
    { key: 'own', name: 'барабан без гирь', unit: KILOGRAM, how: 'painted' },
    { key: 'child', name: 'твоя масса', unit: KILOGRAM, how: 'constant', of: () => CHILD },
  ],
  method: ({ h, own }, round) => {
    const higher = round(BOUGH / h), faster = round(Math.sqrt(higher)), gained = round(CHILD * (1 + faster)), lost = round(3 - faster), mass = round(gained / lost)
    return [
      { name: 'во сколько раз выше', sum: '{H} : {h}', value: higher, unit: {} },
      { name: 'во сколько раз быстрее', sum: '√({1})', value: faster, unit: {} },
      { name: 'получаешь ты', sum: '{child} × (1 + {2})', value: gained, unit: KILOGRAM },
      { name: 'отдаёт каждый килограмм барабана', sum: '3 − {2}', value: lost, unit: {} },
      { name: 'барабан с гирями', sum: '{3} : {4}', value: mass, unit: KILOGRAM },
      { name: 'масса гирь', sum: '{5} − {own}', value: round(mass - own), unit: KILOGRAM, answer: true },
    ]
  },
  // `times` compares the child's speed after the blow with that before it, `left` does the same for the drum: above 0 it still
  // comes up. `rise` is how high the feet get above the place of the blow.
  outcome: ({ h, own }, set) => {
    const times = timesOf(own + set)
    return { times, left: times - 2, rise: Math.max(0, times) ** 2 * h }
  },
  wins: (q, { rise }) => Math.abs(rise - BOUGH) <= REACH + 1e-9,
  wrong: {
    asManyTimesHeavier: ({ h, own }) => (CHILD * BOUGH) / h - own,
    drumForgotten: ({ h }) => massFor(Math.sqrt(BOUGH / h)),
    drumAlwaysStops: ({ own }) => 3 * CHILD - own,
    stopsWithAnySpeed: ({ h, own }) => CHILD * (1 + Math.sqrt(BOUGH / h)) - own,
    noRoot: ({ h, own }) => (BOUGH / h < 3 ? massFor(BOUGH / h) - own : 0),
  },
}
