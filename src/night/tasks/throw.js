import { G } from '../units.js'

// A belt throws a box level off its end into a bucket that hangs lower down.
// The numbers of a night: `h` metres to fall and `x` metres from the end of the belt to the middle of the bucket.
const METRE = { m: 1 }, PER_SECOND = { m: 1, s: -1 }
// So far from the middle of the bucket the middle of the box still goes in, in metres.
export const REACH = 0.1
// A shield hangs so far behind the middle of the bucket and moves with it, in metres.
export const SHIELD = 1.5
const TAUGHT_G = 9.8
const fallTime = (h) => Math.sqrt((2 * h) / G)

export const throwing = {
  id: 'throw',
  draw: (r) => ({ h: r.from(1.2, 4, 0.1), x: r.from(3, 6, 0.1) }),
  first: [
    [2, 6], [2, 5], [3, 4], [4, 3], [2, 4], [4, 5], [3, 3], [3, 5], [4, 4], [4, 6], [3, 6], [2, 3], [3.4, 5], [3.8, 4],
    [1.3, 3], [2.9, 5], [1.7, 4], [3.4, 4], [3.5, 5], [2.6, 5], [3.7, 4], [2.4, 3], [2.6, 4], [3.1, 4], [1.5, 3],
    [1.5, 5], [1.6, 6], [2.6, 3], [2.6, 6], [2.3, 5], [1.4, 3], [1.3, 4], [1.8, 5], [3.8, 6], [3.7, 6], [1.5, 6],
    [1.8, 4], [2.8, 5], [2.2, 3], [3.4, 3], [3.4, 6], [1.6, 3], [2.5, 6], [1.2, 5], [1.7, 3], [3.3, 5], [3.5, 4],
    [2.1, 6],
  ].map(([h, x]) => ({ h, x })),
  example: { h: 44.1, x: 22.5 },
  dial: { tool: 'crank', from: 2, to: () => 11, step: 0.1, unit: PER_SECOND },
  given: [
    { key: 'h', name: 'высота', unit: METRE, how: 'painted' },
    { key: 'x', name: 'путь до ковша', unit: METRE, how: 'painted' },
    { key: 'g', name: 'ускорение падения g', unit: { m: 1, s: -2 }, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ h, x }, round) => {
    const square = round(round(2 * h) / TAUGHT_G), time = round(Math.sqrt(square))
    return [
      { name: 'под корнем', sum: '2 × {h} : {g}', value: square, unit: { s: 2 } },
      { name: 'время падения', sum: '√({1})', value: time, unit: { s: 1 } },
      { name: 'скорость ленты', sum: '{x} : {2}', value: round(x / time), unit: PER_SECOND, answer: true },
    ]
  },
  // `at` is where the middle of the box is when it has fallen as deep as the bucket, in metres from the end of the belt.
  // `shield` tells that it has struck the shield before.
  outcome: ({ h, x }, set) => {
    const time = fallTime(h), law = set * time
    return { at: Math.min(law, x + SHIELD), shield: law > x + SHIELD, time }
  },
  wins: ({ x }, { at }) => Math.abs(at - x) <= REACH + 1e-9,
  wrong: {
    noRoot: ({ h, x }) => (x * G) / (2 * h),
    noTwo: ({ h, x }) => x / Math.sqrt(h / G),
    asIfItTookASecond: ({ x }) => x,
    timesTheTime: ({ h, x }) => x * fallTime(h),
    wayByHeight: ({ h, x }) => x / h,
  },
}
export { throwing as throw }
