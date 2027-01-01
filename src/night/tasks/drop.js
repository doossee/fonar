import { G } from '../units.js'

// A weight falls from a mast into a wagon that rolls past evenly. The peg that lets it go stands before the mast.
// The numbers of a night: `h` metres to fall, `v` the wagon's speed in m/s, which the player has to measure.
const METRE = { m: 1 }, SECOND = { s: 1 }
// So far from the middle of the hopper the weight still falls into it, in metres. A wider one lets a remembered fraction of the
// measured way win too often.
export const REACH = 0.045
// The wagon's way is marked once after this many seconds: a mark after one second would give the speed away.
export const MARK = 2
const TAUGHT_G = 9.8
// Where the falling stone of the experiment is marked: seconds and metres, as they are written on the mast.
export const STONE = [{ time: 0.5, way: 1.2 }, { time: 1, way: 4.9 }]
const fallTime = (h) => Math.sqrt((2 * h) / G)

export const drop = {
  id: 'drop',
  draw: (r) => ({ h: r.from(1.2, 4.4, 0.1), v: r.from(1.5, 4.5, 0.1) }),
  first: [
    [2.4, 3], [2.4, 2.5], [2.4, 2], [3.1, 2], [3.1, 3.5], [3.4, 3], [3.6, 3.5], [4, 4], [1.4, 4.5], [1.5, 3], [1.5, 4],
    [1.6, 4.5], [1.7, 2.5], [1.7, 4], [1.7, 4.5], [1.8, 1.5], [1.8, 2], [2, 3], [2, 4.5], [2.1, 2], [2.2, 1.5], [2.3, 3],
    [2.3, 4.5], [2.4, 1.5], [2.4, 3.5], [2.4, 4.5], [2.5, 4.5], [2.6, 2.5], [2.7, 1.5], [2.7, 4.5], [2.8, 4.5],
    [2.9, 4.5], [3.4, 4.5], [3.5, 4.5], [3.6, 4.5], [3.8, 4.5], [4, 4.5], [4.2, 4], [4.3, 4.5], [4.4, 4.5], [4.3, 4],
    [3, 4.5], [2.9, 1.5], [2.7, 2.5], [4.1, 3.5], [3.3, 2.5], [3.7, 1.5], [4, 1.5],
  ].map(([h, v]) => ({ h, v })),
  example: { h: 44.1, v: 2 },
  dial: { tool: 'crank', from: 0, to: () => 6, step: 0.05, unit: METRE },
  given: [
    { key: 'h', name: 'высота', unit: METRE, how: 'painted' },
    { key: 's', name: 'путь до метки', unknown: 'ещё не измерен', unit: METRE, how: 'measured', of: ({ v }) => MARK * v },
    { key: 'T', name: 'время до метки', unit: SECOND, how: 'constant', of: () => MARK },
    { key: 'g', name: 'ускорение падения g', unit: { m: 1, s: -2 }, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ h, v }, round) => {
    const speed = round((MARK * v) / MARK), square = round(round(2 * h) / TAUGHT_G), time = round(Math.sqrt(square))
    return [
      { name: 'скорость', sum: '{s} : {T}', value: speed, unit: { m: 1, s: -1 } },
      { name: 'под корнем', sum: '2 × {h} : {g}', value: square, unit: { s: 2 } },
      { name: 'время падения', sum: '√({2})', value: time, unit: SECOND },
      { name: 'путь за это время', sum: '{1} × {3}', value: round(speed * time), unit: METRE, answer: true },
    ]
  },
  // `at` is where the wagon's middle is when the weight comes down, counted from the mast: above 0 it has already passed.
  outcome: ({ h, v }, set) => ({ at: v * fallTime(h) - set, time: fallTime(h) }),
  wins: (q, { at }) => Math.abs(at) <= REACH + 1e-9,
  wrong: {
    underTheMast: () => 0,
    noRoot: ({ h, v }) => (v * 2 * h) / G,
    noRootAndNoTwo: ({ h, v }) => (v * h) / G,
    noTwo: ({ h, v }) => v * Math.sqrt(h / G),
    oneSecond: ({ v }) => v,
    straightBetweenMarks: ({ h, v }) => v * (STONE[0].time + ((h - STONE[0].way) * (STONE[1].time - STONE[0].time)) / (STONE[1].way - STONE[0].way)),
  },
}
