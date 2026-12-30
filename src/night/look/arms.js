import { PLAYER } from '../world.js'
import { handOf, palmOf } from './acts.js'
import { clamp, mix, smooth } from './ease.js'
import { place } from './outline.js'
import { reaching } from './pose.js'

// Where the hands are in a pose or in a figure, and how the elbows follow them.
const FEET = PLAYER.half + PLAYER.radius
const UPPER = 0.155, FOREARM = 0.15
// The rail of the bucket: how far ahead of the body the wrist holds it, and how high.
const RAIL = [0.235, 0.62 - FEET]

// Two bones from `a` towards `b`. `side` says to which side the joint goes and how much of that is seen. A `b` that is nearer
// to the viewer by its third number lets the bones look shorter, and `s` turns their joint towards the viewer.
export function limb(a, b, l1, l2, side, s = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] ?? 0, far = Math.hypot(dx, dy, dz) || 1e-6, d = clamp(far, 0.03, l1 + l2 - 0.001)
  const ux = dx / far, uy = dy / far, along = (l1 * l1 - l2 * l2 + d * d) / (2 * d)
  const bent = Math.sqrt(Math.max(0, l1 * l1 - along * along)), out = bent * side
  return [a, [a[0] + ux * along - uy * out, a[1] + uy * along + ux * out - (dz / far) * s * bent], [a[0] + ux * d, a[1] + uy * d]]
}

// Where the lantern hangs while both hands push: on the belt, close to the coat. When someone who is carried turns to the
// viewer, it stays at the edge of the coat, which is wider from there.
export function beltOf({ turn: { c, s }, pelvis, lean, carried }) {
  return place([-0.152 * c - 0.1 * carried * s * clamp(3 * c, -1, 1), 0.02], pelvis, lean)
}

// A hand goes from `a` to `b` on a curve round its shoulder and below it, so that the elbow never turns over.
function swingHand([x, y], a, b, t) {
  const [from, to] = [a, b].map(([u, v]) => [Math.atan2(u - x, y - v), Math.hypot(u - x, v - y)])
  const angle = mix(from[0], to[0], t), far = mix(from[1], to[1], t)
  return [x + Math.sin(angle) * far, y - Math.cos(angle) * far, mix(a[2] ?? 0, b[2] ?? 0, t)]
}
// The place of a hand in a figure. What it holds is in the middle before the body, so much aside of its shoulder.
function handIn({ at, free: [ahead, up, aside = 0] = [] }, i, [x, y], { c, s }, long) {
  const side = i ? 1 : -1
  if (!at) return [x + ahead * c + side * aside * s, y + up, ahead * s - side * aside * c]
  const spare = Math.max(0, (long * (UPPER + FOREARM)) ** 2 - (at[0] - x) ** 2 - (at[1] - y) ** 2)
  return [...at, side * Math.sign(c) * Math.min(0.1 * Math.abs(c), Math.sqrt(spare))]
}
export function arms(child, pose, f, [x, y], { p, frame }, figure, dt) {
  const { c, s } = f.turn, shoulders = [[x - 0.1 * s + pose.twist * c, y], [x + 0.1 * s - pose.twist * c, y]]
  const from = (i, x, y) => [shoulders[i][0] + x * c, shoulders[i][1] + y]
  const to = (a, b, t) => a.map((v, k) => mix(v, b[k] ?? 0, t))
  // The lantern is drawn back from a wall before it touches it.
  const room = Math.max(0.02, child.room - 0.13 - x * c)
  const touch = (dy) => [(child.grab.gap - 0.03) * c, child.grab.y + dy], belt = beltOf(f), stow = child.stow * 2
  const aim = (i) => handIn(figure.hands[i], i, shoulders[i], f.turn, child.long)
  let right = figure ? aim(0) : from(0, Math.min(pose.rx, room), pose.ry)
  let left = figure ? aim(1) : swingHand(shoulders[1], from(1, pose.lx, pose.ly), touch(-0.06), child.push)
  // Both hands are needed for a push or for a machine: the right one hangs the lantern on the belt behind and returns.
  const free = figure ? right : frame?.busy ? from(0, 0.14, -0.2) : touch(0.035)
  const [start, end, way] = stow < 1 ? [right, belt, stow] : [belt, free, stow - 1]
  right = swingHand(shoulders[0], start, end, smooth(way))
  const { weight, ahead, up } = reaching(child), { reach } = child
  const goal = [shoulders[0][0] + Math.min(ahead * 0.29, room) * child.face, y + up * 0.27 + 0.03]
  if (reach?.grip) left = swingHand(shoulders[1], left, [reach.x - p.x, reach.y - p.y], weight)
  else right = swingHand(shoulders[0], right, goal, weight)
  left = to(to(left, [RAIL[0] * c, RAIL[1]], child.brace), [0.25 * c, -FEET + 0.03], child.hard)
  // A hand from which the lantern hangs points forward, one that pushes stands up, any other goes on from the arm.
  const hangs = figure ? 0 : frame?.busy ? 0.6 * (1 - smooth(stow)) : 0.6, stands = figure || frame?.busy ? 0 : smooth(stow - 1)
  return [right, left].map((hand, i) => {
    const held = figure?.hands[i], at = handOf(child, i, shoulders[i], hand, held, dt)
    const bones = limb(shoulders[i], at, UPPER * child.long, FOREARM * child.long, -c, s), [, elbow, wrist] = bones
    const dx = (wrist[0] - elbow[0]) / FOREARM, dy = (wrist[1] - elbow[1]) / FOREARM
    const along = i ? [dx, dy] : [mix(dx, c, hangs), mix(dy, -0.1, hangs)], palm = i ? smooth(child.push) : stands
    const points = i ? to(along, [c, -0.45], child.brace) : along
    const [px, py, fist] = palmOf(child, i, [...to(points, [0.35 * c, 0.95], palm), i ? child.brace : 1 - smooth(stow - 1)], held, dt)
    return [...bones, [px, py], fist]
  })
}
