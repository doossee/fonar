import { number } from '../lessons.js'

// Ink drawings for the notebook, one for each law, on a sheet of 336 by 128 points.
// The colours mean the same as in the lens: green is speed, amber is force, blue is weight.
const INK = '#0c0e0e', PAPER = '#e9ece8', SPEED = '#23764a', FORCE = '#9a5a00', WEIGHT = '#24648c'
const RAD = Math.PI / 180

const short = (v) => Math.round(v * 10) / 10
const list = (points) => points.map(([x, y]) => `${short(x)},${short(y)}`).join(' ')
const line = (points, { color = INK, width = 1.3, dash = 'none' } = {}) =>
  `<polyline points="${list(points)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`
const cut = (...points) => line(points, { color: PAPER, width: 0.9 })
const shape = (points, fill = INK) => `<polygon points="${list(points)}" fill="${fill}"/>`
const box = (x, y, w, h, fill) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill)
const disc = (x, y, r, fill = INK) => `<circle cx="${short(x)}" cy="${short(y)}" r="${r}" fill="${fill}"/>`
const say = (x, y, text, { color = INK, anchor = 'middle', angle = 0 } = {}) =>
  `<text transform="translate(${short(x)} ${short(y)}) rotate(${angle})" fill="${color}" text-anchor="${anchor}">${text}</text>`
const at = (x, y, content, { angle = 0, flip = 1, faint = 1 } = {}) =>
  `<g transform="translate(${short(x)} ${short(y)}) rotate(${short(angle)}) scale(${flip} 1)" opacity="${faint}">${content}</g>`
function arrow([x0, y0], [x1, y1], color, width = 2.4) {
  const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, head = Math.min(9, d * 0.6)
  const on = (s, side) => [x0 + ux * s - uy * side, y0 + uy * s + ux * side]
  return line([[x0, y0], on(d - head + 1, 0)], { color, width }) + shape([on(d, 0), on(d - head, 4), on(d - head, -4)], color)
}
const span = (x0, x1, y) => line([[x0, y], [x1, y]]) + line([[x0, y - 4], [x0, y + 4]]) + line([[x1, y - 4], [x1, y + 4]])
// Rough ground is hatched, smooth ground is a bare line.
function ground(x0, x1, y, rough = true) {
  const strokes = []
  if (rough) for (let x = x0 + 5; x < x1; x += 7) strokes.push(line([[x, y + 1], [x - 5, y + 6 + ((x * 7) % 3)]], { width: 0.9 }))
  return line([[x0, y], [x1, y]], { width: 2 }) + strokes.join('')
}

function crate(size) {
  const h = size / 2, i = h * 0.66
  return box(-h, -size, size, size) + cut([-i, -h - i], [i, -h - i], [i, -h + i], [-i, -h + i], [-i, -h - i], [i, -h + i])
}
// Cast iron: the ring stands in a notch.
function ironWeight(size) {
  const h = size / 2, n = h * 0.5, low = -size * 0.72
  const ring = `<circle cx="0" cy="${short(-size * 0.86)}" r="${short(size * 0.1)}" fill="none" stroke="${INK}" stroke-width="1.6"/>`
  return shape([[-h, 0], [-h, -size], [-n, -size], [-n, low], [n, low], [n, -size], [h, -size], [h, 0]]) + ring + say(0, -size * 0.2, '50', { color: PAPER })
}
const spokes = (x, y, r) => cut([x - r, y], [x + r, y]) + cut([x, y - r], [x, y + r])
const wheel = (x, y, r) => disc(x, y, r) + disc(x, y, r * 0.68, PAPER) + disc(x, y, r * 0.5) + spokes(x, y, r * 0.5)
const wagon = (w) => box(-w / 2, -14, w, 6) + cut([-w / 2 + 3, -11], [w / 2 - 3, -11]) + wheel(-w / 2 + 11, -5, 5) + wheel(w / 2 - 11, -5, 5)
// The hero stands on the point 0, 0 and looks to the right.
const child = ({ hands = [[1, -20], [9, -16]], legs = [-4, 4], lantern = true } = {}) => [
  ...legs.map((x) => line([[0, -11], [x * 0.7, -5], [x, -1]], { width: 3.6 }) + line([[x - 1.5, -1.1], [x + 3, -1.1]], { width: 2.4 })),
  shape([[-3.6, -23.5], [3.4, -23.5], [5, -16], [6, -8.6], [-6.2, -8.6], [-5, -17]]),
  line([[-3, -22.5], [-7.5, -18], [-8.6, -11.5]], { width: 2.4 }), line(hands, { width: 3 }), disc(0.4, -27, 4.6),
  `<path d="M-4.9 -27.4C-5.4 -34 6 -34.6 5.9 -27.8Z" fill="${INK}"/>`, cut([-5, -27.6], [6, -28]), disc(-1.4, -33.6, 1.9),
  lantern && line([[9, -16], [9, -13]], { width: 1 }) + box(5.8, -13.6, 6.4, 8.2) + box(7, -12.4, 4, 5.8, PAPER) + line([[9, -11], [9, -8]]),
].filter(Boolean).join('')
const boulder = [
  shape([[-21, -3], [-25, -14], [-22, -28], [-13, -40], [1, -44], [15, -40], [24, -28], [25, -13], [20, -2], [8, 1], [-10, 1]]),
  cut([-15, -36], [-8, -31], [-10, -25]), cut([17, -34], [12, -30], [14, -25]), cut([-17, -8], [-10, -5]), say(0, -13, '300 кг', { color: PAPER }),
].join('')

function belts() {
  const y = 92, k = 34, x = 108, step = x + 2.6 * k, end = x + 4.1 * k
  const lugs = Array.from({ length: 16 }, (_, i) => box(72 + i * 12, y - 1.5, 6, 3))
  return [
    `<rect x="60" y="${y}" width="210" height="18" rx="9" fill="none" stroke="${INK}" stroke-width="2.6"/>`, ...lugs,
    wheel(69, y + 9, 6), wheel(261, y + 9, 6), wheel(133, y + 9, 4), wheel(197, y + 9, 4), at(88, y - 1, child({ legs: [-7, 7] })),
    arrow([x, 32], [step, 32], SPEED), arrow([step + 2, 32], [end, 32], SPEED), arrow([x, 56], [end, 56], SPEED, 3.4),
    say((x + step) / 2, 24, `шаг ${number(2.6)}`, { color: SPEED }), say((step + end) / 2, 24, `лента ${number(1.5)}`, { color: SPEED }),
    say((x + end) / 2, 73, `вместе ${number(4.1)} м/с`, { color: SPEED }),
  ]
}
function cart() {
  const on = (m) => 26 + m * 16, seconds = [[0, 0], [0.75, 1.5], [3, 3], [6.75, 4.5], [12, 6], [16.5, 3], [18, 0]]
  const cabin = [
    line([[-7, -27], [-7, -14]]), line([[7, -27], [7, -14]]), box(-12, -4, 24, 4),
    line([[-11, -4], [-11, -14], [11, -14], [11, -4]]), wheel(-7, -29, 3), wheel(7, -29, 3),
  ].join('')
  return [
    line([[8, 13], [330, 13]], { width: 2.6 }), at(on(0), 45, cabin, { faint: 0.35 }), at(on(18), 45, cabin),
    shape([[on(12) - 7, 13], [on(12) + 7, 13], [on(12) + 4, 21], [on(12) - 4, 21]]), say(on(12), 36, 'тормоз', { color: FORCE }), ground(8, 330, 98),
    ...seconds.map(([m, v]) => disc(on(m), 90, 2.6) + (v ? arrow([on(m), 80], [on(m + v / 2), 80], SPEED) : '')),
    say(on(6), 66, 'каждую секунду быстрее', { color: SPEED }), say(on(15), 66, 'медленнее', { color: SPEED }),
    say(on(0), 120, '0'), say(on(12), 120, '12 м'), say(on(18), 120, '18 м'),
  ]
}
function sliding() {
  const x0 = 96
  const row = (y, speed, label) => {
    const stop = x0 + 44 * speed ** 2
    return [
      ground(8, x0, y, false), ground(x0, 328, y), at(26, y - 1, crate(22)),
      arrow([40, y - 12], [40 + 21 * speed, y - 12], SPEED), say(14, y - 29, label, { color: SPEED, anchor: 'start' }),
      at(stop, y - 1, crate(22)), arrow([stop - 14, y - 12], [stop - 38, y - 12], FORCE), line([[x0, y - 26], [x0, y + 8]], { dash: '3 3' }),
      span(x0, stop, y + 15), say(stop + 7, y + 19, `путь ${speed ** 2}`, { anchor: 'start' }),
    ].join('')
  }
  return [row(40, 1, 'скорость 1'), row(100, 2, 'скорость 2'), say(x0 + 6, 11, 'дальше есть трение', { color: FORCE, anchor: 'start' })]
}
function weight() {
  const mark = (a, r0) => [[Math.sin(a) * r0, 25 - Math.cos(a) * r0], [Math.sin(a) * 9, 25 - Math.cos(a) * 9]]
  const scales = (angle) => [
    box(-34, 0, 68, 5), box(-5, 5, 10, 8), shape([[-30, 13], [30, 13], [36, 36], [-36, 36]]), disc(0, 25, 10, PAPER),
    ...[-2, -1, 0, 1, 2].map((a) => line(mark(a, 7))), line([[0, 25], [Math.sin(angle) * 8, 25 - Math.cos(angle) * 8]], { width: 1.8 }),
  ].join('')
  const stars = [[196, 18], [208, 50], [228, 10], [300, 14], [318, 44], [306, 68], [186, 76], [276, 7]]
  return [
    at(74, 75, scales(1.6)), at(74, 75, boulder), arrow([116, 31], [116, 81], WEIGHT, 3),
    say(124, 59, '2940 Н', { color: WEIGHT, anchor: 'start' }), say(74, 126, 'на Земле'),
    ...stars.map(([x, y]) => line([[x - 3, y], [x + 3, y]], { width: 1 }) + line([[x, y - 3], [x, y + 3]], { width: 1 })),
    at(256, 75, scales(-2)), at(256, 57, boulder, { angle: -14 }),
    say(298, 93, '0 Н', { color: WEIGHT, anchor: 'start' }), say(256, 126, 'в космосе'),
  ]
}
function push() {
  const y = 88, touch = 135
  return [
    ground(8, 328, y), at(98, y - 1, wagon(76)), at(touch - 12, y - 15, ironWeight(24)), at(touch - 37, y - 15, ironWeight(24)), at(190, y - 1, wagon(76)),
    at(touch + 27, y - 15, child({ hands: [[1, -20], [27, -18]], legs: [-9, 3], lantern: false }), { flip: -1 }),
    arrow([touch - 5, 32], [touch - 65, 32], FORCE, 3), arrow([touch + 5, 32], [touch + 65, 32], FORCE, 3),
    say(touch - 35, 22, '300 Н', { color: FORCE }), say(touch + 35, 22, '300 Н', { color: FORCE }),
    arrow([98, 110], [66, 110], SPEED), arrow([190, 110], [254, 110], SPEED), say(98, 126, '140 кг'), say(216, 126, '70 кг, вдвое быстрее'),
  ]
}
function flight() {
  // In equal times a falling body passes 1, 3, 5 parts of the way, whatever its speed forwards.
  const k = 29, x0 = 94, y0 = 22, parts = [0, 1, 2, 3], drop = (i) => y0 + (i / 3) ** 2 * 3.14 * k, far = (v, i) => x0 + v * i * (0.8 / 3) * k
  const path = (v) => line(Array.from({ length: 19 }, (_, i) => [far(v, i / 6), drop(i / 6)]), { width: 1, dash: '2 3' })
  return [
    shape([[0, y0 + 6], [x0 - 10, y0 + 6], [x0 - 12, 60], [x0 - 9, 121], [0, 121]]),
    cut([6, 37], [40, 36]), cut([28, 60], [66, 62]), cut([10, 92], [44, 90]),
    ground(x0 - 9, 330, 119, false), ...parts.slice(1).map((i) => line([[x0, drop(i)], [far(7.5, i), drop(i)]], { width: 0.8, color: '#7d8481' })),
    path(5), path(7.5), ...[0, 5, 7.5].flatMap((v) => parts.map((i) => at(far(v, i), drop(i) + 5, crate(10)))),
    arrow([x0 + 10, 9], [x0 + 56, 9], SPEED), say(x0 + 64, 13, 'вперёд ровно', { color: SPEED, anchor: 'start' }),
    say(284, 90, 'упали', { anchor: 'start' }), say(284, 105, 'вместе', { anchor: 'start' }),
  ]
}
function slope() {
  const k = 27, n = 0.055, x0 = 52, y0 = 112, post = x0 + 4 * k, on = (m, off) => [x0 + m * 0.8 * k - 0.6 * off, y0 - m * 0.6 * k - 0.8 * off]
  const from = on(2.6, 15), to = (dx, dy) => [from[0] + dx * n, from[1] + dy * n]
  const down = to(0, 785), along = to(-471 * 0.8, 471 * 0.6), into = to(628 * 0.6, 628 * 0.8)
  return [
    ground(8, 328, y0), line([[x0, y0], [post, y0 - 3 * k]], { width: 3 }),
    line([[post, y0], [post, y0 - 3 * k - 6]], { width: 3 }), wheel(post + 5, y0 - 3 * k - 9, 6),
    line([on(3.4, 11), [post + 1, y0 - 3 * k - 14]]), at(...on(2.6, 0), wagon(38) + at(0, -14, crate(16)), { angle: -Math.atan2(3, 4) / RAD }),
    line([along, down, into], { width: 0.9, dash: '3 2' }), arrow(from, into, INK, 1.6), arrow(from, down, WEIGHT, 3), arrow(from, along, FORCE, 3),
    line([[post + 11, y0 - 3 * k - 9], [post + 11, 62]]), box(post + 4, 62, 44, 3), box(post + 4, 102, 44, 4),
    line([[post + 5, 62], [post + 5, 104]]), line([[post + 47, 62], [post + 47, 104]]),
    at(post + 26, 102, child()), say(...on(4.15, 27), '5 м', { angle: -36.9 }), say(post - 9, 74, '3 м', { anchor: 'end' }),
    say(along[0] - 6, along[1] + 2, '471 Н', { color: FORCE, anchor: 'end' }),
    say(down[0] + 12, down[1] + 6, '785 Н', { color: WEIGHT, anchor: 'start' }),
    arrow([post + 62, 74], [post + 62, 74 + 392 * n], WEIGHT, 3), say(post + 70, 89, '392 Н', { color: WEIGHT, anchor: 'start' }),
  ]
}
function swing() {
  const px = 79, py = 14, L = 80, wide = 0.5, seat = (a) => [px + Math.sin(a) * L, py + Math.cos(a) * L]
  const hang = (a, faint) => {
    const [x, y] = seat(a)
    return at(0, 0, [-10, 10].map((dx) => line([[px + dx, py], [x + dx, y]], { width: 1.6 })).join('') + box(x - 15, y, 30, 4), { faint })
  }
  const x0 = 176, period = 34, mid = 56
  const wave = Array.from({ length: 137 }, (_, x) => [x0 + x, mid - Math.sin((x / period) * 2 * Math.PI) * (4 + x * 0.25)])
  return [
    line([[8, 12], [150, 12]], { width: 4 }), line([[16, 12], [16, 118]], { width: 4 }),
    line([[142, 12], [142, 118]], { width: 4 }), ground(8, 150, 118),
    line(Array.from({ length: 13 }, (_, i) => seat(-wide + (i * wide) / 6)), { dash: '3 3' }),
    hang(-wide, 0.3), hang(0, 0.3), hang(wide, 1), say(122, 44, '3 м'),
    say(248, 12, 'размах растёт'), line([[x0, mid], [326, mid]], { width: 0.9 }), line(wave, { width: 2 }),
    ...[0, 1, 2, 3].map((i) => arrow([x0 + 2 + i * period, 112], [x0 + 2 + i * period, 96], FORCE)),
    say(250, 126, `толчок раз в ${number(3.5)} с`, { color: FORCE }),
  ]
}
function circle() {
  const x = 68, y = 64, r = 46, turn = (a, far) => [x + Math.sin(a) * far, y - Math.cos(a) * far], quarter = Math.PI / 2
  const rider = (a, faint) => at(...turn(a, r + 8), box(-13, -3, 26, 3) + line([[-12, 0], [-12, -12]], { width: 2 }) + line([[12, 0], [12, -12]], { width: 2 }) + at(0, -3, child()), { angle: a / RAD + 180, faint })
  const [sx, sy] = turn(quarter, r)
  return [
    ground(8, 328, 122), ...[56, 40].map((far) => line(Array.from({ length: 49 }, (_, i) => turn((i / 24) * Math.PI, far)), { width: far === 56 ? 2 : 1 })),
    ...[0, 1, 2, 3, 4, 5].map((i) => line([[x, y], turn(0.52 + (i * Math.PI) / 3, 40)], { width: 0.8 })), disc(x, y, 5),
    rider(Math.PI, 0.3), rider(Math.PI * 1.28, 0.3), rider(quarter, 1),
    arrow([sx - 6, sy], [sx - 40, sy], FORCE, 3), arrow([sx + 2, sy - 10], [sx + 2, sy - 60], SPEED, 3),
    say(sx + 13, 20, 'без пола: прямо, по касательной', { color: SPEED, anchor: 'start' }),
    say(sx + 26, 68, 'пол толкает к центру', { color: FORCE, anchor: 'start' }),
  ]
}
function orbit() {
  const x = 82, y = 60, r = 48, on = (a, far = r) => [x + Math.cos(a) * far, y + Math.sin(a) * far], half = Array.from({ length: 41 }, (_, i) => on(Math.PI * (1 - i / 40)))
  const places = [0.95, 0.62, 0.3].map((k) => Math.PI * k), ahead = (a, far) => [on(a)[0] + Math.sin(a) * far, on(a)[1] - Math.cos(a) * far]
  const base = 104, from = 206, metre = 26, high = (m) => base - 320 / (m * m), graph = Array.from({ length: 31 }, (_, i) => 1.86 + i * 0.071)
  const bar = (m, pull) => arrow([from + m * metre, base - 1], [from + m * metre, high(m)], FORCE, 3.4) + say(from + m * metre + 9, high(m) + 9, pull, { color: FORCE, anchor: 'start' })
  return [
    line(half, { width: 1, dash: '3 3' }), disc(x, y, 7), cut([x - 4, y - 3], [x + 1, y], [x - 1, y + 4]), cut([x + 2, y - 5], [x + 5, y + 1]),
    ...[-1, 1].map((side) => line([[x + side * r, 14], [x + side * r, y]], { width: 2.4 })),
    ...places.map((a) => arrow(on(a), on(a, r - 24), FORCE) + arrow(on(a), ahead(a, 34), SPEED) + disc(...on(a), 3.6)),
    say(x, 126, 'падает и промахивается'),
    line([[from, 12], [from, base], [330, base]], { width: 1.6 }), disc(from, base, 6), line(graph.map((m) => [from + m * metre, high(m)]), { width: 1, dash: '2 3' }),
    bar(2, '20'), bar(4, '5'), say(from + 2 * metre, 119, '2 м'), say(from + 4 * metre, 119, '4 м'),
  ]
}
function blow() {
  const base = 108, springs = (x) => [-19, 19].map((dx) => line(Array.from({ length: 7 }, (_, i) => [x + dx + (i % 2 ? 3 : -3), base - i * 3]), { width: 1.2 })).join('')
  const drum = (x, top) => at(x, top, [
    shape([[-24, 0], [24, 0], [21, 18], [-21, 18]]), cut([-23, 4], [23, 4]), cut([-21, 14], [21, 14]), cut([-22, 4], [-14, 14], [-7, 4], [0, 14], [7, 4], [14, 14], [22, 4]),
    ...[-7, 7].map((dx) => box(dx - 5, 21, 10, 9) + line([[dx, 18], [dx, 21]])),
  ].join(''))
  const [a, b, c] = [58, 162, 268], rest = base - 40, arms = { hands: [[1, -20], [7, -30]] }
  return [
    ground(8, 328, base, false), springs(a), springs(b), springs(c), drum(a, 48), at(a, 48, child()), drum(b, rest), at(b, rest - 5, child()), drum(c, rest), at(c, 44, child(arms)),
    arrow([a - 34, 52], [a - 34, 76], SPEED), arrow([a + 34, 20], [a + 34, 44], SPEED), arrow([b - 34, 92], [b - 34, 68], SPEED), arrow([b + 34, 36], [b + 34, 60], SPEED),
    arrow([c + 34, 58], [c + 34, 10], SPEED), say(a, 125, 'падают вместе'), say(b, 125, 'барабан вверх'), say(c, 125, 'отдал всё'),
  ]
}
function lever() {
  const k = 44, x = 118, y = 76, tilt = 5, far = 3.6, on = (m) => [x + m * k * Math.cos(tilt * RAD), y + m * k * Math.sin(tilt * RAD)]
  const stone = [
    shape([[-17, 0], [-19, -14], [-15, -27], [-5, -32], [9, -31], [17, -22], [18, 0]]),
    cut([-12, -25], [-5, -24], [-3, -30]), say(0, -10, '130', { color: PAPER }),
  ].join('')
  const [sx, sy] = on(-1), [cx, cy] = on(far)
  return [
    ground(8, 328, 112), shape([[x - 20, 112], [x - 13, 94], [x - 9, 94], [x - 4, y], [x + 4, y], [x + 9, 94], [x + 13, 94], [x + 20, 112]]),
    at(x, y, box(-1.7 * k, -4, 5.9 * k, 8) + cut([-1.6 * k, 0], [3.9 * k, -0.6]) + at(-k, -4, stone) + at(far * k, -4, crate(22)), { angle: tilt }),
    disc(x, y, 3, PAPER),
    arrow([sx, sy + 5], [sx, sy + 34], WEIGHT, 3), arrow([cx, cy + 5], [cx, cy + 14], WEIGHT, 3),
    span(sx, x, 24), span(x, cx, 24), say((sx + x) / 2, 16, '1 м'), say((x + cx) / 2, 16, `${number(far)} м`), say(cx, 56, '40 кг'),
    line([[x, 24], [x, y - 8]], { dash: '2 3', width: 0.9 }), line([[cx, 24], [cx, 43]], { dash: '2 3', width: 0.9 }),
  ]
}

const SKETCHES = {
  belts: [belts, 'Скорость шага и скорость ленты складываются'],
  cart: [cart, 'Метки каждую секунду: сначала всё дальше друг от друга, потом всё ближе'],
  crate: [sliding, 'Ящик вдвое быстрее, а тормозной путь вчетверо длиннее'],
  weight: [weight, 'Валун на весах на Земле и в космосе'],
  push: [push, 'Равные силы толкают две вагонетки в разные стороны'],
  throw: [flight, 'Уроненный и брошенные ящики падают на землю вместе'],
  slope: [slope, 'Вес вагонетки на склоне делится на две части'],
  swing: [swing, 'Толчки в такт раскачивают качели всё сильнее'],
  wheel: [circle, 'Пол ковша толкает к центру, а без пола тело летит по касательной'],
  star: [orbit, 'Тело летит мимо звезды и падает на неё, а вдвое дальше притяжение вчетверо слабее'],
  drum: [blow, 'Барабан отскакивает первым, отдаёт всё движение ребёнку и останавливается'],
  lever: [lever, 'Большой камень рядом с опорой и малый груз далеко от неё'],
}
export function sketchOf(id) {
  const [draw, name] = SKETCHES[id], sheet = document.createElement('template')
  sheet.innerHTML = `<svg viewBox="0 0 336 128" role="img" aria-label="${name}">${draw().join('')}</svg>`
  return sheet.content.firstChild
}
