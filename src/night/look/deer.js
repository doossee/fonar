import { AT } from '../way.js'
import { TAU } from '../units.js'
import { mix, mod, smooth } from './ease.js'
import { canvas, HEIGHT } from './forest.js'

// A deer grazes far behind the path. It hears the child, looks up and walks away into the mist.
// Lengths are in metres, the deer looks to the right.
const INK = '#3c4442'
const STRIDE = 1.2
const PACE = 1.3
// Where it grazes, its distance and its size: like those of a layer of the forest.
const PLACE = AT.crate + 8.4
const DEPTH = 0.33
const FLOOR = 726
const METRE = 74
// It is painted small, with so many points for a metre, halved and drawn large: so it is as soft as the forest at its distance.
const SMALL = 80
const ROOM = { left: -1.2, right: 1.6, top: 2.5, bottom: -0.1 }

const BODY = new Path2D()
BODY.moveTo(0.4, 1.17)
BODY.bezierCurveTo(0.22, 1.17, 0.08, 1.08, -0.1, 1.09)
BODY.bezierCurveTo(-0.3, 1.11, -0.5, 1.13, -0.58, 0.97)
BODY.bezierCurveTo(-0.63, 0.85, -0.6, 0.7, -0.48, 0.62)
BODY.bezierCurveTo(-0.4, 0.64, -0.34, 0.72, -0.22, 0.735)
BODY.bezierCurveTo(0, 0.72, 0.16, 0.63, 0.32, 0.6)
BODY.bezierCurveTo(0.46, 0.6, 0.57, 0.74, 0.58, 0.9)
BODY.bezierCurveTo(0.58, 1.02, 0.52, 1.17, 0.4, 1.17)
const HEAD = new Path2D()
HEAD.moveTo(-0.07, 0.07)
HEAD.bezierCurveTo(0, 0.13, 0.12, 0.1, 0.2, 0.04)
HEAD.lineTo(0.33, -0.02)
HEAD.bezierCurveTo(0.38, -0.05, 0.36, -0.1, 0.3, -0.1)
HEAD.bezierCurveTo(0.2, -0.1, 0.08, -0.12, -0.02, -0.12)
HEAD.closePath()

const stroke = (g, width, points) => {
  g.lineWidth = width
  g.beginPath()
  points.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
}
// A bone with its flesh: thick at one end, thin at the other.
function limb(g, [ax, ay], [bx, by], wide, thin) {
  const d = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / d / 2, ny = (bx - ax) / d / 2
  g.beginPath()
  g.moveTo(ax + nx * wide, ay + ny * wide)
  g.quadraticCurveTo((ax + bx) / 2 + nx * wide * 0.75, (ay + by) / 2 + ny * wide * 0.75, bx + nx * thin, by + ny * thin)
  g.lineTo(bx - nx * thin, by - ny * thin)
  g.quadraticCurveTo((ax + bx) / 2 - nx * wide * 0.6, (ay + by) / 2 - ny * wide * 0.6, ax - nx * wide, ay - ny * wide)
  g.fill()
  g.beginPath()
  g.arc(bx, by, thin / 2, 0, TAU)
  g.fill()
}
// The joint of a leg of two bones; `bend` tells to which side it points.
function joint([ax, ay], [bx, by], a, b, bend) {
  const d = Math.min(Math.hypot(bx - ax, by - ay), a + b - 1e-3), k = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - k * k))
  const ux = (bx - ax) / d, uy = (by - ay) / d
  return [ax + ux * k - uy * h * bend, ay + uy * k + ux * h * bend]
}
function leg(g, hind, phase, walking) {
  const p = mod(phase, 1), duty = 0.64, home = hind ? -0.46 : 0.38
  const back = p < duty ? 0.5 - p / duty : -0.5 + smooth((p - duty) / (1 - duty))
  const high = p < duty ? 0 : Math.sin(((p - duty) / (1 - duty)) * Math.PI) * walking
  const foot = [home + back * STRIDE * duty * walking, high * 0.13]
  const top = hind ? [-0.42, 0.84] : [0.37, 0.8], fetlock = [foot[0] - 0.02 - high * 0.05, foot[1] + 0.1]
  const knee = hind ? joint(top, fetlock, 0.38, 0.42, -1) : joint(top, fetlock, 0.37, 0.35, 1)
  limb(g, top, knee, hind ? 0.3 : 0.19, 0.078)
  limb(g, knee, fetlock, 0.07, 0.046)
  limb(g, fetlock, [foot[0] + 0.02, foot[1] + 0.02], 0.05, 0.05)
  stroke(g, 0.035, [foot, [foot[0] + 0.055, foot[1] + 0.005]])
}
// Two beams that sweep back and up, with tines on their front side.
function antlers(g) {
  for (const [dx, k] of [[-0.05, 0.9], [0, 1]]) {
    const at = (t) => [-0.03 + dx - Math.sin(t * 2.3) * 0.24 + t * t * 0.2, 0.09 + t * 0.6 * k]
    for (let i = 0; i < 8; i++) stroke(g, 0.034 - i * 0.0026, [at(i / 8), at((i + 1) / 8)])
    for (const [t, x, y] of [[0.1, 0.17, 0.12], [0.42, 0.17, 0.16], [0.7, 0.13, 0.17]]) {
      const [bx, by] = at(t)
      g.lineWidth = 0.02
      g.beginPath()
      g.moveTo(bx, by)
      g.quadraticCurveTo(bx + x * 0.8, by + 0.005, bx + x, by + y * k)
      g.stroke()
    }
  }
}

// `up` 0..1 raises the head from the grass, `gone` is the way it has already walked.
function drawDeer(g, { up, gone, time }) {
  const walking = smooth(gone * 5), gait = gone / STRIDE, nod = Math.sin(gait * TAU * 2) * 0.05 * walking
  g.fillStyle = g.strokeStyle = INK
  g.lineCap = g.lineJoin = 'round'
  leg(g, true, gait + 0.5, walking)
  leg(g, false, gait + 0.75, walking)
  g.save()
  g.translate(0, Math.sin(gait * TAU * 2) * 0.012 * walking)
  g.fill(BODY)
  const flick = Math.max(0, Math.sin(time * 1.9)) ** 12
  limb(g, [-0.55, 1.02], [-0.655 - flick * 0.03, 0.87 + flick * 0.12], 0.09, 0.045)
  // The neck turns round the shoulder, from the grass up to a straight look.
  const lift = smooth(up), angle = -1.02 + lift * (2.02 + nod) + Math.sin(time * 1.3) * 0.02 * (1 - lift), long = 0.62 + 0.12 * (1 - lift)
  const from = [0.42, 0.98], to = [from[0] + Math.cos(angle) * long, from[1] + Math.sin(angle) * long]
  g.beginPath()
  g.moveTo(0.16, 1.13)
  g.quadraticCurveTo(mix(0.78, 0.4, lift), mix(1.16, 1.18, lift), to[0] - Math.sin(angle) * 0.075, to[1] + Math.cos(angle) * 0.075)
  g.lineTo(to[0] + Math.sin(angle) * 0.075, to[1] - Math.cos(angle) * 0.075)
  g.quadraticCurveTo(from[0] + 0.15, from[1] - 0.1, 0.5, 0.68)
  g.lineTo(0.2, 0.75)
  g.fill()
  g.translate(...to)
  g.rotate(-0.95 + lift * (0.85 - nod * 2) + Math.sin(time * 3.4) * 0.03 * (1 - lift))
  g.fill(HEAD)
  const ear = Math.max(0, Math.sin(time * 2.7 + 1)) ** 9 * 0.5
  stroke(g, 0.055, [[-0.03, 0.06], [-0.17, 0.12 + ear * 0.12]])
  antlers(g)
  g.restore()
  leg(g, true, gait, walking)
  leg(g, false, gait + 0.25, walking)
}

export function createDeer() {
  const wide = ROOM.right - ROOM.left, high = ROOM.top - ROOM.bottom
  const [sheet, half] = [SMALL, SMALL / 2].map((k) => canvas(wide * k, high * k).getContext('2d'))
  sheet.setTransform(SMALL, 0, 0, -SMALL, -ROOM.left * SMALL, ROOM.top * SMALL)
  half.globalCompositeOperation = 'copy'
  function paint(deer) {
    sheet.clearRect(ROOM.left, ROOM.bottom, wide, high)
    drawDeer(sheet, deer)
    half.drawImage(sheet.canvas, 0, 0, half.canvas.width, half.canvas.height)
    sheet.save()
    sheet.resetTransform()
    sheet.globalCompositeOperation = 'copy'
    sheet.drawImage(half.canvas, 0, 0, sheet.canvas.width, sheet.canvas.height)
    sheet.restore()
  }
  let up = 0, gone = 0, before = 0
  return function draw(g, w, h, camera, scale, time) {
    const dt = Math.min(0.05, time - before), away = (PLACE - camera.x) * DEPTH
    before = time
    if (Math.abs(PLACE - camera.x) > 16) up = gone = 0
    // The child walks a little behind the middle of the view.
    const near = away + gone * 0.7 + 1.4
    up = Math.max(0, Math.min(1, up + (near < 4 || gone ? 1.5 : -0.5) * dt))
    if (gone || (up === 1 && near < 3.3)) gone += PACE * dt
    const alpha = 1 - smooth((gone - 1.8) / 3)
    if (alpha <= 0 || Math.abs(away) > 11) return
    paint({ up, gone, time })
    const size = (h * 1.24) / HEIGHT, metre = METRE * size
    const x = w / 2 + away * scale, y = Math.min(0, camera.y * scale * DEPTH * 0.25 - h * 0.155) + FLOOR * size
    g.globalAlpha = alpha
    g.drawImage(sheet.canvas, x + (gone + ROOM.left) * metre, y - ROOM.top * metre, wide * metre, high * metre)
    g.globalAlpha = 1
  }
}
