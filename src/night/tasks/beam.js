// A long beam hangs by its middle. Two loads hang on its left side, a third one can be moved along the right side. When the
// wedge is pulled out, the beam has to stay level.
// The numbers of a night: the masses `m1`, `m2`, `m3` in kg and the arms `l1`, `l2` in metres from the middle.
const METRE = { m: 1 }, KILOGRAM = { kg: 1 }, TURNING = { kg: 1, m: 1 }
// So much more turning on one side the latch still bears, in kg·m.
const PLAY = 1.5
// Two loads on one side need room beside each other.
const APART = 0.6

export const beam = {
  id: 'beam',
  draw: (r) => ({ m1: r.from(10, 60, 1), l1: r.from(0.5, 1.8, 0.1), m2: r.from(8, 30, 1), l2: r.from(1.1, 3.4, 0.1), m3: r.from(20, 60, 1) }),
  allowed: ({ l1, l2 }) => l2 - l1 >= APART - 1e-9,
  first: [
    [50, 0.5, 10, 2.5, 25], [15, 1, 20, 2, 50], [15, 1, 20, 2.5, 50], [20, 1, 30, 3, 50], [20, 0.7, 10, 2, 20],
    [50, 0.5, 30, 1.5, 25], [50, 0.5, 20, 1.5, 25], [60, 0.9, 15, 2, 60], [30, 0.5, 8, 1.5, 30], [40, 1, 10, 3, 40],
    [55, 0.5, 10, 3, 50], [20, 1.2, 30, 2, 30], [20, 0.5, 25, 1.2, 20], [15, 1.2, 10, 2, 20], [20, 1.2, 30, 2, 60],
    [15, 0.5, 25, 1.7, 25], [45, 0.6, 10, 3, 60], [20, 0.7, 10, 1.4, 35], [60, 0.7, 30, 3, 60], [30, 1, 24, 2.5, 30],
    [50, 0.6, 15, 3, 30], [60, 0.6, 30, 2, 30], [10, 0.5, 20, 2.2, 50], [20, 1, 30, 2.8, 40], [25, 0.9, 10, 1.5, 50],
    [20, 1, 15, 1.7, 50], [10, 1, 30, 3, 40], [35, 0.5, 20, 2.8, 35], [36, 0.5, 30, 3, 30], [20, 0.6, 30, 1.5, 60],
    [45, 1, 25, 2.7, 45], [30, 0.6, 8, 3, 60], [25, 0.9, 20, 1.8, 45], [40, 0.7, 15, 2.1, 35], [10, 0.5, 30, 1.5, 20],
    [20, 0.9, 30, 3.4, 60], [45, 0.6, 20, 1.8, 45], [20, 1.5, 30, 3.2, 60], [30, 0.7, 15, 1.4, 35], [35, 0.7, 15, 1.4, 35],
    [45, 0.8, 20, 1.8, 45], [20, 1, 16, 2.5, 50], [10, 0.7, 25, 2, 25], [35, 1.5, 25, 2.8, 35], [15, 1.5, 30, 2.5, 30],
    [10, 0.9, 20, 2.5, 50], [12, 0.5, 30, 1.8, 60], [30, 0.7, 10, 2.5, 25],
  ].map(([m1, l1, m2, l2, m3]) => ({ m1, l1, m2, l2, m3 })),
  example: { m1: 20, l1: 1.2, m2: 15, l2: 2.4, m3: 40 },
  dial: { tool: 'rail', from: 0.6, to: () => 3.6, step: 0.05, unit: METRE },
  given: [
    { key: 'm1', name: 'ближний груз', unit: KILOGRAM, how: 'painted' },
    { key: 'l1', name: 'плечо ближнего груза', unit: METRE, how: 'painted' },
    { key: 'm2', name: 'дальний груз', unit: KILOGRAM, how: 'painted' },
    { key: 'l2', name: 'плечо дальнего груза', unit: METRE, how: 'painted' },
    { key: 'm3', name: 'подвижный груз', unit: KILOGRAM, how: 'painted' },
  ],
  method: ({ m1, l1, m2, l2, m3 }, round) => {
    const near = round(m1 * l1), far = round(m2 * l2), both = round(near + far)
    return [
      { name: 'ближний груз', sum: '{m1} × {l1}', value: near, unit: TURNING },
      { name: 'дальний груз', sum: '{m2} × {l2}', value: far, unit: TURNING },
      { name: 'вся левая сторона', sum: '{1} + {2}', value: both, unit: TURNING },
      { name: 'плечо подвижного груза', sum: '{3} : {m3}', value: round(both / m3), unit: METRE, answer: true },
    ]
  },
  // How strongly each side turns the beam; `more` is above 0 when the right side goes down.
  outcome: ({ m1, l1, m2, l2, m3 }, set) => {
    const left = m1 * l1 + m2 * l2, right = m3 * set
    return { left, right, more: right - left }
  },
  wins: (q, { more }) => Math.abs(more) <= PLAY + 1e-9,
  wrong: {
    nearOnly: ({ m1, l1, m3 }) => (m1 * l1) / m3,
    farOnly: ({ m2, l2, m3 }) => (m2 * l2) / m3,
    sumOfArms: ({ l1, l2 }) => l1 + l2,
    middleOfArms: ({ l1, l2 }) => (l1 + l2) / 2,
    allAtTheMiddle: ({ m1, l1, m2, l2, m3 }) => ((m1 + m2) * (l1 + l2)) / 2 / m3,
    massesAlone: ({ m1, m2, m3 }) => (m1 + m2) / m3,
  },
}
