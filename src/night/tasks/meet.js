// A box rides one belt and then a second one of another speed, and has to be at a hatch in the moment in which it opens.
// The numbers of a night: `v` the first belt's speed in m/s, which the player has to measure, `L` metres and `u` m/s of the
// second belt, `T` seconds from the cord until the hatch opens.
const METRE = { m: 1 }, SECOND = { s: 1 }, SPEED = { m: 1, s: -1 }
// So many seconds too early or too late the box still falls into the hatch.
export const REACH = 0.12
// The way of the chip on the first belt is marked once after so many seconds: a mark after one second would give the speed away.
export const MARK = 2

export const meet = {
  id: 'meet',
  draw: (r) => ({ v: r.from(0.8, 1.8, 0.1), L: r.from(3, 8, 0.5), u: r.from(1.2, 3, 0.1), T: r.from(5, 10, 0.5) }),
  first: [
    [0.8, 6, 2, 8], [0.8, 6, 3, 7], [0.8, 6, 1.5, 9], [0.8, 5, 2.5, 7], [0.8, 4.5, 1.5, 8], [0.9, 6, 3, 6], [0.9, 4, 2, 8], [0.9, 6, 2, 9],
    [0.8, 4, 2, 9], [0.9, 5, 2.5, 10], [1.2, 4, 2, 7], [1.5, 6, 3, 8], [0.9, 6, 1.5, 10], [0.9, 4.5, 1.5, 9], [1.5, 5, 2.5, 8], [0.8, 5, 2, 10],
    [1.1, 4, 2, 5], [1.8, 6, 3, 5], [1.2, 6, 2, 10], [0.9, 7, 2, 8.5], [0.8, 7, 2.8, 10], [0.8, 7, 2, 9.5], [0.9, 5, 2, 5.5], [1.4, 6, 3, 9],
    [1.1, 6, 2, 7], [1.6, 4, 2, 6], [1.1, 6, 3, 10], [0.8, 4.5, 3, 9], [0.8, 4, 1.6, 10], [1.6, 5, 2.5, 6], [1.2, 5, 2.5, 9], [1.8, 5, 2, 7.5],
    [0.9, 7, 2.8, 7.5], [0.9, 4.5, 3, 9.5], [0.9, 4, 1.6, 9.5], [0.9, 6, 2.4, 6.5], [1.3, 6, 1.5, 5], [1.2, 6, 3, 9.5], [0.8, 6, 2.4, 9.5],
    [1.1, 5, 2.5, 5], [0.8, 5.5, 2.2, 8.5], [0.9, 4.5, 1.8, 6.5], [0.8, 4.5, 1.8, 8.5], [0.9, 5.5, 2.2, 9.5], [1.2, 6, 1.5, 6.5],
    [0.9, 6.5, 2.6, 9.5], [1.4, 4.5, 1.5, 10], [1.6, 4.5, 3, 6.5],
  ].map(([v, L, u, T]) => ({ v, L, u, T })),
  example: { v: 1.4, L: 7.5, u: 2.5, T: 8 },
  dial: { tool: 'rail', from: 1, to: () => 10, step: 0.1, unit: METRE, parks: 'near' },
  given: [
    { key: 's', name: 'путь до метки', unknown: 'ещё не измерен', unit: METRE, how: 'measured', of: ({ v }) => MARK * v },
    { key: 't', name: 'время до метки', unit: SECOND, how: 'constant', of: () => MARK },
    { key: 'L', name: 'длина второй ленты', unit: METRE, how: 'painted' },
    { key: 'u', name: 'скорость второй ленты', unit: SPEED, how: 'painted' },
    { key: 'T', name: 'люк откроется через', unit: SECOND, how: 'painted' },
  ],
  method: ({ v, L, u, T }, round) => {
    const speed = round((MARK * v) / MARK), second = round(L / u), left = round(T - second)
    return [
      { name: 'скорость первой ленты', sum: '{s} : {t}', value: speed, unit: SPEED },
      { name: 'время на второй ленте', sum: '{L} : {u}', value: second, unit: SECOND },
      { name: 'время на первой ленте', sum: '{T} − {2}', value: left, unit: SECOND },
      { name: 'место ящика', sum: '{1} × {3}', value: round(speed * left), unit: METRE, answer: true },
    ]
  },
  // `first` and `second` are the seconds on the two belts, `late` how long after the opening the box is at the hatch.
  outcome: ({ v, L, u, T }, set) => ({ first: set / v, second: L / u, late: set / v + L / u - T }),
  wins: (q, { late }) => Math.abs(late) <= REACH + 1e-9,
  wrong: {
    secondForgotten: ({ v, T }) => v * T,
    oneSpeed: ({ v, L, T }) => v * T - L,
    meanSpeed: ({ v, L, u, T }) => ((v + u) / 2) * T - L,
    timesAdded: ({ v, L, u, T }) => v * (T + L / u),
    timeOfTheSecond: ({ v, L, u }) => (v * L) / u,
    halfTheTime: ({ v, T }) => (v * T) / 2,
    otherSpeed: ({ v, L, u, T }) => u * (T - L / v),
  },
}
