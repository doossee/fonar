import { TAU } from '../units.js'
import { BELTS } from '../world.js'
import { INK, LIGHT, random, rgba } from './parts.js'
import { box } from './craft.js'
import { mod } from './ease.js'
import { pathOf } from './shapes.js'

// A belt of wooden slats on two roller chains. Heights are measured from the running surface.
const LINK = 0.1
const PITCH = LINK * 2
const TEETH = 12
export const sprocketOf = (teeth) => (teeth * LINK) / TAU
const SPROCKET = sprocketOf(TEETH)
const CHAIN = 0.046
const AXLE = -CHAIN - SPROCKET
const FLOOR = -0.54
const IDLER = 0.056
const END = 0.25
const OVERHANG = 0.1

// A place on the loop of the chain, `s` metres from the left drum along the upper run and round: x, y, direction.
function onLoop({ left, right, run, r }, s) {
  const axle = -CHAIN - r, half = Math.PI * r
  if (s < run) return [left + s, -CHAIN, 0]
  if (s < run + half) {
    const a = (s - run) / r
    return [right + Math.sin(a) * r, axle + Math.cos(a) * r, -a]
  }
  if (s < run * 2 + half) return [right - (s - run - half), axle - r, Math.PI]
  const a = (s - run * 2 - half) / r
  return [left - Math.sin(a) * r, axle - Math.cos(a) * r, Math.PI - a]
}
function loopPath(left, right, r) {
  const path = new Path2D(), axle = -CHAIN - r
  path.moveTo(left, -CHAIN)
  path.lineTo(right, -CHAIN)
  path.arc(right, axle, r, Math.PI / 2, -Math.PI / 2, true)
  path.lineTo(left, axle - r)
  path.arc(left, axle, r, -Math.PI / 2, -Math.PI * 1.5, true)
  return path
}
// The loop of a chain between two drums whose axles are at `left` and `right`, with sprockets of the radius `r`.
export const loopOf = (left, right, r) => ({ left, right, r, axle: -CHAIN - r, run: right - left, total: (right - left) * 2 + TAU * r, loop: loopPath(left, right, r) })
// Iron tongues that lead from the ground to the belt over the gap in front of the drum.
const TOOTHED = [[-0.03, -0.17], [0.025, -0.17], [0.05, -0.045], [0.17, -0.016], [0.17, -0.007], [0.15, 0], [-0.03, 0]]
const comb = (x, side) => TOOTHED.map(([a, b]) => [x + side * a, b])

// Everything that stands still. A raised belt stands on trestles and ends in the open.
function build({ x0, x1, raised }) {
  const left = x0 + END, right = x1 - (raised ? OVERHANG : END)
  const plates = [], idlers = [], legs = []
  for (let x = x0 + 0.75; x < x1 - 0.4; x += 1) {
    plates.push(x)
    for (const at of [x + 0.33, x + 0.67]) if (at < right - 0.3) idlers.push(at)
  }
  for (let x = x0 + 1.25; x < x1 - 0.5; x += 2) legs.push(x)
  const beam = box((x0 + right) / 2, AXLE, right - x0, 0.075), blocks = [left, right].map((x) => box(x, AXLE, 0.13, 0.115))
  const solid = [beam, ...blocks, ...plates.map((x) => box(x, AXLE, 0.3, 0.25)), ...idlers.map((x) => box(x, AXLE + 0.07, 0.022, 0.1))]
  if (!raised) solid.push(comb(x0, 1), comb(x1, -1))
  const inset = plates.map((x) => box(x, AXLE, 0.262, 0.212)).map((points) => [...points, points[0]])
  const stops = [left + 0.09, ...plates.flatMap((x) => [x - 0.16, x + 0.16]), right - 0.09]
  const between = stops.flatMap((x, i) => (i % 2 ? [] : [[x, stops[i + 1]]]))
  return {
    x0, x1, plates, idlers, legs, ...loopOf(left, right, SPROCKET), solid: pathOf(solid, true),
    lines: pathOf([...inset, ...between.flatMap(([a, b]) => [AXLE + 0.025, AXLE - 0.025].map((y) => [[a, y], [b, y]]))]),
    bolts: [...plates.flatMap((x) => box(x, AXLE, 0.225, 0.178)), ...[left, right].flatMap((x) => box(x, AXLE, 0.094, 0.08))],
  }
}
const SHAPES = new Map(BELTS.map((b) => [b.id, build(b)]))

// The section of a slat along the belt and outwards from the middle of the chain. Every third one has an iron strap.
const SLATS = Array.from({ length: 15 }, (_, i) => {
  const next = random(17 + i * 3), half = 0.089 - next() * 0.006, inner = 0.013 + next() * 0.007
  const strap = i % 3 ? [] : [[-0.032, CHAIN], [-0.025, CHAIN + 0.012], [0.025, CHAIN + 0.012], [0.032, CHAIN]]
  const wood = [[-half, inner], [-half, CHAIN - 0.006], [-half + 0.008, CHAIN], ...strap, [half - 0.008, CHAIN], [half, CHAIN - 0.006], [half, inner]]
  return [...wood, [0.036, inner], [0.022, -0.008], [-0.022, -0.008], [-0.036, inner]]
})
export function drawSlats(pen, shape, offset) {
  const { g } = pen, count = Math.round(shape.total / PITCH)
  g.fillStyle = INK
  g.beginPath()
  for (let i = 0; i < count; i++) {
    const s = (((i * PITCH + offset) % shape.total) + shape.total) % shape.total, [x, y, a] = onLoop(shape, s)
    if (!pen.sees(x, x)) continue
    const c = Math.cos(a), n = Math.sin(a)
    SLATS[i % SLATS.length].forEach(([u, out], k) => {
      const px = x + c * u - n * out, py = y + n * u + c * out
      if (k) g.lineTo(px, py)
      else g.moveTo(px, py)
    })
    g.closePath()
  }
  g.fill()
}
// Rollers of the chain and the light on the slats are dashes that run along with the belt.
export function drawChain(pen, { loop, left, right }, offset) {
  const { g } = pen, upper = (y) => [[left - 0.05, y], [right + 0.05, y]]
  g.strokeStyle = INK
  g.lineWidth = 0.012
  g.stroke(loop)
  g.lineCap = 'round'
  g.lineWidth = 0.034
  g.setLineDash([0, LINK])
  g.lineDashOffset = LINK / 2 - offset
  g.stroke(loop)
  g.lineCap = 'butt'
  g.setLineDash([0.13, 0.07])
  g.lineDashOffset = 0.015 - offset
  pen.trace([upper(-0.02)], 0.007)
  g.setLineDash([0.17, 0.03])
  g.lineDashOffset = 0.035 - offset
  pen.edge(upper(-0.004), 0.008)
  g.setLineDash([])
}

// The drive: a chain comes up from the ground to a pinion, and the pinion turns the wheel on the axle of the left drum.
const MODULE = 0.013
const cog = (teeth) => {
  const r = (teeth * MODULE) / 2, points = []
  for (let i = 0; i < teeth; i++)
    for (const [part, out] of [[-0.3, -1.15], [-0.17, 0.85], [0.17, 0.85], [0.3, -1.15]]) {
      const a = ((i + part) / teeth) * TAU, d = r + out * MODULE
      points.push([Math.cos(a) * d, Math.sin(a) * d])
    }
  return { r, teeth, path: pathOf([points], true) }
}
const WHEEL = cog(18), PINION = cog(7)
function drawCog(pen, { r, path }, x, y, angle) {
  const { g } = pen
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.fillStyle = INK
  g.fill(path)
  g.restore()
  pen.traceRing(x, y, r * 0.72, 0.008)
  pen.traceRing(x, y, r * 0.26, 0.008)
}
// `floor` is how far down its chain goes.
export function drawDrive(pen, { left, axle, r }, offset, floor = FLOOR) {
  const turn = -offset / r, x = left + WHEEL.r + PINION.r
  const pinion = Math.PI + Math.PI / PINION.teeth - (turn * WHEEL.teeth) / PINION.teeth
  for (const s of [-1, 1]) pen.chain([[x + s * 0.05, axle], [x + s * 0.05, floor]], -s * pinion * 0.05, 0.05)
  pen.disc(x, axle, 0.05)
  drawCog(pen, WHEEL, left, axle, turn)
  drawCog(pen, PINION, x, axle, pinion)
}

function drawNiche(g, { x0, x1 }) {
  const niche = g.createLinearGradient(0, -0.1, 0, -0.55)
  niche.addColorStop(0, '#1b201f')
  niche.addColorStop(1, '#0a0d0d')
  g.fillStyle = niche
  g.fillRect(x0 - 0.01, FLOOR, x1 - x0 + 0.03, -FLOOR - 0.04)
}
// The green marks tell the direction, and that the belt runs at all.
function drawChevrons(g, plates, side, strength) {
  g.strokeStyle = rgba(LIGHT.speed, 0.45 + strength * 0.55)
  g.shadowColor = rgba(LIGHT.speed, 1)
  g.shadowBlur = 6 + strength * 14
  g.lineWidth = 0.035
  g.beginPath()
  for (const x of plates) {
    g.moveTo(x - side * 0.06, AXLE + 0.095)
    g.lineTo(x + side * 0.06, AXLE)
    g.lineTo(x - side * 0.06, AXLE - 0.095)
  }
  g.stroke()
  g.shadowBlur = 0
}
// The slats, the chain, their wheels and the frame, in the frame of the running surface.
function drawRunning(pen, shape, offset) {
  const { g } = pen, { left, right, idlers } = shape
  drawSlats(pen, shape, offset)
  drawChain(pen, shape, offset)
  for (const x of [left, right]) pen.wheel(x, AXLE, 0.166, Math.PI / 2 - offset / SPROCKET, { spokes: 4, rim: 0.2, hub: 0.26, teeth: TEETH })
  for (const x of idlers) if (pen.sees(x, x)) pen.wheel(x, -CHAIN - 0.017 - IDLER, IDLER, -offset / IDLER, { spokes: 3 })
  g.fillStyle = INK
  g.fill(shape.solid)
  pen.tracePath(shape.lines, 0.008)
  pen.bolts(shape.bolts, 0.009)
}
// A belt on trestles: `draw(pen, offset)` in the frame of its running surface, `at(way)` is where something fixed to a slat is that lay
// at the left drum when nothing had run yet: [x, y, angle]. `drum` is the middle of the left drum.
export function raisedBelt(x0, x1) {
  const shape = build({ x0, x1, raised: true })
  return { draw: (pen, offset) => drawRunning(pen, shape, offset), at: (way) => onLoop(shape, mod(way, shape.total)), drum: { x: shape.left, y: AXLE }, end: { x: shape.right, y: AXLE } }
}
function drawBelt(pen, { top, offset: last, speed }, shape, strength, late) {
  const offset = last - speed * late
  pen.frame(0, top, 0, () => {
    const { g } = pen, { plates, legs } = shape
    drawNiche(g, shape)
    for (const x of legs) {
      pen.rect(x - 0.02, FLOOR, 0.04, 0.3)
      pen.rect(x - 0.06, FLOOR, 0.12, 0.06)
    }
    drawRunning(pen, shape, offset)
    drawDrive(pen, shape, offset)
    if (Math.abs(speed) > 0.05) drawChevrons(g, plates, Math.sign(speed), strength)
  })
}
export function drawBelts(pen, { sim, near, late }) {
  for (const belt of sim.belts) if (pen.sees(belt.x0, belt.x1)) drawBelt(pen, belt, SHAPES.get(belt.id), belt === near ? 1 : 0, late)
}
