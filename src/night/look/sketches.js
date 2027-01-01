import { number } from '../lessons.js'
import { FORMER } from './formersketches.js'
import { arrow, at, boulder, box, child, crate, cut, disc, FORCE, ground, INK, ironWeight, line, LIT, PAPER, plate, RAD, rock, say, shape, short, span, SPEED, wagon, WEIGHT, wheel } from './sketchparts.js'

// Ink drawings for the notebook, one for each law, on a sheet of 336 by 128 points.
// The colours mean the same as in the lens: green is speed, amber is force, blue is weight.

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
// Speed over time: evenly up to the shoe, evenly down after it. The area under the line is the way.
function ride() {
  const base = 104, top = 20, from = 44, shoe = 194, stop = 294, half = (base + top) / 2
  const shade = (x0, x1, height) => Array.from({ length: Math.floor((x1 - x0) / 7) }, (_, i) => x0 + 7 * (i + 0.6))
    .map((x) => line([[x, base - 2], [x, base - height(x)]], { width: 0.6, dash: '1.5 3' })).join('')
  return [
    shade(from, shoe, (x) => ((base - top) * (x - from)) / (shoe - from)), shade(shoe, stop, (x) => ((base - top) * (stop - x)) / (stop - shoe)),
    arrow([from, base], [from, 6], INK, 1.3), arrow([from, base], [330, base], INK, 1.3),
    line([[from, base], [shoe, top]], { color: SPEED, width: 3 }), line([[shoe, top], [stop, base]], { color: FORCE, width: 3 }),
    line([[shoe, top], [shoe, base]], { dash: '4 3' }), line([[from, half], [stop + 8, half]], { dash: '3 4', width: 1 }),
    say(from - 8, 14, 'v', { anchor: 'end' }), say(from - 6, half + 5, 'v : 2', { anchor: 'end' }), say(312, base + 17, 'время'),
    say(108, 50, 'разгон', { color: SPEED, angle: -29 }), say(256, 50, 'тормоз', { color: FORCE, angle: 40 }), say(shoe, base + 17, 'колодка'),
    plate(152, base - 24, 'путь'), plate(152, base - 8, 'разгона'), plate(222, base - 24, 'путь'), plate(230, base - 8, 'торможения'),
  ]
}
// The way of the box over time: slower on the first belt, faster on the second, and at its end the hatch. Drawn to scale.
function meeting() {
  const [x0, y0] = [62, 100], at = (seconds, metres) => [x0 + seconds * 27, y0 - metres * 5.6], start = at(0, 0), seam = at(5, 7), hatch = at(8, 14.5)
  return [
    arrow(start, [x0, 5], INK, 1.3), arrow(start, [318, y0], INK, 1.3), say(x0 - 8, 16, 'путь', { anchor: 'end' }), say(320, y0 - 7, 'время', { anchor: 'end' }),
    line([seam, [seam[0], y0]], { dash: '4 3', width: 1 }), line([seam, [x0, seam[1]]], { dash: '4 3', width: 1 }), line([hatch, [hatch[0], y0]], { dash: '4 3', width: 1 }),
    line([start, seam, hatch], { color: SPEED, width: 3 }), disc(...seam, 3.4), disc(...hatch, 7), disc(...hatch, 5.4, PAPER), disc(...hatch, 2.6, SPEED),
    say(hatch[0] + 13, hatch[1] + 5, 'люк', { anchor: 'start' }), say(152, 91, 'медленнее', { color: SPEED, angle: -16 }), say(226, 34, 'быстрее', { color: SPEED, angle: -27 }),
    span(x0, seam[0] - 1, y0 + 9), span(seam[0] + 1, hatch[0], y0 + 9), say((x0 + seam[0]) / 2, y0 + 24, 'первая лента'), say((seam[0] + hatch[0]) / 2, y0 + 24, 'вторая лента'),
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
function winch() {
  const low = 112, x = 62, drum = 118, head = 14, part = 24, tail = 116, up = 226, down = 290, hold = 66
  const upTo = tail - hold - part, dark = tail - hold
  const cabin = [box(-19, -4, 38, 4), box(-19, -46, 38, 4), box(-19, -46, 3, 44), box(16, -46, 3, 44), line([[0, -46], [0, -52]], { width: 2 }), at(-2, -4, child({ hands: [[1, -20], [9, -23]], lantern: false }))].join('')
  const hatch = Array.from({ length: 3 }, (_, i) => line([[up - 6, dark - 1 - i * 5], [up + 6, dark - 6 - i * 5]], { color: FORCE, width: 1 }))
  return [
    line([[x - 27, low + 8], [x - 27, 6]], { width: 3 }), line([[x + 27, low + 8], [x + 27, 6]], { width: 3 }), line([[x - 32, 7], [drum + 12, 7]], { width: 3 }),
    wheel(x + 7, head, 6), wheel(drum - 5, head, 6), line([[x, 44], [x, head], [x + 7, head - 6], [drum - 5, head - 6], [drum + 1, head], [drum + 1, 96]], { width: 1.6 }),
    at(x, 96, cabin), wheel(drum - 10, 99, 11), line([[drum - 24, 113], [drum + 6, 113]], { width: 3 }), ground(8, 150, low + 8),
    box(up - 5, dark, 10, hold, FORCE), box(up - 6, upTo + 6, 12, dark - upTo - 6, PAPER), line([[up - 6, dark], [up - 6, upTo + 6], [up + 6, upTo + 6], [up + 6, dark]], { color: FORCE, width: 1.4 }),
    ...hatch, shape([[up, upTo - 8], [up - 11, upTo + 6], [up + 11, upTo + 6]], FORCE),
    box(down - 5, tail - hold, 10, hold - 12, WEIGHT), shape([[down, tail], [down - 11, tail - 13], [down + 11, tail - 13]], WEIGHT),
    line([[up + 8, dark], [down + 12, dark]], { dash: '3 3', width: 1 }),
    say(up, 11, 'канат', { color: FORCE }), say(up - 14, dark + 36, 'держит', { color: FORCE, anchor: 'end' }), say(up - 14, dark - 8, 'разгоняет', { color: FORCE, anchor: 'end' }),
    say(down, dark - 22, 'сила', { color: WEIGHT }), say(down, dark - 8, 'тяжести', { color: WEIGHT }),
  ]
}
function push() {
  const high = 51, low = 118, start = 158, unit = 33, stone = (x) => at(x, -15, ironWeight(13).replace(/<text.*<\/text>/, ''))
  const heavy = wagon(58) + stone(-16) + stone(0) + stone(16)
  const light = (x, hands) => wagon(58) + at(x, -14, child({ hands, legs: [-7, 4], lantern: false }), { flip: -1 })
  return [
    ground(8, 328, high, false), at(start - 32, high - 1, heavy), at(start + 32, high - 1, light(-8, [[1, -20], [27, -17]])),
    line([[start - 5, high - 15], [start - 5, high - 38]], { width: 2.4 }),
    arrow([start - 3, high + 12], [start - 58, high + 12], FORCE, 3), arrow([start + 3, high + 12], [start + 58, high + 12], FORCE, 3),
    ground(8, 328, low, false), at(start - 32 - 2 * unit, low - 1, heavy), at(start + 32 + 3 * unit, low - 1, light(4, [[1, -20], [9, -14]])),
    span(start - 2 * unit, start, low - 10), span(start, start + 3 * unit, low - 10),
    say(start - unit, low - 18, 'её путь'), say(start + 1.5 * unit, low - 18, 'твой путь'),
  ]
}
// Two boxes leave the end of a belt at the same moment. In equal times both pass 1, 3, 5 and 7 parts of the way down.
function flight() {
  const x0 = 104, y0 = 18, part = 5.9, step = 37, dropped = x0 + 5, deep = (i) => y0 + part * i * i, far = (i) => dropped + step * i
  const times = [0, 1, 2, 3, 4], pale = (x, i) => at(x, deep(i), crate(8), { faint: 0.42 + 0.145 * i }), low = deep(4)
  return [
    shape([[0, y0 + 16], [56, y0 + 16], [51, 70], [55, 126], [0, 126]]), cut([6, 52], [34, 50]), cut([20, 78], [46, 80]), cut([8, 104], [36, 102]),
    line([[60, y0 + 30], [84, y0 + 13]], { width: 2.4 }), line([[54, y0 + 33], [62, y0 + 28]], { width: 2.4 }),
    `<rect x="6" y="${y0 + 1}" width="${x0 - 10}" height="11" rx="5.5" fill="none" stroke="${INK}" stroke-width="2.2"/>`, wheel(12, y0 + 6.5, 3.6), wheel(x0 - 10, y0 + 6.5, 3.6), wheel(53, y0 + 6.5, 2.4),
    ...times.slice(1).map((i) => line([[dropped + 8, deep(i) - 4], [far(i) - 8, deep(i) - 4]], { width: 1, dash: '3 3', color: '#5c6461' })),
    ...times.slice(1).map((i) => pale(dropped, i)), ...times.map((i) => pale(far(i), i) + arrow([far(i) + 6, deep(i) - 4], [far(i) + 26, deep(i) - 4], SPEED)),
    say(dropped - 9, low, 'уронили', { anchor: 'end' }), say(far(4) - 2, low - 17, 'бросили', { anchor: 'start' }),
    line([[x0 + 208, y0], [x0 + 208, low]]), line([[x0 + 204, y0], [x0 + 212, y0]]), line([[x0 + 204, low], [x0 + 212, low]]), say(x0 + 217, 68, 'h', { anchor: 'start' }),
    span(dropped, far(4), low + 9), plate((dropped + far(4)) / 2, low + 13, ' x '),
  ]
}
// A bundle leaves a gutter: its arrow to the side stays equal, the one up becomes shorter, is gone at the top and grows downwards.
function sling() {
  // The arrows, the arc and the gutter all keep to 4 to the side and 3 up.
  const x0 = 100, y0 = 58, foot = [x0 - 72, y0 + 54], end = x0 + 180, aside = 25, first = (aside * 3) / 4
  const times = [0, 1, 2, 3, 4], far = (i) => x0 + ((end - x0) * i) / 4, high = (i) => y0 - ((end - x0) * 3 * i * (4 - i)) / 64, up = (i) => first * (1 - i / 2)
  const angle = (Math.atan2(y0 - foot[1], x0 - foot[0]) * 180) / Math.PI, long = Math.hypot(x0 - foot[0], y0 - foot[1])
  const bundle = (x, y, faint) => at(x, y, `<circle r="4.8" fill="${INK}"/>` + line([[-5, -7], [0, -4], [6, -8]], { width: 2.2 }), { faint })
  const arc = Array.from({ length: 25 }, (_, k) => [far(k / 6), high(k / 6)])
  return [
    at(...foot, `<g transform="rotate(${angle.toFixed(1)})"><rect x="0" y="4" width="${long.toFixed(1)}" height="6" fill="${INK}"/></g>`),
    line([foot, [x0, foot[1]]], { dash: '2 3', width: 1.5 }), line([[x0, foot[1]], [x0, y0 + 4]], { dash: '2 3', width: 1.5 }),
    say((foot[0] + x0) / 2 - 14, (foot[1] + y0) / 2 - 10, '5 м', { anchor: 'middle' }), say((foot[0] + x0) / 2, foot[1] + 13, '4 м', { anchor: 'middle' }), say(x0 + 5, y0 + 32, '3 м', { anchor: 'start' }),
    line([[x0, y0], [end - 15, y0]], { width: 1, dash: '4 4', color: '#5c6461' }), line(arc, { width: 1, dash: '2 4', color: '#5c6461' }),
    line([[end - 15, y0], [end - 9, y0 + 21], [end + 9, y0 + 21], [end + 15, y0]], { width: 1.4 }), line([[end - 15, y0], [end + 15, y0]], { width: 2.6 }),
    ...[-7, 0, 7].map((d) => line([[end + d * 1.4, y0], [end + d * 0.8, y0 + 21]], { width: 0.8 })), line([[end - 12, y0 + 11], [end + 12, y0 + 11]], { width: 0.8 }),
    line([[end + 40, y0 - 3], [end + 40, 124]], { width: 3 }), line([[end + 13, y0], [end + 40, y0]], { width: 2.4 }),
    ...times.map((i) => bundle(far(i), high(i), i === 0 ? 1 : 0.62)),
    ...times.map((i) => arrow([far(i) + 6, high(i)], [far(i) + 6 + aside, high(i)], SPEED)),
    ...times.filter((i) => i !== 2).map((i) => arrow([far(i), high(i) - Math.sign(up(i)) * 7], [far(i), high(i) - Math.sign(up(i)) * 7 - up(i)], SPEED)),
    span(x0, end, y0 + 40), plate((x0 + end) / 2, y0 + 44, ' R '),
  ]
}
// On the left the weight of the cart and its two parts, on the right the squares on the sides of the same triangle, tile by tile.
function slope() {
  const k = 25, x0 = 44, y0 = 116, post = x0 + 4 * k, head = y0 - 3 * k, on = (m, off) => [x0 + m * 0.8 * k - 0.6 * off, y0 - m * 0.6 * k - 0.8 * off]
  const from = on(2.7, 13), whole = 50, to = (dx, dy) => [from[0] + dx * whole, from[1] + dy * whole]
  const down = to(0, 1), along = to(-0.6 * 0.8, 0.6 * 0.6), into = to(0.8 * 0.6, 0.8 * 0.8)
  const t = 9, corner = { x: 296, y: 80 }, tiles = (n) => [
    box(0, 0, n * t, n * t, PAPER), ...Array.from({ length: n + 1 }, (_, i) => line([[i * t, 0], [i * t, n * t]], { width: 0.9 }) + line([[0, i * t], [n * t, i * t]], { width: 0.9 })),
  ].join('')
  const middle = (n, x, y) => box(x - (n > 3 ? 8 : 5), y - 7, n > 3 ? 16 : 10, 13, PAPER) + say(x, y + 4.5, `${n * n}`)
  return [
    ground(30, 200, y0), line([[x0, y0], [post, head]], { width: 3 }), line([[post, y0], [post, head - 6]], { width: 3 }), wheel(post + 5, head - 9, 6),
    line([on(3.4, 10), [post + 1, head - 14]]), at(...on(2.7, 0), wagon(32) + at(0, -13, crate(14)), { angle: -Math.atan2(3, 4) / RAD }),
    line([[post + 11, head - 9], [post + 11, 72]]), box(post + 4, 72, 44, 3), box(post + 4, 106, 44, 4), line([[post + 5, 72], [post + 5, 108]]), line([[post + 47, 72], [post + 47, 108]]), at(post + 26, 106, child()),
    line([along, down, into], { width: 0.9, dash: '3 2' }), arrow(from, into, FORCE, 1.6), arrow(from, down, WEIGHT, 3), arrow(from, along, FORCE, 3),
    say(down[0] - 5, down[1] - 3, 'вся', { color: WEIGHT, anchor: 'end' }), say(along[0] - 3, along[1] - 7, 'тянет', { color: FORCE, anchor: 'end' }),
    at(corner.x - 4 * t, corner.y, tiles(4)), at(corner.x, corner.y - 3 * t, tiles(3)), at(corner.x - 4 * t - 3 * t, corner.y - 4 * t, tiles(5), { angle: -Math.atan2(3, 4) / RAD }),
    line([[corner.x - 4 * t, corner.y], [corner.x, corner.y], [corner.x, corner.y - 3 * t], [corner.x - 4 * t, corner.y]], { width: 2.6 }),
    middle(4, corner.x - 2 * t, corner.y + 2 * t), middle(3, corner.x + 1.5 * t, corner.y - 1.5 * t), middle(5, corner.x - 3.5 * t, corner.y - 3.5 * t),
  ]
}
// Two pendulums that lean alike, one four times as long as the other; and a stone on a circle seen from above, whose shadow goes to and fro.
function pendulums() {
  const top = 14, lean = 16 * RAD, on = (x, l, a) => [x + Math.sin(a) * l, top + Math.cos(a) * l]
  const hang = (x, l) => {
    const way = Array.from({ length: 13 }, (_, i) => on(x, l, lean * (i / 6 - 1)))
    return [
      line([[x, top], on(x, l, -lean)], { width: 0.9, dash: '3 2' }), line(way, { color: SPEED, width: 2.2 }), line([[x, top], on(x, l, lean)], { width: 1.2 }),
      disc(...on(x, l, -lean), 3.4, PAPER), `<circle cx="${short(on(x, l, -lean)[0])}" cy="${short(on(x, l, -lean)[1])}" r="3.4" fill="none" stroke="${INK}"/>`, disc(...on(x, l, lean), 4.6), disc(x, top, 1.8),
    ]
  }
  const x = 240, y = 68, r = 19, wall = 304, turn = -52 * RAD, stone = [x + Math.cos(turn) * r, y + Math.sin(turn) * r], circle = Array.from({ length: 41 }, (_, i) => [x + Math.cos(i * 9 * RAD) * r, y + Math.sin(i * 9 * RAD) * r])
  return [
    box(14, top - 7, 140, 5), ...hang(40, 22), ...hang(108, 88), say(40, 58, '1 м, 2 с'), say(108, 124, '4 м, 4 с'),
    line(circle, { width: 1.1 }), arrow([x - 5, y - r - 0.6], [x + 6, y - r + 0.4], SPEED, 1.6), disc(x, y, 1.4), line([[x, y], stone], { width: 0.8 }), disc(...stone, 4.6),
    // The light comes evenly from the side.
    ...[y - r, y + r].map((h) => line([[x, h], [wall, h]], { width: 0.9, dash: '3 2' })), line([stone, [wall, stone[1]]], { width: 0.9, dash: '1 2' }),
    ...[-12, 0, 12].map((h) => arrow([184, y + h], [204, y + h], FORCE, 1.4)), disc(174, y, 6.5, FORCE), box(166, y - 13, 5, 26),
    box(wall, y - 40, 5, 80), box(wall - 3.4, stone[1] - 4.6, 3.4, 9.2), arrow([wall + 13, y], [wall + 13, y - r], SPEED, 1.8), arrow([wall + 13, y], [wall + 13, y + r], SPEED, 1.8),
    say(174, y + 29, 'лампа'), say(x, y + 47, 'камень на круге'), say(wall + 26, 20, 'тень', { anchor: 'end' }),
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
// The rider on the way up, not yet where the way is upright, and two circles: the way of a stone, and the way of the tip of its arrow of speed.
function rounds() {
  const x = 62, y = 64, r = 42, turn = (a, far) => [x + Math.sin(a) * far, y - Math.cos(a) * far], seat = 135 * RAD
  const cage = box(-13, -3, 26, 3) + line([[-12, 0], [-12, -12]], { width: 2 }) + line([[12, 0], [12, -12]], { width: 2 })
  const ring = (cx, cy, far, more) => line(Array.from({ length: 49 }, (_, i) => [cx + Math.cos(i * 7.5 * RAD) * far, cy + Math.sin(i * 7.5 * RAD) * far]), more)
  const tip = [262, 58], stone = [168, 58], small = 9, big = 45, three = [20, 140, 260].map((a) => a * RAD)
  const on = ([cx, cy], a, far) => [cx + Math.cos(a) * far, cy - Math.sin(a) * far]
  return [
    ground(8, 122, 122), ring(x, y, 54, { width: 2 }), ring(x, y, 38, { width: 1 }),
    ...[0, 1, 2, 3, 4, 5].map((i) => line([[x, y], turn(0.52 + (i * Math.PI) / 3, 38)], { width: 0.8 })), disc(x, y, 5),
    at(...turn(seat, r + 8), cage + at(0, -3, child()), { angle: 315 }),
    arrow(turn(seat, r - 8), turn(seat, r - 34), FORCE, 3), arrow(turn(seat, r), [turn(seat, r)[0] + 36 * Math.cos(seat - Math.PI), turn(seat, r)[1] - 36 * Math.sin(seat)], SPEED, 3),
    arrow(turn(0, r), [x - 34, y - r], SPEED, 1.6), arrow(turn(Math.PI, r), [x + 34, y + r], SPEED, 1.6),
    ring(...stone, small, { width: 1.6 }), disc(...on(stone, three[0], small), 3), say(stone[0], 41, '0,4'), say(stone[0], 90, 'путь камня'),
    ring(...tip, big, { width: 1.6, color: SPEED, dash: '4 3' }), ...three.map((a) => arrow(tip, on(tip, a, big), SPEED, 1.8)), disc(...tip, 2),
    say(tip[0] + 6, 74, '2', { color: SPEED, anchor: 'start' }), say(tip[0] + 6, 122, 'путь конца стрелки', { color: SPEED }),
  ]
}
function orbit() {
  const x = 82, y = 53, r = 48, on = (a, far = r) => [x + Math.cos(a) * far, y + Math.sin(a) * far], half = Array.from({ length: 41 }, (_, i) => on(Math.PI * (1 - i / 40)))
  const places = [0.95, 0.62, 0.3].map((k) => Math.PI * k), ahead = (a, far) => [on(a)[0] + Math.sin(a) * far, on(a)[1] - Math.cos(a) * far]
  // Without the star it would fly straight on from the first place.
  const straight = [on(places[0]), ahead(places[0], 52)], bend = places.slice(1)
  // The light of a lantern on an upright sheet of squares, seen from the side: twice as far each square is still as big, but there are four.
  const lamp = [204, 58], tile = 17, sheet = (cx, n) => {
    const h = (tile * n) / 2, w = h * 0.5, on = (u, v) => [cx + u * w, lamp[1] + v * h + u * w * 0.5], lines = n > 1 ? [[on(-1, 0), on(1, 0)], [on(0, -1), on(0, 1)]] : []
    return shape([on(-1, -1), on(1, -1), on(1, 1), on(-1, 1)], INK) + shape([on(-0.86, -0.86), on(0.86, -0.86), on(0.86, 0.86), on(-0.86, 0.86)], LIT) + lines.map((l) => line(l, { width: 1.6 })).join('')
  }
  const far = 50, ray = (side) => line([[lamp[0] + 5, lamp[1]], [lamp[0] + far * 2, lamp[1] + side * tile]], { width: 0.9, dash: '4 3' })
  return [
    line(half, { width: 1, dash: '3 3' }), disc(x, y, 7), cut([x - 4, y - 3], [x + 1, y], [x - 1, y + 4]), cut([x + 2, y - 5], [x + 5, y + 1]),
    ...[-1, 1].map((side) => line([[x + side * r, 8], [x + side * r, y]], { width: 2.4 })), line(straight, { width: 1, dash: '5 3' }),
    ...places.map((a) => arrow(on(a), on(a, r - 24), FORCE) + disc(...on(a), 3.6)), ...bend.map((a) => arrow(on(a), ahead(a, 34), SPEED)), arrow(on(places[0]), ahead(places[0], 30), SPEED),
    say(x, 126, 'падает и промахивается'),
    line([[lamp[0], lamp[1] - 13], [lamp[0], lamp[1] - 20]]), box(lamp[0] - 6, lamp[1] - 13, 12, 3), box(lamp[0] - 6, lamp[1] + 9, 12, 4), box(lamp[0] - 4.5, lamp[1] - 10, 9, 19, LIT),
    line([[lamp[0] - 4.5, lamp[1] - 10], [lamp[0] - 4.5, lamp[1] + 9]]), line([[lamp[0] + 4.5, lamp[1] - 10], [lamp[0] + 4.5, lamp[1] + 9]]), disc(lamp[0], lamp[1], 2.2),
    ray(-1), ray(1), sheet(lamp[0] + far, 1), sheet(lamp[0] + far * 2, 2),
    say(lamp[0] + far - 4, 84, '1 клетка'), say(lamp[0] + far * 2 - 2, 98, '4 клетки'), span(lamp[0], lamp[0] + far, 108), span(lamp[0] + far, lamp[0] + far * 2, 108),
    say(lamp[0] + far, 126, 'вдвое дальше'),
  ]
}
// Six kilograms near the middle and two three times as far hold each other. Tilted, the far one goes three times as much down as the near up.
function balance() {
  const y = 44, near = 24, far = 72, hang = 20, load = (kg, size) => line([[0, 0], [0, hang]], { width: 1.1 }) + box(-size / 2, hang, size, size) + say(0, hang + size / 2 + 4, kg, { color: PAPER })
  const post = (x) => ground(x - 34, x + 34, 116, false) + shape([[x - 7, 116], [x - 2.5, y], [x + 2.5, y], [x + 7, 116]])
  const beam = (x, tilt) => {
    const on = (m) => [x + m * Math.cos(tilt * RAD), y + m * Math.sin(tilt * RAD)]
    return post(x) + at(x, y, box(-near - 9, -2.5, near + far + 16, 5), { angle: tilt }) + at(...on(-near), load('6 кг', 33)) + at(...on(far), load('2 кг', 29)) + disc(x, y, 4) + disc(x, y, 1.6, PAPER)
  }
  const a = 60, b = 226, tilt = 15, [up, down] = [near, far].map((m) => m * Math.sin(tilt * RAD))
  return [
    beam(a, 0), span(a - near, a, 24), span(a, a + far, 24), say(a - near / 2 - 6, 15, '20 см'), say(a + far / 2, 15, '60 см'), 
    line([[b - near - 14, y], [b + far + 14, y]], { dash: '4 3', width: 1 }), beam(b, tilt),
    line([[b - near - 26, y - up], [b - near - 6, y - up]], { width: 0.9 }), arrow([b - near - 18, y + 1], [b - near - 18, y - up], SPEED, 2), say(b - near - 22, 28, '1 см', { color: SPEED }),
    line([[b + far - 2, y + down], [b + far + 24, y + down]], { width: 0.9 }), arrow([b + far + 16, y], [b + far + 16, y + down], SPEED, 2), say(b + far + 12, 36, '3 см', { color: SPEED }),
  ]
}
function blow() {
  const base = 100, rest = base - 40, a = 92, b = 244, long = 24, wide = 46
  const springs = (x) => [-19, 19].map((dx) => line(Array.from({ length: 7 }, (_, i) => [x + dx + (i % 2 ? 3 : -3), base - i * 3]), { width: 1.2 })).join('')
  const drum = (x) => at(x, rest, [
    shape([[-24, 0], [24, 0], [21, 18], [-21, 18]]), cut([-23, 4], [23, 4]), cut([-21, 14], [21, 14]), cut([-22, 4], [-14, 14], [-7, 4], [0, 14], [7, 4], [14, 14], [22, 4]),
  ].join(''))
  const bracket = (x) => line([[x - wide / 2, 106], [x - wide / 2, 111], [x + wide / 2, 111], [x + wide / 2, 106]], { width: 1.2 })
  return [
    ground(8, 328, base, false), springs(a), springs(b), drum(a), at(a, rest - 7, child()), drum(b), at(b, rest - 22, child({ hands: [[1, -20], [7, -30]] })),
    arrow([a - 36, rest + 20], [a - 36, rest + 20 - long], SPEED), arrow([a + 30, rest - 8 - long], [a + 30, rest - 8], SPEED),
    arrow([b + 32, rest - 8], [b + 32, rest - 8 - long * 2], SPEED), say(b - 32, rest + 13, 'стоит', { anchor: 'end' }),
    say(a - 44, 12, 'до удара'), say(b - 54, 12, 'после удара'), bracket(a), bracket(b), say(a, 124, 'сходятся'), say(b, 124, 'расходятся'),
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

// The weight falls faster and faster while the wagon below rolls evenly from the peg to the mast.
function falling() {
  const base = 98, peg = 62, mast = 262, top = 12, inside = base - 17, times = [0, 1 / 3, 2 / 3, 1]
  const load = (t) => box(mast - 5, top + (inside - top - 10) * t * t, 10, 10)
  return [
    ground(8, 328, base), line([[mast + 26, base], [mast + 26, 4], [mast - 8, 4]], { width: 3 }), line([[mast, 4], [mast, top]], { width: 1 }),
    line([[mast, top + 10], [mast, inside]], { dash: '2 4', width: 1 }), ...times.map(load),
    shape([[peg - 3, base], [peg - 1, base - 26], [peg + 2, base - 26], [peg + 4, base]]), at(peg, base - 1, wagon(40), { faint: 0.35 }), at(mast, base - 1, wagon(40)),
    arrow([peg + 28, base - 9], [mast - 28, base - 9], SPEED), ...times.slice(1, 3).map((t) => disc(peg + (mast - peg) * t, base - 9, 4, SPEED)),
    say((peg + mast) / 2, base - 20, 'вагонетка едет ровно', { color: SPEED }), say(mast - 16, 38, 'гиря падает всё быстрее', { color: SPEED, anchor: 'end' }),
    line([[mast + 44, top], [mast + 44, inside]]), line([[mast + 40, top], [mast + 48, top]]), line([[mast + 40, inside], [mast + 48, inside]]), say(mast + 57, 52, 'h'),
    span(peg, mast, base + 15), plate((peg + mast) / 2, base + 20, ' v × t '), say(peg - 8, base + 20, 'колышек', { anchor: 'end' }),
  ]
}

// Two plates on equal springs. Lengths of arrows and springs are to scale: the irons give 490 parts, the boulder 686.
function pressed() {
  const base = 106, free = 45, scale = 52 / 1000, sink = 48, [boulderLong, ironsLong] = [686 * scale, 490 * scale]
  const plateOn = (x, y) => box(x - 27, y, 54, 5) + line(Array.from({ length: 11 }, (_, i) => [x + (i % 2 ? 8 : -8), y + 5 + ((base - y - 5) * i) / 10]), { width: 1.7 })
  const [a, b] = [84, 232], [ya, yb] = [free + 0.35 * sink, free + 0.6 * sink]
  const hung = [-1, 1].map((side) => line([[b + side * 20, yb + 5], [b + side * 20, yb + 12]], { width: 1 }) + at(b + side * 20, yb + 25, ironWeight(12, '')))
  return [
    ground(8, 328, base), line([[30, free], [300, free]], { width: 0.9, dash: '4 3' }), plateOn(a, ya), at(a, ya, rock), plateOn(b, yb), at(b, yb, rock), box(b - 27, yb + 11, 54, 2.4), ...hung,
    arrow([a - 40, ya - 20], [a - 40, ya - 20 + boulderLong], WEIGHT, 3), arrow([a + 40, ya + 34], [a + 40, ya + 34 - boulderLong], FORCE, 3),
    arrow([b - 52, yb - 28], [b - 52, yb - 28 + boulderLong], WEIGHT, 3), arrow([b - 38, yb - 28], [b - 38, yb - 28 + ironsLong], WEIGHT, 3),
    arrow([b + 42, yb + 32], [b + 42, yb + 32 - boulderLong - ironsLong], FORCE, 3),
    say(a - 48, ya + 31, 'давит вниз', { color: WEIGHT }), say(b + 50, yb + 8, 'пружина', { color: FORCE, anchor: 'start' }),
    say(a, 125, 'валун'), say(b, 125, 'валун и гири'),
  ]
}
// The pull of the winch, and the part of it that the friction takes: 372, 147 and 225 parts of one length.
function hauled() {
  const base = 58, x = 104, from = 150, long = 134, rubs = (long * 147) / 372, bar = 90
  return [
    ground(8, 328, base), at(x, base - 1, wagon(80)), at(x + 16, base - 15, child({ lantern: false })), at(x - 25, base - 15, ironWeight(15, '')), at(x - 8, base - 15, ironWeight(12, '')),
    line([[x + 40, base - 12], [from + 2, base - 12]], { width: 1.6 }), arrow([from, base - 12], [from + long, base - 12], FORCE, 3), say(from + long / 2, base - 20, 'тяга', { color: FORCE }),
    arrow([x - 44, base - 5], [x - 44 - rubs, base - 5], FORCE, 3), say(x - 48 - rubs / 2, base - 14, 'трение', { color: FORCE }),
    span(from, from + long, bar - 8), plate(from + long / 2, bar - 4, ' вся тяга '), box(from, bar, long, 15), box(from + rubs, bar + 1.5, long - rubs - 1.5, 12, PAPER),
    say(from + rubs / 2, bar + 29, 'трение'), say(from + rubs + 6, bar + 29, 'остаётся на разгон', { anchor: 'start' }),
  ]
}

// The height of a column is the impulse, the arrow under it the speed: 5 : 3 : 3 and 5 : 3 : 2.
function coupling() {
  const base = 84, k = 13, places = [62, 160, 266], tops = [5, 3, 3].map((v) => base - 24 - v * 7), w = 30
  const column = (x, top) => box(x - w / 2, top, w, base - 24 - top, INK) + cut([x - w / 2 + 3, top + 3], [x + w / 2 - 3, top + 3])
  const [a, b, c] = places
  return [
    ground(8, 328, base, false), at(a, base, wagon(44)), at(b, base, wagon(44)), at(c - 23, base, wagon(44)), at(c + 23, base, wagon(44)), box(c - 3, base - 12, 6, 3),
    column(a, tops[0]), column(b, tops[1]), column(c, tops[2]),
    line([[b - w / 2, tops[1]], [b - w / 2, tops[0]], [b + w / 2, tops[0]], [b + w / 2, tops[1]]], { dash: '4 3', color: FORCE }), say(b + w / 2 + 6, tops[0] + 3, 'отнял тормоз', { color: FORCE, anchor: 'start' }),
    line([[b + w / 2, tops[1]], [c - w / 2, tops[2]]], { dash: '2 3', width: 1 }),
    ...[[a, 5], [b, 3], [c, 2]].map(([x, v]) => arrow([x - (v * k) / 2, base + 13], [x + (v * k) / 2, base + 13], SPEED)),
    say(a, 122, 'с горки'), say(b, 122, 'после тормоза'), say(c, 122, 'пара'),
  ]
}
const SKETCHES = {
  belts: [belts, 'Скорость шага и скорость ленты складываются'],
  meet: [meeting, 'Путь ящика по времени: на второй ленте линия круче и приходит точно в кружок'],
  cart: [ride, 'Скорость ровно растёт до колодки, потом ровно падает до нуля. Площадь под линией это путь'],
  drop: [falling, 'Гиря падает всё быстрее, а вагонетка катится ровно'],
  crate: [sliding, 'Ящик вдвое быстрее, а тормозной путь вчетверо длиннее'],
  weight: [pressed, 'Валун сжал пружину, а вместе с гирями сжал её сильнее'],
  haul: [hauled, 'Часть тяги уходит на трение, остаток разгоняет вагонетку'],
  winch: [winch, 'Канат тянет вверх сильнее, чем сила тяжести вниз. Остаток разгоняет кабину'],
  push: [push, 'Равные силы толкают две вагонетки в разные стороны, тяжёлая проезжает меньше'],
  throw: [flight, 'Уроненный и брошенный ящики каждый миг на одной высоте, а вбок брошенный сдвигается равными шагами'],
  sling: [sling, 'Стрелка скорости вбок у летящего узелка везде одинаковая, а стрелка вверх убывает, наверху её нет, потом она смотрит вниз'],
  slope: [slope, 'Склон делит силу тяжести на две части. Справа квадраты на сторонах того же треугольника: 9 и 16 плиток вместе дают 25'],
  clock: [pendulums, 'Слева верёвка вчетверо длиннее, а качание вдвое дольше. Справа камень ходит по кругу, а его тень на стене качается туда и обратно'],
  swing: [swing, 'Толчки в такт раскачивают качели всё сильнее'],
  wheel: [rounds, 'Защёлка толкает к центру, без опоры тело летит по касательной. Стрелка скорости за оборот тоже описывает круг'],
  star: [orbit, 'Камешек летит мимо звезды и всё время падает на неё. Вдвое дальше свет, как и притяжение, вчетверо слабее'],
  beam: [balance, 'Груз втрое дальше от середины проходит втрое больший путь'],
  couple: [coupling, 'Тормоз срезает часть импульса, а при сцепке он остаётся прежним'],
  drum: [blow, 'Барабан и человек сходятся с равными скоростями, после удара барабан стоит, а человек летит вдвое быстрее'],
  lever: [lever, 'Большой камень рядом с опорой и малый груз далеко от неё'],
}
// Pages of a former game have the id of their place with `.before`.
export const drawingOf = (id) => SKETCHES[id] ?? FORMER[id]
export function sketchOf(id) {
  const [draw, name] = drawingOf(id), sheet = document.createElement('template')
  sheet.innerHTML = `<svg viewBox="0 0 336 128" role="img" aria-label="${name}">${draw().join('')}</svg>`
  return sheet.content.firstChild
}
