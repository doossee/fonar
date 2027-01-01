import { G, TAU } from '../units.js'

// A pendulum counts its swings and then lets a hook down. The ferry has to be under the hook at that moment.
// The numbers of a night: `t` seconds of the ferry to the landing, which the player has to measure, and `n` swings.
const METRE = { m: 1 }, SECOND = { s: 1 }
// The hook still gets the ferry when it falls so many seconds too early or too late.
export const REACH = 0.15
const TAUGHT_G = 9.8, FOUR_PI_SQUARED = 39.5
export const periodOf = (length) => TAU * Math.sqrt(length / G)

export const clock = {
  id: 'clock',
  // Many numbers of swings, and never the last one again: or a rule that looks at the time alone would win too often.
  draw: (r) => ({ t: r.from(6.6, 19.5, 0.05), n: r.pick([3, 4, 5, 6, 7, 8]) }),
  allowed: ({ t, n }) => t / n >= 2.1 && t / n <= 4.4,
  differs: (q, last) => q.n !== last.n,
  first: [
    [9, 3], [12, 4], [15, 5], [18, 6], [13, 5], [12, 5], [6.9, 3], [9.3, 3], [7.2, 3], [9.6, 4],
    [14, 5], [7.8, 3], [9.2, 4], [11, 5], [6.6, 3], [8.4, 4], [8.7, 3], [8.8, 4], [8.4, 3], [18.4, 8],
    [10.8, 4], [16.8, 6], [13.8, 6], [10.5, 5], [16.8, 8], [12.4, 4], [13.2, 6], [15.6, 6], [14.5, 5], [17.4, 6],
    [18.6, 6], [16.2, 6], [13.5, 5], [10.4, 4], [14.7, 7], [18.9, 7], [18, 8], [17.2, 8], [15.05, 7], [17.85, 7],
    [15.75, 7], [17.15, 7], [16.45, 7], [18.55, 7], [19, 8], [19.4, 8], [18.6, 8], [17.9, 8],
  ].map(([t, n]) => ({ t, n })),
  example: { t: 15, n: 6 },
  dial: { tool: 'crank', from: 1, to: () => 5, step: 0.05, unit: METRE },
  given: [
    { key: 't', name: 'время парома', unknown: 'ещё не измерено', unit: SECOND, how: 'measured', digits: 2 },
    { key: 'n', name: 'число качаний', unit: {}, how: 'painted' },
    { key: 'g', name: 'ускорение падения g', unit: { m: 1, s: -2 }, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ t, n }, round) => {
    const period = round(t / n), square = round(period * period)
    return [
      { name: 'период', sum: '{t} : {n}', value: period, unit: SECOND },
      { name: 'период в квадрате', sum: '({1})²', value: square, unit: { s: 2 } },
      { name: 'длина верёвки', sum: '{g} × {2} : 39,5', value: round((TAUGHT_G * square) / FOUR_PI_SQUARED), unit: METRE, answer: true },
    ]
  },
  // `time` is when the hook falls, `late` how many seconds after the ferry has come: below 0 it falls too early.
  outcome: ({ t, n }, set) => ({ time: n * periodOf(set), late: n * periodOf(set) - t, period: periodOf(set) }),
  wins: (q, { late }) => Math.abs(late) <= REACH + 1e-9,
  wrong: {
    noSquare: ({ t, n }) => (G * t) / n / FOUR_PI_SQUARED,
    halfSwings: ({ t, n }) => (G * ((2 * t) / n) ** 2) / FOUR_PI_SQUARED,
    lengthIsPeriod: ({ t, n }) => t / n,
    half: ({ t, n }) => t / n / 2,
    wholeTime: ({ t }) => (G * t ** 2) / FOUR_PI_SQUARED,
  },
}
