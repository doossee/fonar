import { G } from '../units.js'

// A winch pulls a cabin with the child up a shaft with an even force. At the stroke of the clock two catches shoot out of the wall.
// The numbers of a night: `cabin` in kg, `h` metres up to the catches, `T` seconds from the start to the stroke.
const METRE = { m: 1 }, SECOND = { s: 1 }, KILOGRAM = { kg: 1 }, NEWTON = { kg: 1, m: 1, s: -2 }
export const CHILD = 35
// The catches hold a cabin whose floor is so near to them at the stroke, in metres.
export const REACH = 0.12
// The soft buffer stops the cabin so far above the catches.
export const BUFFER = 0.8
export const TAUGHT_G = 9.8
// The catches bear a cabin that comes with this speed at most, in m/s.
const FASTEST = 2.3
const speedingUp = ({ h, T }) => (2 * h) / T ** 2

export const winch = {
  id: 'winch',
  draw: (r) => ({ cabin: r.from(12, 56, 1), h: r.from(1.2, 3.2, 0.1), T: r.from(1.4, 3.2, 0.1) }),
  allowed: (q) => (2 * q.h) / q.T <= FASTEST,
  first: [
    [15, 2, 2], [15, 1.2, 2], [15, 1.6, 2], [15, 1.8, 3], [15, 2.7, 3], [15, 2.5, 2.5], [45, 2, 2], [25, 2, 2], [35, 2, 2],
    [40, 2, 2], [25, 1.4, 2], [15, 1.4, 2], [15, 1.8, 2], [45, 1.4, 2], [40, 2.7, 3], [40, 1.6, 2], [40, 1.8, 3],
    [40, 1.2, 2], [55, 2.7, 3], [25, 1.6, 2], [25, 2.7, 3], [45, 2.7, 3], [45, 1.8, 3], [20, 2, 2], [35, 1.8, 2],
    [55, 1.4, 2], [45, 1.6, 2], [35, 1.8, 3], [35, 1.6, 2], [35, 1.2, 2], [15, 2.2, 2], [25, 1.2, 2], [45, 1.8, 2],
    [35, 2.7, 3], [25, 1.8, 3], [55, 1.8, 3], [15, 2, 2.5], [45, 1.9, 2], [35, 1.4, 2], [45, 1.5, 2], [45, 1.2, 2],
    [55, 1.8, 2], [25, 1.8, 2], [50, 1.2, 2], [15, 1.5, 2.5], [45, 1.3, 2], [45, 1.7, 2], [25, 1.5, 2],
  ].map(([cabin, h, T]) => ({ cabin, h, T })),
  example: { cabin: 5, h: 4.8, T: 4 },
  dial: { tool: 'crank', from: 400, to: () => 1000, step: 2, unit: NEWTON },
  given: [
    { key: 'cabin', name: 'пустая кабина', unit: KILOGRAM, how: 'painted' },
    { key: 'child', name: 'твоя масса', unit: KILOGRAM, how: 'constant', of: () => CHILD },
    { key: 'h', name: 'высота', unit: METRE, how: 'painted' },
    { key: 'T', name: 'время до удара', unit: SECOND, how: 'painted' },
    { key: 'g', name: 'ускорение падения g', unit: { m: 1, s: -2 }, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ cabin, h, T }, round) => {
    const mass = round(cabin + CHILD), a = round((2 * h) / T ** 2), hold = round(mass * TAUGHT_G), more = round(mass * a)
    return [
      { name: 'вся масса', sum: '{cabin} + {child}', value: mass, unit: KILOGRAM },
      { name: 'нужное ускорение', sum: '2 × {h} : ({T})²', value: a, unit: { m: 1, s: -2 } },
      { name: 'чтобы держать', sum: '{1} × {g}', value: hold, unit: NEWTON },
      { name: 'чтобы разгонять', sum: '{1} × {2}', value: more, unit: NEWTON },
      { name: 'сила лебёдки', sum: '{3} + {4}', value: round(hold + more), unit: NEWTON, answer: true },
    ]
  },
  // `at` is how high the cabin is at the stroke, `law` how high it would be without the buffer, `a` what speeds it up.
  // A force that cannot hold the cabin leaves it on the ground.
  outcome: ({ cabin, h, T }, set) => {
    const a = Math.max(0, set / (cabin + CHILD) - G), law = (a * T ** 2) / 2
    return { at: Math.min(law, h + BUFFER), law, a, buffer: law > h + BUFFER }
  },
  wins: ({ h }, { at }) => Math.abs(at - h) <= REACH + 1e-9,
  wrong: {
    onlyHolds: ({ cabin }) => (cabin + CHILD) * TAUGHT_G,
    onlySpeedsUp: (q) => (q.cabin + CHILD) * speedingUp(q),
    noTwo: (q) => (q.cabin + CHILD) * (TAUGHT_G + speedingUp(q) / 2),
    noSquare: ({ cabin, h, T }) => (cabin + CHILD) * (TAUGHT_G + (2 * h) / T),
    childForgotten: (q) => q.cabin * (TAUGHT_G + speedingUp(q)),
    takenAway: (q) => (q.cabin + CHILD) * (TAUGHT_G - speedingUp(q)),
  },
}
