// The child's wagon is braked for some seconds, runs into a standing one and is coupled to it. From the blow on a clock runs:
// after `T` seconds a turning bridge stands level with the rails, and the pair has to be at its edge.
// The numbers of a night: `m1` the child's wagon with the child and `m2` the other one, in kg; `v` the speed before the brake in m/s,
// which the player has to measure; `d` metres from the blow to the bridge; `F` the force of the brake in newtons.
const METRE = { m: 1 }, SECOND = { s: 1 }, KILOGRAM = { kg: 1 }, SPEED = { m: 1, s: -1 }, IMPULSE = { kg: 1, m: 1, s: -1 }
// The way of the wagon is marked once, after this many seconds.
export const MARK = 2
// The pair may be so far from the edge of the bridge when it stands level, in metres.
export const REACH = 0.25
// The brake takes hold so far before the other wagon, in metres, and lets go at the blow at the latest.
export const ROOM = 6
const impulses = ({ m1, m2, v, d, T }) => ({ before: m1 * v, after: ((m1 + m2) * d) / T })
const braking = (q) => (impulses(q).before - impulses(q).after) / q.F

// A wagon that would need more than so many seconds from the brake to the other one only crawls: nobody waits for that blow.
const PATIENCE = 8
export const crawls = ({ m1, v, F }, { held, slowed }) => slowed > 0 && ROOM - v * held + (F * held * held) / 2 / m1 > PATIENCE * slowed

export const couple = {
  id: 'couple',
  draw: (r) => ({
    m1: r.from(70, 120, 5), m2: r.from(40, 150, 5), v: r.from(2.5, 4.5, 0.1), d: r.from(8, 12, 0.5), T: r.from(5, 12, 0.5), F: r.from(100, 300, 10),
  }),
  // As many metres as seconds would leave nothing to divide.
  allowed: (q) => {
    const t = braking(q)
    return q.d !== q.T && t >= 0.7 && q.v * t - (q.F * t * t) / 2 / q.m1 <= ROOM
  },
  first: [
    [75, 100, 4, 8, 10, 160], [100, 50, 4, 8, 5, 160], [100, 60, 3, 9, 12, 180], [90, 135, 4, 8, 10, 200],
    [105, 55, 4, 12, 6, 100], [100, 100, 3, 8, 10, 160], [70, 90, 4, 9, 12, 100], [100, 100, 4.5, 9, 6, 100],
    [100, 50, 4, 10.5, 7.5, 200], [70, 55, 2.7, 8, 10, 100], [100, 100, 2.9, 9, 12, 200], [100, 75, 4.1, 9, 7.5, 250],
    [90, 60, 4.5, 9, 10, 300], [120, 80, 3, 10, 8, 100], [70, 40, 2.5, 8, 10, 100], [70, 40, 4.3, 10, 5, 100],
    [100, 60, 4.4, 10, 8, 200], [100, 80, 4.4, 9, 6, 200], [110, 65, 3, 12, 10, 100], [80, 130, 3.5, 9, 10, 130],
    [100, 80, 3.3, 9, 10, 240], [100, 75, 3.9, 8, 10, 200], [100, 60, 3.8, 9, 12, 200], [110, 100, 3, 9, 10, 150],
    [100, 100, 4.1, 11, 10, 200], [100, 100, 4.1, 9, 12, 200], [100, 100, 4.4, 10.5, 7.5, 200], [100, 90, 3, 8, 9.5, 200],
    [80, 40, 3.6, 9, 10, 100], [100, 40, 3.5, 10.5, 7, 100], [80, 140, 3.7, 8, 10, 150], [100, 125, 3.9, 8, 10, 200],
    [95, 70, 3.6, 8, 10, 100], [100, 80, 4.3, 8, 10, 220], [120, 70, 3.1, 8, 10, 100], [120, 55, 3.5, 9, 7.5, 100],
    [70, 40, 3.1, 8, 10, 100], [100, 70, 2.7, 9, 10, 100], [100, 80, 3.8, 9, 10, 100], [100, 60, 3.7, 9, 10, 200],
    [100, 50, 2.6, 9, 10, 100], [100, 100, 4.3, 9, 12, 160], [120, 60, 2.5, 8, 10, 150], [120, 80, 3.5, 9, 12, 200],
    [80, 90, 4.5, 9, 10, 180], [80, 40, 3.3, 9.5, 10, 100], [80, 40, 3.3, 8, 10, 150], [80, 50, 3.7, 9, 7.5, 100],
  ].map(([m1, m2, v, d, T, F]) => ({ m1, m2, v, d, T, F })),
  example: { m1: 90, m2: 60, v: 4, d: 9, T: 6, F: 180 },
  sizes: { m1: [40, 200], m2: [20, 200], F: [50, 500] },
  dial: { tool: 'crank', from: 0, to: () => 3, step: 0.05, unit: SECOND },
  given: [
    { key: 'm1', name: 'твоя вагонетка вместе с тобой', unit: KILOGRAM, how: 'painted' },
    { key: 'm2', name: 'пустая вагонетка', unit: KILOGRAM, how: 'painted' },
    { key: 's', name: 'путь до метки', unknown: 'ещё не измерен', unit: METRE, how: 'measured', of: ({ v }) => MARK * v },
    { key: 'mark', name: 'время до метки', unit: SECOND, how: 'constant', of: () => MARK },
    { key: 'F', name: 'сила тормоза', unit: { kg: 1, m: 1, s: -2 }, how: 'painted' },
    { key: 'd', name: 'путь до моста', unit: METRE, how: 'painted' },
    { key: 'T', name: 'время от сцепки до моста', unit: SECOND, how: 'painted' },
  ],
  method: ({ m1, m2, v, d, T, F }, round) => {
    const speed = round((MARK * v) / MARK), slow = round(d / T), after = round(round(m1 + m2) * slow), before = round(m1 * speed), away = round(before - after)
    return [
      { name: 'скорость до тормоза', sum: '{s} : {mark}', value: speed, unit: SPEED },
      { name: 'нужная скорость пары', sum: '{d} : {T}', value: slow, unit: SPEED },
      { name: 'нужный импульс пары', sum: '({m1} + {m2}) × {2}', value: after, unit: IMPULSE },
      { name: 'импульс до тормоза', sum: '{m1} × {1}', value: before, unit: IMPULSE },
      { name: 'лишний импульс', sum: '{4} − {3}', value: away, unit: IMPULSE },
      { name: 'время торможения', sum: '{5} : {F}', value: round(away / F), unit: SECOND, answer: true },
    ]
  },
  // `held` is how long the brake has worked, `slowed` the speed after it, `pair` that of both together, `at` how far from the blow
  // they are when the bridge is level. A wagon that the brake has stopped never comes to the blow: all three are 0.
  outcome: ({ m1, m2, v, T, F }, set) => {
    const b = F / m1, left = v * v - 2 * b * ROOM, held = Math.min(set, left > 0 ? (v - Math.sqrt(left)) / b : v / b)
    const slowed = held < v / b ? v - b * held : 0, pair = (m1 * slowed) / (m1 + m2)
    return { held, slowed, pair, at: pair * T }
  },
  wins: ({ d }, { at }) => Math.abs(at - d) <= REACH + 1e-9,
  wrong: {
    noBrake: () => 0,
    blowForgotten: ({ m1, v, d, T, F }) => (m1 * (v - d / T)) / F,
    onlyTheOther: ({ m1, m2, v, d, T, F }) => (m1 * v - (m2 * d) / T) / F,
    pairFromTheStart: ({ m1, m2, v, d, T, F }) => ((m1 + m2) * (v - d / T)) / F,
    allTaken: ({ m1, v, F }) => (m1 * v) / F,
    speedForImpulse: ({ v, d, T }) => v - d / T,
  },
}
