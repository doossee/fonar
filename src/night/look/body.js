import { TAU } from '../units.js'
import { INK, random, rgba } from './parts.js'
import { drawBoot } from './boot.js'
import { clamp, mix } from './ease.js'
import { drawLantern } from './lantern.js'
import { blend, createBrush, loft, onSpine, place, tube } from './outline.js'

// Level sections: [height, front, back, half width], metres.
const COAT = [
  [0.33, 0.05, -0.07, 0.07],
  [0.31, 0.086, -0.104, 0.115],
  [0.262, 0.112, -0.13, 0.142],
  [0.19, 0.13, -0.134, 0.155],
  [0.11, 0.139, -0.128, 0.16],
  [0.045, 0.144, -0.132, 0.165],
]
const HOOD = [
  [0.14, -0.11, -0.128, 0.03],
  [0.165, -0.09, -0.143, 0.07],
  [0.22, -0.05, -0.164, 0.115],
  [0.285, -0.02, -0.178, 0.135],
  [0.335, -0.01, -0.168, 0.13],
  [0.366, -0.03, -0.13, 0.1],
]
const SCARF = [
  [0.25, 0.05, -0.07, 0.07],
  [0.256, 0.104, -0.11, 0.12],
  [0.28, 0.122, -0.128, 0.134],
  [0.304, 0.104, -0.112, 0.118],
  [0.312, 0.1, -0.112, 0.114],
  [0.332, 0.106, -0.118, 0.118],
  [0.352, 0.086, -0.104, 0.102],
  [0.357, 0.05, -0.07, 0.07],
]
// From the chin up: soft lips, a small turned-up nose, the forehead under the hat.
const HEAD = [
  [-0.13, 0.03, -0.03, 0.045],
  [-0.124, 0.056, -0.056, 0.07],
  [-0.112, 0.079, -0.074, 0.086],
  [-0.098, 0.092, -0.087, 0.096],
  [-0.086, 0.0975, -0.096, 0.101],
  [-0.076, 0.0965, -0.103, 0.105],
  [-0.068, 0.0985, -0.108, 0.107],
  [-0.06, 0.1075, -0.111, 0.108],
  [-0.053, 0.1085, -0.114, 0.109],
  [-0.048, 0.1055, -0.116, 0.11],
  [-0.043, 0.112, -0.118, 0.111],
  [-0.036, 0.113, -0.119, 0.112],
  [-0.028, 0.1095, -0.12, 0.112],
  [-0.023, 0.114, -0.12, 0.113],
  [-0.019, 0.13, -0.121, 0.113],
  [-0.012, 0.138, -0.121, 0.114],
  [-0.005, 0.1345, -0.122, 0.114],
  [0.003, 0.1225, -0.122, 0.114],
  [0.012, 0.1125, -0.123, 0.114],
  [0.023, 0.11, -0.123, 0.114],
  [0.034, 0.1125, -0.124, 0.114],
  [0.05, 0.119, -0.124, 0.114],
  [0.07, 0.122, -0.124, 0.113],
  [0.1, 0.105, -0.11, 0.1],
  [0.13, 0.05, -0.05, 0.05],
]
const BRIM = [
  [0.028, 0.116, -0.124, 0.115],
  [0.033, 0.14, -0.148, 0.139],
  [0.062, 0.15, -0.16, 0.148],
  [0.094, 0.148, -0.158, 0.146],
  [0.109, 0.13, -0.142, 0.13],
]
const CROWN = [
  [0.06, 0.12, -0.13, 0.12],
  [0.11, 0.137, -0.149, 0.136],
  [0.155, 0.13, -0.15, 0.132],
  [0.205, 0.102, -0.136, 0.108],
]
const HAT_TILT = -0.16
const NAPE = [
  [-0.085, 0.03], [-0.125, 0], [-0.156, -0.034], [-0.127, -0.033], [-0.146, -0.074], [-0.112, -0.062], [-0.118, -0.096], [-0.075, -0.07],
]
const LOCK = [
  [0.06, 0.08], [0.125, 0.076], [0.143, 0.06], [0.149, 0.04], [0.141, 0.021], [0.141, 0.021],
  [0.134, 0.038], [0.124, 0.027], [0.124, 0.027], [0.114, 0.04], [0.09, 0.044],
]
const EYE = { front: 0.09, side: 0.044, y: 0.013 }

const ring = ({ right, left }) => [...right, ...left.slice().reverse()]

function spineLoft(f, levels) {
  const { right, left } = loft(levels, f.turn)
  const put = ([x, y]) => {
    const { at, angle } = onSpine(f, y)
    return place([x, 0], at, angle)
  }
  return { right: right.map(put), left: left.map(put) }
}

function drawSleeve(brush, [shoulder, elbow, wrist]) {
  const at = (a, b, t, r) => [...blend(a, b, t), r]
  brush.part(tube([
    at(shoulder, elbow, -0.12, 0.045), at(shoulder, elbow, 0.1, 0.064), at(shoulder, elbow, 0.6, 0.061),
    at(elbow, wrist, 0.02, 0.058), at(elbow, wrist, 0.5, 0.055), at(elbow, wrist, 0.95, 0.05),
  ]), 0.013)
  const cuff = [[0.7, 0.052], [0.73, 0.063], [0.94, 0.061], [0.97, 0.05]]
  brush.part(tube(cuff.map(([k, r]) => at(elbow, wrist, k, r))), 0.011)
  // Folds on the inner side of the elbow, across the sleeve.
  const inner = blend(shoulder, wrist, 0.5), dx = inner[0] - elbow[0], dy = inner[1] - elbow[1], d = Math.hypot(dx, dy) || 1
  brush.lines([[shoulder, elbow, 0.74], [shoulder, elbow, 0.9], [elbow, wrist, 0.2]].map(([a, b, k], i) => {
    const [x, y] = blend(a, b, k), ux = (b[0] - a[0]) * 0.06, uy = (b[1] - a[1]) * 0.06
    const put = (r, s) => [x + (dx / d) * r + ux * s, y + (dy / d) * r + uy * s]
    return [put(0.052, 0), put(0.03, 1), put(0.004 + i * 0.008, 0.4)]
  }), 0.0055)
  const band = tube([at(elbow, wrist, 0.77, 0.052), at(elbow, wrist, 0.9, 0.052)])
  brush.lines([[band[0], band[3]], [band[1], band[2]]], 0.005)
}

// The mitten in the frame of the hand: along the fingers and across, the thumb on the positive side.
const PALM = [[-0.014, -0.034], [0.02, -0.043], [0.058, -0.04], [0.086, -0.024], [0.092, 0.004], [0.08, 0.03], [0.05, 0.039], [0.008, 0.036]]
const FIST = [[-0.014, -0.034], [0.018, -0.045], [0.05, -0.043], [0.068, -0.024], [0.07, 0.006], [0.058, 0.032], [0.026, 0.04], [-0.004, 0.034]]
const THUMB = [[0, 0.018], [0.004, 0.044], [0.024, 0.068], [0.046, 0.071], [0.052, 0.054], [0.04, 0.03]]
const CLOSED = [[0.002, 0.014], [0.004, 0.044], [0.024, 0.053], [0.052, 0.05], [0.066, 0.036], [0.044, 0.02]]
function drawMitten(brush, [, , wrist, [dx, dy], fist], thumb) {
  const d = Math.hypot(dx, dy) || 1, c = dx / d, s = dy / d
  const put = ([u, v]) => [wrist[0] + u * c - v * thumb * s, wrist[1] + u * s + v * thumb * c]
  brush.part(PALM.map((p, i) => put(blend(p, FIST[i], fist))), 0.012)
  brush.part(THUMB.map((p, i) => put(blend(p, CLOSED[i], fist))), 0.009)
}

function drawLeg(brush, f, side) {
  const [hip, knee, ankle] = f.legs[side], at = (a, b, t, r) => [...blend(a, b, t), r]
  drawBoot(brush, f, side)
  brush.part(tube([
    at(hip, knee, 0, 0.07), at(hip, knee, 0.5, 0.064), at(hip, knee, 0.95, 0.055),
    at(knee, ankle, 0.2, 0.048), at(knee, ankle, 0.38, 0.048), at(knee, ankle, 0.5, 0.055),
    at(knee, ankle, 0.565, 0.054), at(knee, ankle, 0.58, 0.044),
  ]), 0.012)
  const [a, b] = [at(knee, ankle, 0.36, 0), at(knee, ankle, 0.5, 0)], nx = (b[1] - a[1]) * 0.55, ny = (a[0] - b[0]) * 0.55
  brush.lines([[[a[0] - nx, a[1] - ny], blend(a, b, 0.7), [b[0] + nx, b[1] + ny]]], 0.006)
}

// Drawn on the near side of the coat: [share of the width from the back to the front, number of the level].
const TOGGLES = [1.7, 2.75, 3.75, 4.8]
const POCKET = [
  [[0.45, 5.4], [0.45, 5.4], [0.74, 5.35], [0.74, 5.35], [0.74, 5.8], [0.74, 5.8], [0.595, 6.05], [0.45, 5.85], [0.45, 5.85], [0.45, 5.4]],
  [[0.47, 5.9], [0.475, 6.95], [0.49, 7.08], [0.6, 7.12], [0.7, 7.08], [0.72, 6.95], [0.72, 5.86]],
]
const PATCH = [
  [[0.17, 6.35], [0.38, 6.25], [0.38, 6.25], [0.41, 7.25], [0.41, 7.25], [0.19, 7.35], [0.19, 7.35], [0.17, 6.35]],
  ...[[0.2, 6.33], [0.27, 6.3], [0.34, 6.27], [0.23, 7.33], [0.3, 7.3], [0.37, 7.27]].map(([t, v]) => [[t, v - 0.12], [t + 0.008, v + 0.12]]),
  ...[[0.175, 6.65], [0.182, 7], [0.39, 6.6], [0.4, 6.95]].map(([t, v]) => [[t - 0.02, v], [t + 0.02, v + 0.04]]),
]
// The coat hangs from the back and widens into the skirt; a place on its near side is given by the share of its
// width from the back to the front and by the number of the level, counted from the collar.
function coatSurface(f) {
  const top = spineLoft(f, COAT), right = [...top.right, ...f.right], left = [...top.left, ...f.left]
  const level = (side, v) => {
    const i = Math.min(side.length - 2, Math.floor(v))
    return blend(side[i], side[i + 1], v - i)
  }
  return { right, left, at: (t, v) => blend(level(left, v), level(right, v), 0.5 + (t - 0.5) * f.turn.c) }
}
function drawCoat(brush, f) {
  const { right, left, at } = coatSurface(f), last = right.length - 1, hem = []
  for (let i = 0; i <= 8; i++) {
    const t = i / 8, [x, y] = blend(left[last], right[last], t)
    hem.push([x, y - 0.018 * 4 * t * (1 - t) + Math.sin(i * 2.4 + 1) * 0.005])
  }
  // The pegs of the toggles stand out of the front edge.
  const pegs = TOGGLES.map((v) => at(1.012, v))
  for (const [x, y] of pegs) brush.part(oval(x, y, 0.012 * Math.abs(f.turn.c) + 0.026 * f.turn.s, 0.0103), 0.005)
  brush.part([...hem, ...right.slice(0, -1).reverse(), ...left.slice(0, -1)], 0.017)
  const down = (t, from, to, sway = 0) => [0, 0.33, 0.66, 1].map((k) => at(t + Math.sin(k * 3) * sway, mix(from, to, k)))
  const lines = [down(0.9, 1.2, last), hem.map(([x, y]) => [x, y + 0.02]).slice(1, 8), down(0.3, 5.6, last, 0.02), down(0.62, 7, last, -0.01)]
  if (Math.abs(f.turn.c) > 0.5) {
    for (const v of TOGGLES) lines.push([at(0.99, v - 0.1), at(0.84, v - 0.12), at(0.79, v), at(0.84, v + 0.12), at(0.99, v + 0.1)])
    lines.push(...(f.turn.c > 0 ? POCKET : [...POCKET, ...PATCH]).map((line) => line.map(([t, v]) => at(t, v))))
  }
  brush.lines(lines, 0.006)
}
const oval = (x, y, rx, ry) => Array.from({ length: 8 }, (_, i) => [x + Math.cos((i / 8) * TAU) * rx, y + Math.sin((i / 8) * TAU) * ry])

function drawHood(brush, f, lit) {
  const hood = spineLoft(f, HOOD), outline = ring(hood)
  brush.fill(outline)
  if (lit > 0.05) brush.rim(outline, 0.014 * lit)
  const near = f.turn.c < 0 ? hood.left : hood.right
  brush.lines([[near[0], near[2], near[4]]], 0.006)
}
function drawScarf(brush, f) {
  const wrap = spineLoft(f, SCARF)
  brush.part(ring(wrap), 0.013)
  // Folds that run round the neck: the seam between the two turns and one crease on each of them.
  const { right, left } = wrap, fold = (level, sag, from, to) => [from, (from + to) / 2, to].map((t, i) => {
    const [x, y] = blend(left[level], right[level], t)
    return [x, y - (i === 1 ? sag : 0)]
  })
  brush.lines([fold(3, 0.016, 0, 1), fold(5, 0.012, 0.2, 0.96), fold(2, 0.012, 0.06, 0.72)], 0.0055)
}

// The free end of the scarf: a knitted strip that turns its narrow side now and then.
function drawTail(brush, f) {
  const { g } = brush, points = f.tail, last = points.length - 1
  const strip = points.map(([x, y], i) => [x, y, 0.036 * (0.72 + 0.28 * Math.cos(i * 0.9 + f.time * 1.3))])
  const outline = tube(strip), across = (i) => [outline[i], outline[outline.length - 1 - i]]
  brush.part(outline, 0.01)
  const stripe = (v) => {
    const i = Math.min(last - 1, Math.floor(v)), [a, b] = across(i), [c, d] = across(i + 1)
    return [blend(a, c, v - i), blend(b, d, v - i)]
  }
  brush.lines([0.62, 0.68, 0.8, 0.86].map((k) => stripe(k * last)), 0.008)
  const [a, b] = across(last), before = points[last - 1], end = points[last]
  const d = Math.hypot(end[0] - before[0], end[1] - before[1]) || 1, ux = (end[0] - before[0]) / d, uy = (end[1] - before[1]) / d
  g.strokeStyle = INK
  g.lineWidth = 0.0075
  g.beginPath()
  for (let i = 0; i <= 6; i++) {
    const [x, y] = blend(a, b, 0.06 + (i / 6) * 0.88), long = 0.05 + (i % 3) * 0.007, k = (i - 3) * 0.05 + Math.sin(f.time * 2.6 + i) * 0.08
    g.moveTo(x - ux * 0.01, y - uy * 0.01)
    g.quadraticCurveTo(x + ux * long * 0.5, y + uy * long * 0.5, x + (ux - uy * k) * long, y + (uy + ux * k) * long - 0.006)
  }
  g.stroke()
}

const next = random(7)
const FLUFF = Array.from({ length: 30 }, (_, i) => [(i / 30) * TAU, 0.045 + next() * 0.006])
const YARN = Array.from({ length: 64 }, () => [next() * TAU, 0.03 + next() * 0.018, 0.052 + next() * 0.013, (next() - 0.5) * 0.5])
function drawHead(brush, f) {
  const { at, angle, c, s } = f.head, view = { c, s }, put = (point) => place(point, at, angle)
  // The hair at the back stays on the outline while the head turns.
  const back = -Math.sign(c || 1) * Math.hypot(0.122 * c, 0.113 * s), tuft = clamp(Math.abs(c) * 2.5) * Math.sign(c || 1)
  brush.fill(NAPE.map(([x, y]) => put([back + (x + 0.122) * tuft, y])))
  brush.part(loft(HEAD, view).outline.map(put), 0.011)
  brush.fill(LOCK.map(([x, y]) => put([x * c, y])))
  drawStrands(brush, f.head)
  const tilt = angle + HAT_TILT * c, hat = (p) => place(p, at, tilt)
  const { right, left } = loft(CROWN, view), tip = f.pom
  const top = (x, y, t) => blend(hat([x, y]), tip, t)
  const crown = [top(right[3][0] * 0.6, 0.243, 0.25), top(right[3][0] * 0.15, 0.262, 0.7), tip, top(left[3][0], 0.215, 0.45)]
  brush.part([...right.map(hat), ...crown, ...left.map(hat).reverse()], 0.013)
  drawRibs(brush, view, hat, tip)
  drawPompom(brush, tip, angle)
}
function drawPompom(brush, [x, y], angle) {
  const { g } = brush, at = (a, r) => [x + Math.cos(a + angle) * r, y + Math.sin(a + angle) * r]
  g.strokeStyle = INK
  g.lineWidth = 0.008
  g.beginPath()
  for (const [a, from, to, bend] of YARN) {
    g.moveTo(...at(a, from))
    g.lineTo(...at(a + bend * 0.4, to))
  }
  g.stroke()
  brush.part(FLUFF.map(([a, r]) => at(a, r)), 0.008)
  brush.lines(YARN.slice(0, 22).map(([a, from, to, bend]) => [at(a, from * 0.7), at(a + bend, from), at(a + bend * 1.3, to * 0.92)]), 0.004)
}
// The ribs of the knitting run round the head, so they crowd at the edges of the hat.
function drawRibs(brush, view, hat, tip) {
  const { outline } = loft(BRIM, view)
  brush.part(outline.map(hat), 0.012)
  const around = (level, a) => {
    const [y, front, back, half] = level
    const x = (front + back) / 2 + ((front - back) / 2) * Math.cos(a)
    return { at: [x * view.c - half * Math.sin(a) * view.s, y], near: x * view.s + half * Math.sin(a) * Math.sign(view.c || 1) }
  }
  const brim = [], crown = []
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * TAU, low = around(BRIM[1], a)
    if (low.near < 0.02) continue
    brim.push([hat(low.at), hat(around(BRIM[2], a).at), hat(around(BRIM[4], a).at)])
    if (i % 2 === 0) continue
    const [one, two, three] = CROWN.slice(1).map((level) => hat(around(level, a).at))
    crown.push([one, two, blend(three, tip, 0.2), blend(hat([0, 0.24]), tip, 0.75)])
  }
  brush.lines(brim, 0.006)
  brush.lines(crown, 0.006)
}
// A point of the head: forward, up, to the right hand side; `near` tells how far it is turned to the viewer.
function onHead({ at, angle, c, s }, [front, y], side) {
  return { point: place([front * c - side * s, y], at, angle), near: front * s + side * c }
}
// A lock of hair before each ear.
const STRANDS = [[[0.032, 0.036], [0.012, 0], [0.024, -0.036], [0.04, -0.058]], [[0.054, 0.038], [0.036, 0.004], [0.034, -0.032], [0.04, -0.058]]]
function drawStrands(brush, head) {
  for (const side of [0.1, -0.1])
    if (onHead(head, [0.03, 0], side).near > 0) brush.lines(STRANDS.map((line) => line.map((p) => onHead(head, p, side).point)), 0.005)
}
// When the lantern lights the face, a tiny glint shows in the eye that is nearer to it.
function drawEye(pen, { eye, head }) {
  const { g } = pen, light = pen.lamp(), far = ([x, y]) => Math.hypot(light.x - x, light.y - y)
  const eyes = [EYE.side, -EYE.side].map((side) => onHead(head, [EYE.front, EYE.y], side)).filter(({ near }) => near > 0.02)
  if (eye < 0.1 || !eyes.length) return
  const [x, y] = eyes.map(({ point }) => point).sort((a, b) => far(a) - far(b))[0]
  g.fillStyle = rgba(light.color, Math.min(0.9, 1.3 * pen.glow(x, y)))
  g.beginPath()
  g.ellipse(x, y, 0.003, 0.004 * eye, 0, 0, TAU)
  g.fill()
}

// Whether an arm (0 the right one, with the lantern) is on the viewer's side of the body.
export const inFront = ({ c, s }, side) => (side ? -0.1 : 0.1) * c + 0.12 * s > 0

export function drawBody(pen, f) {
  const brush = createBrush(pen), { g } = pen, near = f.turn.c < 0 ? 1 : 0
  // The body stands between the lantern and the hood, unless the lantern hangs behind.
  const behind = clamp(0.5 - (pen.lamp().x * f.turn.c) / 0.3)
  g.lineCap = g.lineJoin = 'round'
  const arms = (front) => {
    for (const side of [1 - near, near]) {
      if (front && !side && inFront(f.turn, 0)) drawLantern(pen, f.hook, f.swing, f.time)
      if ((inFront(f.turn, side) && f.raised[side] < 0.5) !== front) continue
      drawMitten(brush, f.arms[side], f.turn.c < 0 ? -1 : 1)
      drawSleeve(brush, f.arms[side])
    }
  }
  arms(false)
  const nearLeg = f.step.c < 0 ? 1 : 0
  drawLeg(brush, f, 1 - nearLeg)
  drawLeg(brush, f, nearLeg)
  drawCoat(brush, f)
  drawHood(brush, f, behind)
  drawTail(brush, f)
  drawHead(brush, f)
  drawEye(pen, f)
  drawScarf(brush, f)
  arms(true)
}
