import { TAU } from '../units.js'
import { BELTS } from '../world.js'
import { INK, LIGHT, random, rgba } from './parts.js'
import { box } from './craft.js'
import { pathOf } from './shapes.js'

// A belt of wooden slats on two roller chains. Heights are measured from the running surface.
const LINK = 0.1
const PITCH = LINK * 2
const TEETH = 12
const SPROCKET = (TEETH * LINK) / TAU
const CHAIN = 0.046
const AXLE = -CHAIN - SPROCKET
const HALF_TURN = Math.PI * SPROCKET
const FLOOR = -0.54
const IDLER = 0.056
const END = 0.25
const OVERHANG = 0.15

// A place on the loop of the chain, `s` metres from the left drum along the upper run and round: x, y, direction.
function onLoop({ left, right, run }, s) {
  if (s < run) return [left + s, -CHAIN, 0]
  if (s < run + HALF_TURN) {
    const a = (s - run) / SPROCKET
    return [right + Math.sin(a) * SPROCKET, AXLE + Math.cos(a) * SPROCKET, -a]
  }
  if (s < run * 2 + HALF_TURN) return [right - (s - run - HALF_TURN), AXLE - SPROCKET, Math.PI]
  const a = (s - run * 2 - HALF_TURN) / SPROCKET
  return [left - Math.sin(a) * SPROCKET, AXLE - Math.cos(a) * SPROCKET, Math.PI - a]
}
function loopPath(left, right) {
  const path = new Path2D()
  path.moveTo(left, -CHAIN)
  path.lineTo(right, -CHAIN)
  path.arc(right, AXLE, SPROCKET, Math.PI / 2, -Math.PI / 2, true)
  path.lineTo(left, AXLE - SPROCKET)
  path.arc(left, AXLE, SPROCKET, -Math.PI / 2, -Math.PI * 1.5, true)
  return path
}
// Iron tongues that lead from the ground to the belt over the gap in front of the drum.
const TOOTHED = [[-0.03, -0.17], [0.025, -0.17], [0.05, -0.045], [0.17, -0.016], [0.17, -0.007], [0.15, 0], [-0.03, 0]]
const comb = (x, side) => TOOTHED.map(([a, b]) => [x + side * a, b])

// Everything that stands still. The last belt ends over a pit, so its drum is seen against the mist there.
function build({ id, x0, x1 }) {
  const open = id === 'thrower', left = x0 + END, right = x1 - (open ? OVERHANG : END), run = right - left
  const plates = [], idlers = [], legs = []
  for (let x = x0 + 0.75; x < x1 - 0.4; x += 1) {
    plates.push(x)
    for (const at of [x + 0.33, x + 0.67]) if (at < right - 0.3) idlers.push(at)
  }
  for (let x = x0 + 1.25; x < x1 - 0.5; x += 2) legs.push(x)
  const beam = box((x0 + right) / 2, AXLE, right - x0, 0.075), blocks = [left, right].map((x) => box(x, AXLE, 0.13, 0.115))
  const solid = [beam, ...blocks, ...plates.map((x) => box(x, AXLE, 0.3, 0.25)), comb(x0, 1), ...idlers.map((x) => box(x, AXLE + 0.07, 0.022, 0.1))]
  if (open) solid.push([[right - 0.03, AXLE], [right + 0.03, AXLE], [right - 0.33, FLOOR], [right - 0.42, FLOOR]])
  else solid.push(comb(x1, -1))
  const inset = plates.map((x) => box(x, AXLE, 0.262, 0.212)).map((points) => [...points, points[0]])
  const stops = [left + 0.09, ...plates.flatMap((x) => [x - 0.16, x + 0.16]), right - 0.09]
  const between = stops.flatMap((x, i) => (i % 2 ? [] : [[x, stops[i + 1]]]))
  return {
    x0, x1, open, left, right, run, plates, idlers, legs, total: run * 2 + HALF_TURN * 2, loop: loopPath(left, right), solid: pathOf(solid, true),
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
function drawSlats(pen, shape, offset) {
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
function drawChain(pen, { loop, left, right }, offset) {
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
function drawDrive(pen, { left }, offset) {
  const turn = -offset / SPROCKET, x = left + WHEEL.r + PINION.r
  const pinion = Math.PI + Math.PI / PINION.teeth - (turn * WHEEL.teeth) / PINION.teeth
  for (const s of [-1, 1]) pen.chain([[x + s * 0.05, AXLE], [x + s * 0.05, FLOOR]], -s * pinion * 0.05, 0.05)
  pen.disc(x, AXLE, 0.05)
  drawCog(pen, WHEEL, left, AXLE, turn)
  drawCog(pen, PINION, x, AXLE, pinion)
}

function drawNiche(g, { x0, x1, open }) {
  const niche = g.createLinearGradient(0, -0.1, 0, -0.55)
  niche.addColorStop(0, '#1b201f')
  niche.addColorStop(1, '#0a0d0d')
  g.fillStyle = niche
  // The end drum of the last belt turns in the open above the pit; only its lower half has rock behind it.
  const back = open ? x1 - 0.25 : x1 + 0.01
  g.fillRect(x0 - 0.01, FLOOR, back - x0 + 0.02, -FLOOR - 0.04)
  if (open) g.fillRect(back, FLOOR, x1 + 0.01 - back, 0.3)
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
function drawBelt(pen, { top, offset: last, speed }, shape, strength, late) {
  const offset = last - speed * late
  pen.frame(0, top, 0, () => {
    const { g } = pen, { left, right, plates, idlers, legs } = shape
    drawNiche(g, shape)
    for (const x of legs) {
      pen.rect(x - 0.02, FLOOR, 0.04, 0.3)
      pen.rect(x - 0.06, FLOOR, 0.12, 0.06)
    }
    drawSlats(pen, shape, offset)
    drawChain(pen, shape, offset)
    for (const x of [left, right]) pen.wheel(x, AXLE, 0.166, Math.PI / 2 - offset / SPROCKET, { spokes: 4, rim: 0.2, hub: 0.26, teeth: TEETH })
    for (const x of idlers) if (pen.sees(x, x)) pen.wheel(x, -CHAIN - 0.017 - IDLER, IDLER, -offset / IDLER, { spokes: 3 })
    g.fillStyle = INK
    g.fill(shape.solid)
    pen.tracePath(shape.lines, 0.008)
    pen.bolts(shape.bolts, 0.009)
    drawDrive(pen, shape, offset)
    if (Math.abs(speed) > 0.05) drawChevrons(g, plates, Math.sign(speed), strength)
  })
}
export function drawBelts(pen, { sim, near, late }) {
  for (const belt of sim.belts) if (pen.sees(belt.x0, belt.x1)) drawBelt(pen, belt, SHAPES.get(belt.id), belt === near ? 1 : 0, late)
}
