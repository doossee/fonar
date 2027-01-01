import { ironDial } from './irons.js'

// The child on one wagon pushes another away. One has to reach the gate at the moment in which the other reaches the bell.
// The numbers of a night: `own` is the child's wagon in kg, `gate` and `bell` the ways in metres. The other wagon carries irons.
const METRE = { m: 1 }, KILOGRAM = { kg: 1 }
export const CHILD = 35, EMPTY = 40
// From the bell to the gate it is always as far: only the place of the push moves.
export const TRACK = 15
// The other wagon may be so far from the bell when the child's one touches the gate, in metres.
export const REACH = 0.08

export const push = {
  id: 'push',
  draw: (r) => {
    const bell = r.from(4, 9, 0.1)
    return { own: r.from(30, 95, 1), gate: +(TRACK - bell).toFixed(1), bell }
  },
  first: [
    [35, 10, 5], [30, 10, 5], [45, 9, 6], [45, 7, 8], [40, 10, 5], [65, 9, 6], [55, 9, 6], [31, 9, 6], [31, 10, 5],
    [34, 10, 5], [35, 9, 6], [33, 10, 5], [32, 10, 5], [37, 9, 6], [51, 9, 6], [49, 9, 6], [47, 10, 5], [37, 10, 5],
    [41, 9, 6], [61, 7, 8], [43, 9, 6], [39, 10, 5], [42, 10, 5], [47, 9, 6], [55, 6, 9], [85, 7, 8], [77, 7, 8], [65, 7, 8],
    [70, 6, 9], [30, 7.2, 7.8], [41, 7, 8], [37, 6, 9], [49, 7, 8], [93, 7, 8], [31, 6, 9], [70, 8, 7], [55, 7, 8],
    [75, 8.4, 6.6], [46, 6, 9], [64, 6, 9], [61, 6, 9], [49, 6, 9], [73, 7, 8], [49, 8, 7], [52, 6, 9], [58, 6, 9],
    [42, 8, 7], [43, 6, 9],
  ].map(([own, gate, bell]) => ({ own, gate, bell })),
  example: { own: 16, gate: 10, bell: 5 },
  dial: ironDial,
  given: [
    { key: 'own', name: 'твоя вагонетка', unit: KILOGRAM, how: 'painted' },
    { key: 'child', name: 'твоя масса', unit: KILOGRAM, how: 'constant', of: () => CHILD },
    { key: 'gate', name: 'путь до ворот', unit: METRE, how: 'painted' },
    { key: 'bell', name: 'путь до колокола', unit: METRE, how: 'painted' },
    { key: 'empty', name: 'вторая вагонетка без гирь', unit: KILOGRAM, how: 'constant', of: () => EMPTY },
  ],
  method: ({ own, gate, bell }, round) => {
    const mine = round(own + CHILD), product = round(mine * gate), other = round(product / bell)
    return [
      { name: 'твоя сторона', sum: '{own} + {child}', value: mine, unit: KILOGRAM },
      { name: 'твоя сторона × твой путь', sum: '{1} × {gate}', value: product, unit: { kg: 1, m: 1 } },
      { name: 'вся вторая сторона', sum: '{2} : {bell}', value: other, unit: KILOGRAM },
      { name: 'масса гирь', sum: '{3} − {empty}', value: round(other - EMPTY), unit: KILOGRAM, answer: true },
    ]
  },
  // `at` is how far the other wagon has come when the child's one touches the gate; it may be past the bell.
  outcome: ({ own, gate }, set) => ({ at: (gate * (own + CHILD)) / (set + EMPTY) }),
  wins: ({ bell }, { at }) => Math.abs(at - bell) <= REACH + 1e-9,
  wrong: {
    equalSides: ({ own }) => own + CHILD - EMPTY,
    upsideDown: ({ own, gate, bell }) => ((own + CHILD) * bell) / gate - EMPTY,
    wagonForgotten: ({ own, gate, bell }) => ((own + CHILD) * gate) / bell,
    childForgotten: ({ own, gate, bell }) => (own * gate) / bell - EMPTY,
    differenceOfWays: ({ own, gate, bell }) => own + CHILD + gate - bell - EMPTY,
  },
}
