import { G } from '../units.js'
import { ironDial } from './irons.js'

// A boulder presses a plate down on a spring, and irons are added until the plate is pressed with the force that opens the gate.
// The numbers of a night: `F` the force in newtons, `k` the stiffness of the spring in N/m, `x` metres that the boulder has
// pressed it down, which the player reads off. The mass of the boulder is written nowhere.
const METRE = { m: 1 }, NEWTON = { kg: 1, m: 1, s: -2 }
// The latch opens if the force is so near to the right one, in newtons.
export const REACH = 10
const TAUGHT_G = 9.8
// Metres that the plate can sink in its shaft before the gate opens.
const DEEPEST = 0.7
// The small scales of the experiment: hung on them, one iron and then two, and how far they pull the spring.
export const SCALES = { k: 980, irons: [{ mass: 10, way: 0.1 }, { mass: 20, way: 0.2 }] }

export const weight = {
  id: 'weight',
  sizes: { F: [500, 4000], k: [1000, 8000] },
  draw: (r) => {
    const k = 196 * r.from(10, 30, 1), x = r.from(0.15, 0.5, 0.01)
    return { k, x, F: Math.round(k * x + r.from(20, 120, 2) * TAUGHT_G) }
  },
  // The boulder: too heavy for the bridge as soon as the child stands there too, and light enough to be rolled.
  allowed: ({ F, k, x }) => k * x >= 60 * TAUGHT_G && k * x <= 180 * TAUGHT_G && F / k <= DEEPEST,
  first: [
    [4900, 0.3, 2450], [4900, 0.2, 1568], [4900, 0.2, 1666], [4900, 0.2, 1372], [4900, 0.2, 1862], [4900, 0.2, 1274],
    [3920, 0.2, 980], [1960, 0.4, 980], [1960, 0.3, 980], [2940, 0.2, 980], [2940, 0.3, 1862], [3920, 0.2, 1764],
    [1960, 0.5, 1372], [2940, 0.2, 1568], [1960, 0.5, 1176], [1960, 0.5, 1274], [2940, 0.2, 1470], [2940, 0.2, 882],
    [2940, 0.3, 1470], [1960, 0.35, 980], [3920, 0.2, 1470], [3920, 0.25, 1568], [3920, 0.25, 1862], [3920, 0.25, 1176],
    [5880, 0.15, 1470], [5880, 0.3, 2450], [5880, 0.2, 1960], [5880, 0.25, 2254], [5880, 0.25, 2156], [2744, 0.25, 1470],
    [2352, 0.25, 1470], [5880, 0.15, 1666], [3528, 0.2, 980], [3724, 0.2, 980], [2156, 0.3, 980], [3332, 0.2, 980],
    [3136, 0.2, 980], [2548, 0.3, 980], [2352, 0.3, 980], [3136, 0.25, 1960], [3528, 0.25, 1960], [2156, 0.4, 1470],
    [3528, 0.2, 1470], [3136, 0.2, 1470], [3332, 0.2, 882], [2352, 0.3, 1470], [3136, 0.3, 1470], [4704, 0.2, 1470],
  ].map(([k, x, F]) => ({ F, k, x })),
  example: { k: 1960, x: 0.35, F: 1176 },
  dial: ironDial,
  given: [
    { key: 'F', name: 'нужная сила', digits: 0, unit: NEWTON, how: 'painted' },
    { key: 'k', name: 'жёсткость пружины', digits: 0, unit: { kg: 1, s: -2 }, how: 'painted' },
    { key: 'x', name: 'сжатие под валуном', unknown: 'ещё не измерено', digits: 2, unit: METRE, how: 'measured' },
    { key: 'g', name: 'ускорение падения g', unit: { m: 1, s: -2 }, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ F, k, x }, round) => {
    const boulder = round(k * x), rest = round(F - boulder)
    return [
      { name: 'сила валуна', sum: '{k} × {x}', value: boulder, unit: NEWTON },
      { name: 'не хватает силы', sum: '{F} − {1}', value: rest, unit: NEWTON },
      { name: 'масса гирь', sum: '{2} : {g}', value: round(rest / TAUGHT_G), unit: { kg: 1 }, answer: true },
    ]
  },
  // `force` presses on the plate in the end, `boulder` and `irons` are its two parts.
  outcome: ({ k, x }, set) => ({ boulder: k * x, irons: set * G, force: k * x + set * G }),
  wins: ({ F }, { force }) => Math.abs(force - F) <= REACH + 1e-9,
  wrong: {
    boulderForgotten: ({ F }) => F / TAUGHT_G,
    boulderAlone: ({ k, x }) => (k * x) / TAUGHT_G,
    newtonsForKilograms: ({ F, k, x }) => F - k * x,
    boulderInNewtons: ({ F, k, x }) => k * x - F / TAUGHT_G,
    tens: ({ F, k, x }) => (F - k * x) / 100,
    added: ({ F, k, x }) => (F + k * x) / TAUGHT_G,
  },
}
