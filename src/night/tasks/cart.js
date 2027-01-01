// A wagon speeds up evenly from the post, and from the shoe on it is braked evenly. It has to stop under the hook.
// The numbers of a night: `D` metres from the post to the hook, `a` and `b` in m/s² for speeding up and braking.
const METRE = { m: 1 }, PER_SECOND_SQUARED = { m: 1, s: -2 }
// The hook takes a wagon that stops so near to it, in metres.
const REACH = 0.2
// The soft buffer stands so far behind the hook.
export const BUFFER = 0.8
// Speed at the shoe, squared: above this the ride is wilder than the picture bears.
const FASTEST = 58

export const cart = {
  id: 'cart',
  draw: (r) => ({ D: r.from(15, 18, 0.5), a: r.from(1, 2.4, 0.1), b: r.from(1.5, 4.5, 0.1) }),
  allowed: ({ D, a, b }) => (2 * a * D * b) / (a + b) <= FASTEST,
  first: [
    [18, 1.5, 4.5], [16, 1.2, 2], [15, 1.8, 4.2], [18, 2.4, 3.6], [16, 1, 2.2], [16, 1.5, 3.5], [18, 1.6, 2.9],
    [15, 1.4, 2.6], [15, 1.5, 2.5], [15, 1.7, 2.3], [15, 1.9, 2.1], [15, 2.1, 1.9], [15, 2.2, 1.8], [15, 2.3, 1.7],
    [15, 2.4, 1.6], [16, 1.8, 3.2], [16, 2.4, 2.6], [17, 1, 3], [17, 1.1, 2.9], [17, 2.3, 2.7], [18, 1, 4],
    [18, 1.1, 3.9], [17, 2.4, 2.6], [18, 2.3, 1.7], [18, 2.2, 1.8], [18, 1.1, 2.9], [17, 2.2, 2.8], [18, 1.2, 3.8],
    [18, 1.3, 3.7], [17, 2.1, 1.9], [15, 1.8, 2.2], [16, 2.1, 2.9], [16, 1.4, 3.6], [17, 1.9, 3.1], [18, 1.8, 3],
    [18, 2.1, 1.9], [16, 2.2, 1.8], [16, 2.3, 1.7], [16, 2.4, 1.6], [18, 1.3, 2.7], [17, 1.3, 3.7], [18, 1.7, 2.3],
    [15, 2.1, 3.9], [18, 2.2, 2.8], [16, 2.1, 1.9], [17, 1.2, 3.8], [16, 1.3, 3.7], [18, 1.1, 4.4],
  ].map(([D, a, b]) => ({ D, a, b })),
  example: { D: 15, a: 2, b: 3 },
  dial: { tool: 'rail', from: 2.6, to: ({ D }) => D - 3.4, step: 0.1, unit: METRE },
  given: [
    { key: 'D', name: 'весь путь', unit: METRE, how: 'painted' },
    { key: 'a', name: 'разгон', unit: PER_SECOND_SQUARED, how: 'painted' },
    { key: 'b', name: 'тормоз', unit: PER_SECOND_SQUARED, how: 'painted' },
  ],
  method: ({ D, a, b }, round) => {
    const share = round(b / round(a + b))
    return [
      { name: 'доля пути на разгон', sum: '{b} : ({a} + {b})', value: share, unit: {} },
      { name: 'место колодки', sum: '{D} × {1}', value: round(D * share), unit: METRE, answer: true },
    ]
  },
  // `at` is where the wagon stands in the end, `law` where it would stand without the buffer.
  outcome: ({ D, a, b }, set) => {
    const law = set * (1 + a / b)
    return { at: Math.min(law, D + BUFFER), law, buffer: law > D + BUFFER }
  },
  wins: ({ D }, { at }) => Math.abs(at - D) <= REACH + 1e-9,
  wrong: {
    half: ({ D }) => D / 2,
    upsideDown: ({ D, a, b }) => (D * a) / (a + b),
    twoToOne: ({ D }) => (D * 2) / 3,
    ratioOfTheWhole: ({ D, a, b }) => (D * a) / b,
  },
}
