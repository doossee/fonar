import { G } from '../units.js'

// A spring throws a bundle up a sloping gutter. It comes down into a net at the height of the gutter's upper end.
// The numbers of a night: the gutter is `l` metres long, `a` of them to the side and `b` up; `R` metres from its end to the net.
const METRE = { m: 1 }, PER_SECOND = { m: 1, s: -1 }
// So far from the middle of the net the bundle is still caught, in metres.
export const REACH = 0.2
// The bundle must not fly out of the picture: metres above the end of the gutter.
const HIGHEST = 4.4
const TAUGHT_G = 9.8
// Right-angled triangles whose sides can all be painted with one digit after the comma: [length, longer side, shorter side]. No two
// have the same shape: with the same shares of the speed the way alone would tell it.
const GUTTERS = [[2, 1.6, 1.2], [1.7, 1.5, 0.8], [1.3, 1.2, 0.5], [2.5, 2.4, 0.7], [3.7, 3.5, 1.2], [4.1, 4, 0.9]]
export const topOf = ({ R, a, b }) => (R * b) / (4 * a)
const speedFor = (R, share) => Math.sqrt((R * G) / share)

export const sling = {
  id: 'sling',
  // Only a short gutter may stand, its upper end is no higher than the others'. One that would throw too high is laid down.
  draw: (r) => {
    const [l, long, short] = r.pick(GUTTERS), R = r.from(5, 12, 0.1), steep = { l, a: short, b: long, R }
    return long < 2 && r.below(2) && topOf(steep) <= HIGHEST ? steep : { l, a: long, b: short, R }
  },
  allowed: (q) => topOf(q) <= HIGHEST,
  first: [
    [2, 1.6, 1.2, 7.5], [2, 1.2, 1.6, 7.5], [2, 1.6, 1.2, 10.8], [2, 1.2, 1.6, 10.8], [2, 1.2, 1.6, 5], [2, 1.6, 1.2, 8],
    [2, 1.2, 1.6, 10], [2, 1.6, 1.2, 5], [2, 1.2, 1.6, 7], [2.5, 2.4, 0.7, 10], [2.5, 2.4, 0.7, 8], [2.5, 2.4, 0.7, 7],
    [2.5, 2.4, 0.7, 9], [2.5, 2.4, 0.7, 7.6], [2.5, 2.4, 0.7, 12], [2.5, 2.4, 0.7, 8.6], [2.5, 2.4, 0.7, 9.6],
    [2.5, 2.4, 0.7, 6.6], [1.3, 1.2, 0.5, 6], [1.3, 0.5, 1.2, 6], [3.7, 3.5, 1.2, 10.5], [1.7, 0.8, 1.5, 9],
    [4.1, 4, 0.9, 7.6], [4.1, 4, 0.9, 9.7], [4.1, 4, 0.9, 7.5], [4.1, 4, 0.9, 8.3], [1.3, 1.2, 0.5, 9], [4.1, 4, 0.9, 6.6],
    [1.7, 1.5, 0.8, 5], [1.7, 1.5, 0.8, 9], [1.3, 1.2, 0.5, 10], [4.1, 4, 0.9, 8.9], [4.1, 4, 0.9, 7.7], [1.7, 1.5, 0.8, 10],
    [4.1, 4, 0.9, 9.2], [4.1, 4, 0.9, 8.8], [1.3, 1.2, 0.5, 8], [1.7, 0.8, 1.5, 6], [1.3, 1.2, 0.5, 5], [1.7, 0.8, 1.5, 5],
    [1.7, 1.5, 0.8, 6], [1.7, 1.5, 0.8, 7], [1.7, 1.5, 0.8, 8.5], [1.3, 1.2, 0.5, 6.6], [1.3, 1.2, 0.5, 8.4],
    [1.3, 1.2, 0.5, 8.6], [3.7, 3.5, 1.2, 8], [3.7, 3.5, 1.2, 7],
  ].map(([l, a, b, R]) => ({ l, a, b, R })),
  example: { l: 5, a: 4, b: 3, R: 19.2 },
  dial: { tool: 'crank', from: 6, to: () => 15, step: 0.1, unit: PER_SECOND },
  given: [
    { key: 'l', name: 'длина жёлоба', unit: METRE, how: 'painted' },
    { key: 'a', name: 'жёлоб вбок', unit: METRE, how: 'painted' },
    { key: 'b', name: 'жёлоб вверх', unit: METRE, how: 'painted' },
    { key: 'R', name: 'путь до сетки', unit: METRE, how: 'painted' },
    { key: 'g', name: 'ускорение падения g', unit: { m: 1, s: -2 }, how: 'constant', of: () => TAUGHT_G },
  ],
  method: ({ l, a, b, R }, round) => {
    const aside = round(a / l), up = round(b / l), double = round(2 * aside * up)
    return [
      { name: 'доля вбок', sum: '{a} : {l}', value: aside, unit: {} },
      { name: 'доля вверх', sum: '{b} : {l}', value: up, unit: {} },
      { name: 'дважды обе доли', sum: '2 × {1} × {2}', value: double, unit: {} },
      { name: 'скорость', sum: '√({R} × {g} : {3})', value: round(Math.sqrt((R * TAUGHT_G) / double)), unit: PER_SECOND, answer: true },
    ]
  },
  // `at` is where the bundle is back at the height of the gutter's end, in metres from it; `aside` and `up` are the parts of its speed.
  outcome: ({ l, a, b }, set) => {
    const aside = (set * a) / l, up = (set * b) / l, time = (2 * up) / G
    return { at: aside * time, aside, up, time }
  },
  wins: ({ R }, { at }) => Math.abs(at - R) <= REACH + 1e-9,
  wrong: {
    onlyTheWayUp: ({ l, a, b, R }) => speedFor(R, (a * b) / l ** 2),
    wholeSpeedAside: ({ l, b, R }) => speedFor(R, (2 * b) / l),
    wholeSpeedUp: ({ l, a, R }) => speedFor(R, (2 * a) / l),
    notSplitAtAll: ({ R }) => speedFor(R, 2),
    noShares: ({ R }) => speedFor(R, 1),
    noRoot: ({ l, a, b, R }) => speedFor(R, (2 * a * b) / l ** 2) ** 2,
  },
}
