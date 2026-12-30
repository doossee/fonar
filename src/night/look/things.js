import { G } from '../units.js'
import { SLOPE } from '../slope.js'
import { clamp } from './ease.js'
import { INK } from './parts.js'
import { BOULDER } from './boulder.js'
import { BOXES } from './boxes.js'
import { drawLayer, reliefOf } from './carpentry.js'
import { drawClaws, drawCore, drawSeams, strangeClaws } from './gifts.js'

const BUILDS = { ...BOXES, boulder: BOULDER }
const TICK = 1 / 120
const has = (thing, kind) => (thing.gifts.some((gift) => gift.kind === kind) ? 1 : 0)
const towards = (value, goal, rate, dt) => goal + (value - goal) * Math.exp(-rate * dt)

// How much of each gift is in the thing right now: it drains and fills in a moment, not at once.
const states = new WeakMap()
function stateOf(thing, isNear, time) {
  const grip = has(thing, 'grip'), weight = has(thing, 'weight')
  let state = states.get(thing)
  if (!state) states.set(thing, (state = { time, grip, fold: 1 - grip, foldSpeed: 0, weight, near: isNear ? 1 : 0 }))
  const dt = clamp(time - state.time, 0, 0.1)
  Object.assign(state, {
    time, dt, near: towards(state.near, isNear ? 1 : 0, 9, dt),
    grip: towards(state.grip, grip, grip ? 14 : 5, dt), weight: towards(state.weight, weight, weight ? 5 : 6, dt),
  })
  for (let left = dt; left > 0; left -= TICK) {
    // A spring throws the claws out and they shiver a little; drawn in, they lie against a stop.
    state.foldSpeed += ((1 - grip - state.fold) * 420 - state.foldSpeed * 24) * TICK
    state.fold += state.foldSpeed * TICK
    if (state.fold > 1) Object.assign(state, { fold: 1, foldSpeed: Math.min(0, state.foldSpeed * -0.2) })
  }
  return state
}

// The loose end of a strap is a short chain: it lies on the lid, hangs over the edge and streams behind the thing in flight.
const LINK = 0.03, LINKS = 6, BEND = 0.9, STIFF = 0.03
// Leather bends in arcs: a link never turns far away from the one before it. The first one leaves its buckle to the left.
function bend(p, before, back) {
  const ux = before.x - back.x, uy = before.y - back.y, dx = p.x - before.x, dy = p.y - before.y
  const turn = clamp(Math.atan2(ux * dy - uy * dx, ux * dx + uy * dy), -BEND, BEND) * (1 - STIFF), a = Math.atan2(uy, ux) + turn
  p.x = before.x + Math.cos(a) * LINK
  p.y = before.y + Math.sin(a) * LINK
}
function strapOf(state, { x, y }, tail, half) {
  const root = { x: x + tail.x, y: y + tail.y }, { dt } = state
  if (!state.strap || Math.hypot(state.strap[0].x - root.x, state.strap[0].y - root.y) > 0.6)
    state.strap = Array.from({ length: LINKS + 1 }, (_, i) => ({ x: root.x - i * LINK, y: root.y + 0.002, vx: 0, vy: 0 }))
  const { strap } = state, count = Math.max(1, Math.ceil(dt / TICK)), h = dt / count, from = { ...strap[0] }
  for (let k = 1; dt && k <= count; k++) {
    Object.assign(strap[0], { x: from.x + ((root.x - from.x) * k) / count, y: from.y + ((root.y - from.y) * k) / count })
    const lid = strap[0].y, side = strap[0].x - tail.x - half - 0.012
    for (let i = 1; i <= LINKS; i++) {
      const p = strap[i], before = strap[i - 1], was = { x: p.x, y: p.y }
      p.x += p.vx * h
      p.y += p.vy * h - G * h * h
      bend(p, before, strap[i - 2] ?? { x: before.x + LINK, y: before.y })
      if (p.x > side && p.y < lid) {
        if (p.x - side < lid - p.y) p.x = side
        else p.y = lid
      }
      p.vx = ((p.x - was.x) / h) * (1 - 5 * h)
      p.vy = ((p.y - was.y) / h) * (1 - 5 * h)
    }
  }
  return strap.map((p) => [p.x - x, p.y - y])
}

function drawStrap({ g }, points) {
  g.strokeStyle = INK
  g.lineWidth = 0.013
  g.lineJoin = g.lineCap = 'round'
  g.beginPath()
  g.moveTo(...points[0])
  points.slice(1, -1).forEach(([x, y], i) => g.quadraticCurveTo(x, y, (x + points[i + 2][0]) / 2, (y + points[i + 2][1]) / 2))
  g.lineTo(...points.at(-1))
  g.stroke()
  g.lineJoin = 'miter'
  g.lineCap = 'butt'
}

// The shoe turns on its pin as the slope gets steeper. The slope runs through the middle of the underside of the block.
function drawJoint(pen, { shoe, pin }, { lift }) {
  const slope = Math.atan2(SLOPE.height, lift.foot)
  pen.frame(0, -0.25, slope, () => {
    const relief = reliefOf(pen, slope)
    for (const layer of shoe.layers) drawLayer(pen, layer, relief)
  })
  pen.disc(...pin, 0.05)
  pen.traceRing(...pin, 0.038, 0.01)
  pen.bolts([pin], 0.015)
}

function drawThing(pen, thing, state, { x, y, angle }, { sim, time }) {
  const build = BUILDS[thing.id], relief = reliefOf(pen, angle), heavy = state.weight > 0.02
  build.layers.forEach((layer, i) => {
    drawLayer(pen, layer, relief)
    if (i || !heavy) return
    // The light comes from behind the braces and bands of the layers that follow.
    if (build.hollow) drawCore(pen, build, state, time)
    else drawSeams(pen, build, state, time)
  })
  if (build.mark) pen.engrave(build.mark.text, 0, build.mark.y, build.mark.size)
  if (build.joint) drawJoint(pen, build.joint, sim)
  if (build.tail) drawStrap(pen, strapOf(state, { x, y }, build.tail, thing.size / 2))
  if (build.claws || state.grip > 0.02) drawClaws(pen, build.claws ?? strangeClaws(thing), state)
}

export function drawThings(pen, stage) {
  const { sim, poses, near, time } = stage
  for (const thing of sim.things) {
    const pose = poses.get(thing.body)
    if (!pen.sees(pose.x - 1, pose.x + 1)) continue
    const state = stateOf(thing, thing === near, time)
    pen.frame(pose.x, pose.y, pose.angle, () => drawThing(pen, thing, state, pose, stage))
  }
}
