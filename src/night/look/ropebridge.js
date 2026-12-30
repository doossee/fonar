import { DT, G } from '../units.js'
import { BRIDGE, waterAt } from '../world.js'
import { hewn } from './tackle.js'
import { INK, random, wind } from './parts.js'
import { drawRope } from './craft.js'
import { clamp, smooth } from './ease.js'
import { pathOf } from './shapes.js'
import { wave } from './water.js'

// Planks lashed to a rope on each side, a hand rope on hangers, and posts with stakes behind them that hold it all.
const { x0, x1, top, h } = BRIDGE
const LONG = x1 - x0
const COUNT = 18
const STEP = LONG / COUNT
const THICK = 0.044
const ROPE = THICK + 0.018
const POST = 0.1
const HAND = 0.8
// The ropes are slack: they give way this many times more than the simulation counts.
const SLACK = 2.3

const PLANKS = Array.from({ length: COUNT }, (_, i) => {
  const next = random(11 + i * 5), half = STEP / 2 - 0.014 - next() * 0.014, tilt = (next() - 0.5) * 0.035, deep = THICK + (next() - 0.5) * 0.012
  const tilted = (points) => points.map(([x, y]) => [x, y + x * tilt])
  const ring = (y, k) => [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => [u * half * 0.84, y + k * u * u])
  const upper = [[-half, -0.01], [-half + 0.014, 0], [half * (next() - 0.5), 0.003], [half - 0.012, 0], [half, -0.012]]
  return {
    outline: tilted([...upper, [half - 0.006, -deep], [-half + 0.008, -deep + 0.005]]),
    rings: tilted(ring(-0.03, 0.016)), core: tilted(ring(-0.038, 0.008)),
    end: i % 3 === 1 ? 0.07 + next() * 0.08 : 0,
  }
})
const LASHING = [[-0.026, 0.006], [0.02, 0.007], [0.028, -ROPE - 0.027], [-0.018, -ROPE - 0.031]]

// Cords between the hand rope and the deck, tied by hand: none is quite upright.
const HANGERS = Array.from({ length: COUNT / 2 - 1 }, (_, i) => {
  const next = random(90 + i * 3)
  return { x: x0 + STEP * (i + 1) * 2, lean: (next() - 0.5) * 0.05, tail: 0.03 + next() * 0.05 }
})

// Draws planks `first`.. at the places that `place(i)` gives: x, height of the surface, slope.
function drawPlanks(pen, first, count, place, time = 0) {
  const { g } = pen, lines = [], ends = []
  g.fillStyle = INK
  g.beginPath()
  for (let i = first; i < first + count; i++) {
    const [x, y, slope] = place(i), at = ([a, b]) => [x + a - b * slope, y + b + a * slope], { outline, rings, core, end } = PLANKS[i]
    for (const points of [outline, LASHING]) {
      points.map(at).forEach(([px, py], k) => (k ? g.lineTo(px, py) : g.moveTo(px, py)))
      g.closePath()
    }
    lines.push(rings.map(at), core.map(at), [[-0.016, 0.002], [0.014, -ROPE - 0.02]].map(at), [[0.012, 0.002], [-0.01, -ROPE - 0.02]].map(at))
    if (end) ends.push([at([0.01, -ROPE - 0.01]), at([0.022 + wind(time, x) * 0.01, -ROPE - end])])
  }
  g.fill()
  for (const line of ends) pen.line(line, 0.011)
  pen.trace(lines, 0.007)
}

// The deck lies on the ropes a little above the bank; under a load the ropes run straight from it to both posts.
function shapeOfDeck(sag, load) {
  const at = clamp(load, x0 + 0.05, x1 - 0.05), u = (at - x0) / LONG, depth = sag * SLACK * Math.sqrt(4 * u * (1 - u))
  const lift = (x) => 0.022 + 0.016 * smooth(Math.min(x - x0, x1 - x) / 0.5)
  const pressed = (x) => {
    const a = (x - x0) / (at - x0), b = (x1 - x) / (x1 - at)
    return depth * Math.max(0, (a + b - Math.sqrt((a - b) ** 2 + 0.05)) / 2)
  }
  return { deck: (x) => top + lift(x) - pressed(x), pressed }
}
// How far above the bank the deck is at `x` while the hero stands at `load`.
export const deckHeight = (sag, load, x) => shapeOfDeck(sag, load).deck(x) - top
const handAt = (x) => top + HAND - 0.34 * 4 * ((x - x0 + POST) / (LONG + POST * 2)) * ((x1 + POST - x) / (LONG + POST * 2))

function drawWhole(pen, { sim, time, walker }) {
  const { deck, pressed } = shapeOfDeck(sim.bridgeSag, walker.x), centre = (i) => x0 + STEP * (i + 0.5)
  const sway = (x) => wind(time, x) * 0.008
  const hand = (x) => [x + sway(x), handAt(x) - pressed(x) * 0.9]
  const rail = [[x0 - POST, top + HAND]], under = [[x0 - POST, top + 0.07], [x0 - 0.02, top + 0.012], [x0 + 0.05, deck(x0) - ROPE + 0.006]]
  for (let i = 0; i < COUNT; i++) {
    rail.push(hand(centre(i)))
    under.push([centre(i), deck(centre(i)) - ROPE])
  }
  rail.push([x1 + POST, top + HAND])
  under.push([x1 - 0.05, deck(x1) - ROPE + 0.006], [x1 + 0.02, top + 0.012], [x1 + POST, top + 0.07])
  drawRope(pen, under, 0.036)
  for (const { x, lean, tail } of HANGERS) {
    const foot = deck(x) - ROPE, [hx, hy] = hand(x + lean), middle = (hy + foot) / 2
    pen.line([[x, foot - 0.02], [x + lean * 0.4 + sway(x), middle], [hx, hy + 0.012]], 0.014)
    pen.line([[hx + 0.012, hy], [hx + 0.024 + sway(x), hy - tail]], 0.009)
    pen.disc(hx, hy, 0.02)
    pen.disc(x, foot, 0.027)
  }
  drawRope(pen, rail, 0.026)
  drawPlanks(pen, 0, COUNT, (i) => [centre(i), deck(centre(i)), (deck(centre(i) + 0.1) - deck(centre(i) - 0.1)) / 0.2], time)
}

// A post with the hand rope wound round its head and the deck rope round its foot, and a stake that holds it back.
const ANCHORS = [[x0 - POST, -1], [x1 + POST, 1]].map(([x, out]) => {
  const turns = [...[0.735, 0.758, 0.782, 0.806, 0.829].map((y) => [y, 0.058]), ...[0.045, 0.07, 0.094].map((y) => [y, 0.066])]
  const post = hewn([x, top - 0.2], [x + out * 0.035, top + 0.92], 0.108, 0.088, 5 + out, 0.22)
  const stake = hewn([x + out * 0.78, top - 0.2], [x + out * 0.88, top + 0.17], 0.05, 0.036, 9 + out)
  const winding = turns.map(([y, half]) => [[x + out * 0.02 - half, top + y - 0.007], [x + out * 0.02 + half, top + y + 0.007]])
  return {
    x, out, post, stake, winding: pathOf(winding), solid: pathOf([post, stake], true),
    lines: pathOf([[-0.024, 0.26, 0.7], [-0.003, 0.13, 0.52], [0.004, 0.58, 0.71], [0.026, 0.17, 0.63]].map(([a, from, to]) => [0, 0.3, 0.7, 1].map((k) => {
      const y = from + (to - from) * k
      return [x + a + out * 0.031 * (y + 0.2) + Math.sin(k * 3) * 0.004, top + y]
    }))),
    guy: [[x + out * 0.05, top + HAND - 0.02], [x + out * 0.44, top + 0.425], [x + out * 0.85, top + 0.09]],
    end: [[x + out * 0.075, top + 0.75], [x + out * 0.09, top + 0.68], [x + out * 0.083, top + 0.6]],
  }
})
function drawAnchor(pen, { x, out, post, stake, winding, solid, lines, guy, end }, time) {
  const { g } = pen, breath = wind(time, x) * 0.012
  drawRope(pen, guy.map(([a, b], i) => [a + (i === 1 ? breath : 0), b]), 0.022)
  g.fillStyle = INK
  g.fill(solid)
  pen.tracePath(lines, 0.009)
  pen.rim(post, 0.014)
  pen.rim(stake, 0.01)
  g.strokeStyle = INK
  g.lineWidth = 0.022
  g.lineCap = 'round'
  g.stroke(winding)
  pen.line([[x + out * 0.83, top + 0.075], [x + out * 0.88, top + 0.1]], 0.03)
  g.lineCap = 'butt'
  pen.tracePath(winding, 0.007)
  pen.line(end.map(([a, b], i) => [a + breath * i, b]), 0.015)
}

// What is left after the bridge has broken: ropes that swing down from the posts and come to rest on the walls of the pit.
const GAP = 0.16
const torn = new WeakMap()
function tear({ bridgeSag }, walker) {
  const { deck } = shapeOfDeck(bridgeSag, walker.x)
  const strand = (from, dir, long, y, width, cords) => ({
    width, cords, nodes: Array.from({ length: Math.round(long / GAP) + 1 }, (_, i) => {
      const x = from + dir * GAP * i
      return { x, y: y(x), px: x, py: y(x) }
    }),
  })
  return [
    strand(x0, 1, 2.4, (x) => deck(x) - 0.03, 0.036, false), strand(x1, -1, 1.9, (x) => deck(x) - 0.03, 0.036, false),
    strand(x0 - POST + 0.05, 1, 2.1, handAt, 0.026, true), strand(x1 + POST - 0.05, -1, 2.6, handAt, 0.026, true),
  ]
}
function keepOut(node) {
  const depth = top + 0.015 - node.y, inside = Math.max(x0 + 0.02 - node.x, node.x - x1 + 0.02)
  if (depth <= 0 || inside <= 0) return
  if (depth < inside) node.y = top + 0.015
  else node.x = node.x < (x0 + x1) / 2 ? x0 + 0.02 : x1 - 0.02
}
function swing({ nodes }, time) {
  for (const node of nodes.slice(1)) {
    const { x, y } = node
    node.x += (x - node.px) * 0.99 + wind(time, x) * 0.35 * DT ** 2
    node.y += (y - node.py) * 0.99 - G * DT ** 2
    node.px = x
    node.py = y
  }
  for (let round = 0; round < 12; round++)
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1], b = nodes[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-6, k = (d - GAP) / d / (i === 1 ? 1 : 2)
      if (i > 1) {
        a.x += dx * k
        a.y += dy * k
      }
      b.x -= dx * k
      b.y -= dy * k
      keepOut(b)
    }
}
function drawTorn(pen, { sim, time, walker }) {
  if (!torn.has(sim)) torn.set(sim, { time, strands: tear(sim, walker) })
  const memory = torn.get(sim), steps = Math.min(90, Math.round((time - memory.time) * 60))
  for (let i = 0; i < steps; i++) for (const strand of memory.strands) swing(strand, time)
  memory.time = time
  for (const { nodes, width, cords } of memory.strands) {
    const points = nodes.map(({ x, y }) => [x, y]), [bx, by] = points.at(-2), [ex, ey] = points.at(-1)
    drawRope(pen, points, width)
    for (const [out, long] of [[-0.35, 0.09], [0.05, 0.13], [0.4, 0.07]]) {
      const dx = ((ex - bx) / GAP) * long, dy = ((ey - by) / GAP) * long
      pen.line([[ex, ey], [ex + dx - dy * out, ey + dy + dx * out]], 0.009)
    }
    if (cords) for (let i = 3; i < nodes.length - 1; i += 3) {
      const { x, y, px } = nodes[i], long = 0.1 + ((i * 7) % 5) * 0.05
      const lag = Math.max(-long * 0.5, Math.min(long * 0.5, (px - x) * 1.6)) + wind(time, x) * 0.012
      pen.line([[x, y], [x + lag * 0.35, y - long * 0.6], [x + lag, y - long]], 0.012)
      pen.disc(x, y, 0.019)
    }
  }
}
// A piece of the deck falls as the physics tells. Once it has been under water, it swims: the water clings to it, so that
// it comes up without a leap, follows the waves and has half of its wood above them.
const SWIMS = h / 2 - THICK * 0.45
const soaked = new WeakMap()
function placeOfPiece({ body }, time) {
  const { x, y } = body.translation(), water = waterAt(x), angle = body.rotation()
  if (y < water && !soaked.has(body)) soaked.set(body, { since: time, lying: Math.round(angle / Math.PI) * Math.PI })
  if (!soaked.has(body)) return { x, y, angle, wet: false }
  // Loose wood does not stand on end: it lies down on the water.
  const { since, lying } = soaked.get(body), steep = (angle - lying) * (1 - smooth((time - since) / 0.4))
  const level = water + wave(x, time) - SWIMS, over = Math.max(0, y - water)
  const calm = Math.exp(-over * 6), slope = Math.atan((wave(x + 0.2, time) - wave(x - 0.2, time)) / 0.4)
  return { x, y: Math.min(y, water) - water + level + 0.03 * (1 - calm), angle: lying + steep * calm + slope * 0.6, wet: true }
}
const GLEAM = 'rgba(206,214,210,0.42)'
function drawPiece(pen, piece, i, time) {
  const { x, y, angle, wet } = placeOfPiece(piece, time), { w } = piece, per = COUNT / 6
  pen.frame(x, y, angle, () => {
    const at = (k) => (k - i * per - (per - 1) / 2) * STEP
    drawRope(pen, [[-w / 2 - 0.05, h / 2 - ROPE - 0.02], [-w / 2, h / 2 - ROPE], [w / 2, h / 2 - ROPE], [w / 2 + 0.06, h / 2 - ROPE - 0.03]], 0.036)
    drawPlanks(pen, i * per, per, (k) => [at(k), h / 2, 0])
    if (!wet) return
    // Wet wood shines like the water round it.
    for (let k = i * per; k < (i + 1) * per; k++) {
      const middle = at(k), top = h / 2 - 0.005
      pen.line([[middle - STEP * 0.4, top], [middle + STEP * 0.33, top]], 0.008, GLEAM)
    }
  })
}

export function drawRopeBridge(pen, stage) {
  if (!pen.sees(x0 - 1, x1 + 1)) return
  stage.sim.planks.forEach((piece, i) => drawPiece(pen, piece, i, stage.time))
  for (const anchor of ANCHORS) drawAnchor(pen, anchor, stage.time)
  if (stage.sim.bridge) drawWhole(pen, stage)
  else drawTorn(pen, stage)
}
