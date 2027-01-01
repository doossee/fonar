import { G } from '../units.js'

// A belt turns a big wheel faster and faster. The bucket slides in guides and lies with its rider on a catch, which is pressed hardest at
// the lowest point. When it is pressed with the force that has been set, it throws the belt off, and at the hour of the hook the bucket
// opens. The rider has to rise to a bar. The middle of the bucket and that of the rider go round on the same circle.
// The numbers of a night: `bucket` in kg, `H`, the metres that the rider has to rise from the height of the axle, and `up`, the hour at which
// a rider moves straight up: 3 on a wheel that turns against the clock, 9 on one that turns with it.
const METRE = { m: 1 }, KILOGRAM = { kg: 1 }, PER_SECOND_SQUARED = { m: 1, s: -2 }, NEWTON = { kg: 1, m: 1, s: -2 }
const TAUGHT_G = 9.8
export const CIRCLE = 2.5, RIDER = 35
// The hands take the bar if the flight ends so near to it, in metres.
export const REACH = 0.08
// 1 for a wheel that turns against the clock, -1 for one that turns with it.
export const turnsOf = ({ up }) => (up === 3 ? 1 : -1)
// The force on the catch at the lowest point for a flight that rises `H` metres: gravity, and the push to the centre.
const forceFor = ({ bucket, H }, g = TAUGHT_G) => (bucket + RIDER) * (g + (2 * g * H) / CIRCLE)

export const wheel = {
  id: 'wheel',
  draw: (r) => ({ bucket: r.from(5, 35, 1), H: r.from(1.4, 3.2, 0.1), up: r.pick([3, 9]) }),
  first: [
    [5, 2.5], [35, 2.5], [25, 2.5], [20, 2.5], [5, 1.6], [15, 1.6], [5, 1.5], [15, 2], [15, 3], [5, 2], [5, 3],
    [15, 1.5], [25, 1.6], [35, 1.6], [8, 1.6], [10, 1.5], [25, 3], [35, 2], [35, 3], [25, 2], [30, 2], [20, 3], [35, 1.5],
    [25, 1.5], [5, 1.4], [5, 1.9], [5, 1.7], [5, 1.8], [15, 1.8], [15, 2.7], [15, 3.2], [15, 2.2], [15, 1.7], [15, 2.8],
    [15, 3.1], [15, 2.1], [15, 1.4], [15, 2.4], [15, 2.3], [15, 2.9], [15, 1.9], [5, 2.4], [5, 2.3], [5, 3.1], [5, 2.6],
    [5, 2.1], [5, 2.7], [35, 2.6],
  ].map(([bucket, H], i) => ({ bucket, H, up: i % 3 === 1 || i % 4 === 3 ? 3 : 9 })),
  example: { bucket: 25, H: 3.6, up: 3 },
  dial: { tool: 'crank', from: 400, to: () => 2600, step: 20, unit: NEWTON },
  second: { from: 1, to: () => 12, step: 1 },
  given: [
    { key: 'bucket', name: 'ковш', unit: KILOGRAM, how: 'painted' },
    { key: 'rider', name: 'твоя масса', unit: KILOGRAM, how: 'constant', of: () => RIDER },
    { key: 'H', name: 'подъём', unit: METRE, how: 'painted' },
    { key: 'R', name: 'радиус круга', unit: METRE, how: 'constant', of: () => CIRCLE },
    { key: 'g', name: 'ускорение падения g', unit: PER_SECOND_SQUARED, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ bucket, H }, round) => {
    const mass = round(bucket + RIDER), speed = round(Math.sqrt(2 * TAUGHT_G * H)), turn = round(speed ** 2 / CIRCLE), each = round(turn + TAUGHT_G)
    return [
      { name: 'вся масса', sum: '{bucket} + {rider}', value: mass, unit: KILOGRAM },
      { name: 'нужная скорость', sum: '√(2 × {g} × {H})', value: speed, unit: { m: 1, s: -1 } },
      { name: 'ускорение к центру', sum: '({2})² : {R}', value: turn, unit: PER_SECOND_SQUARED },
      { name: 'всего каждому кг', sum: '{3} + {g}', value: each, unit: PER_SECOND_SQUARED },
      { name: 'сила на защёлку', sum: '{1} × {4}', value: round(mass * each), unit: NEWTON, answer: true },
    ]
  },
  // `v` is the speed at which the catch works, `top` how high the rider would rise with it from the hour that is right. `why` tells how
  // the ride ends: the catch has worked too `early`, before the wheel has moved, or the rider flies `aside`, stays too `low`,
  // comes to the bar too fast, `high`, or takes the `bar`.
  outcome: ({ bucket, up }, set, hour = up) => {
    const v = Math.sqrt(Math.max(0, CIRCLE * (set / (bucket + RIDER) - G)))
    return { v, top: v ** 2 / 2 / G, hour }
  },
  wins: ({ H, up }, { top, hour }) => hour === up && Math.abs(top - H) <= REACH + 1e-9,
  wrong: {
    onlyGravity: ({ bucket }) => (bucket + RIDER) * TAUGHT_G,
    gravityForgotten: (q) => forceFor(q) - (q.bucket + RIDER) * TAUGHT_G,
    bucketForgotten: ({ H }) => forceFor({ bucket: 0, H }),
    riderForgotten: ({ bucket, H }) => forceFor({ bucket: bucket - RIDER, H }),
    noTwo: ({ bucket, H }) => forceFor({ bucket, H: H / 2 }),
    noSquare: ({ bucket, H }) => (bucket + RIDER) * (TAUGHT_G + Math.sqrt(2 * TAUGHT_G * H) / CIRCLE),
  },
}
// How a ride has ended, see `outcome`.
export function endOf({ H, up }, { v, top, hour }) {
  if (!v) return 'early'
  if (hour !== up) return 'aside'
  return top < H - REACH - 1e-9 ? 'low' : top > H + REACH + 1e-9 ? 'high' : 'bar'
}
