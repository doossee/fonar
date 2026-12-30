import { TAU } from '../units.js'
import { GROUND, BELTS, LOG, BUTTON, PLATE, LEVER, CRATE_BANK } from '../world.js'
import { CART } from '../cart.js'
import { DRUM } from '../drum.js'
import { SWING } from '../swing.js'
import { SLOPE } from '../slope.js'
import { THROW } from '../throw.js'
import { clamp } from './ease.js'
import { INK, random, rgba, rough, wind } from './parts.js'
import { HANGING, TUFTS, drawFloating, drawPitEdges } from './pit.js'
import { starPull, upturn, wallOf } from './pitwall.js'
import { createPlants } from './plants.js'
import { RELICS } from './relics.js'
import { rockCracks, rockEdge } from './rock.js'
import { bareStone, drawShaftEdges, dressed, hewnWall } from './shaft.js'
import { follow } from './shapes.js'

const CELL = 4
export const BOTTOM = -12
const next = random(99)
const pick = (a, b) => a + next() * (b - a)

// Land and the beds of the belts, joined into masses with pits between them.
// The wagon track lies in a bed: the feet and the wheels are on the heads of its rails, the ground is lower.
const BED = { ...GROUND.find((piece) => piece.x0 === 42), deep: 0.1 }
const LAND = GROUND.map((piece) => (piece.x0 === BED.x0 ? { ...piece, top: piece.top - BED.deep } : piece))
const PIECES = [...LAND, ...BELTS.map(({ x0, x1, top }) => ({ x0, x1, top: top - 0.52, belt: true }))].sort((a, b) => a.x0 - b.x0)
const MASSES = PIECES.reduce((list, piece) => {
  const last = list.at(-1)
  if (last && Math.abs(last.at(-1).x1 - piece.x0) < 1e-6) last.push(piece)
  else list.push([piece])
  return list
}, [])
const LEFT_WALL = MASSES[0][0].x0

const ROCK = rockEdge(LEFT_WALL, pick)
// The wall of a pit, eaten away under the lip. `into` points to the land.
function cliff(x, top, into) {
  const list = [[x, top - 0.05]]
  for (let y = top - 0.22; y > BOTTOM; y -= pick(0.16, 0.42))
    list.push([x + into * Math.max(0.005, Math.min(0.16, (top - y) * 0.11) + rough(y * 1.9, x) * 0.055), y])
  return [...list, [x + into * 0.1, BOTTOM]]
}
// Walls along which a machine runs or on which it is fastened: they are nearly flat and nothing grows out of them.
const TIGHT = [BED.x0, SLOPE.topX + 2.1]
const tight = (x) => TIGHT.some((at) => Math.abs(at - x) < 0.05)
// The wall between two pieces of land of different height, from its foot up. It is worn into the higher piece,
// most of all under the edge; where the child can lean on it, it stays close to the straight wall of the physics.
function step(x, low, high, into) {
  const list = [], deep = tight(x) ? 0.4 : 1.3
  for (let y = low + 0.06; y < high - 0.1; y += pick(0.1, 0.24)) {
    const worn = deep * (0.25 + 0.75 * ((y - low) / (high - low)) ** 2)
    list.push([x + into * Math.max(0, (rough(y * 3.1, x) * 0.045 + 0.034) * worn), y])
  }
  return [...list, [x + into * 0.004, high - 0.035], [x + into * 0.03, high - 0.004]]
}
function crown({ x0, x1, top, belt }) {
  if (belt) return [[x0, top], [x1, top]]
  const list = [[x0, top]]
  for (let x = x0 + pick(0.12, 0.3); x < x1 - 0.12; x += pick(0.14, 0.36)) list.push([x, top + Math.max(-0.004, rough(x * 2.6, 3) * 0.013)])
  return [...list, [x1, top]]
}
const tops = [], steps = []
// All chance comes from one stream: a place with a wall of its own still takes its part of it, or every other place would change.
const pitWall = (x, top, into) => {
  const worn = cliff(x, top, into)
  return wallOf(x) ?? worn
}
const lands = MASSES.map((mass, i) => {
  const outline = [], left = i ? pitWall(mass[0].x0, mass[0].top, 1) : null
  if (left) outline.push(...left.toReversed())
  else {
    outline.push([LEFT_WALL - 14, BOTTOM], [LEFT_WALL - 14, 20])
    outline.push(...ROCK)
  }
  mass.forEach((piece, k) => {
    const points = dressed(piece, crown(piece)), before = mass[k - 1]
    if (before && !piece.belt && !before.belt && Math.abs(before.top - piece.top) > 0.2) {
      const low = Math.min(before.top, piece.top), high = Math.max(before.top, piece.top), into = piece.top > before.top ? 1 : -1
      const worn = step(piece.x0, low, high, into), wall = hewnWall(piece.x0) ?? worn, down = [...wall].reverse()
      outline.push(...(into > 0 ? wall : down))
      steps.push({ x: piece.x0, low, high, out: -into, line: down })
    }
    outline.push(...points)
    if (!piece.belt) tops.push({ x0: piece.x0, x1: piece.x1, points })
  })
  const last = mass.at(-1), right = pitWall(last.x1, last.top, -1)
  outline.push(...right)
  const path = new Path2D()
  follow(path, outline, true)
  const walls = [left && { line: left, top: mass[0].top, out: -1 }, { line: right, top: last.top, out: 1 }].filter(Boolean)
  return { x0: i ? mass[0].x0 : LEFT_WALL - 14, x1: last.x1, path, walls }
})
// Roots that hang out of the walls of the pits.
const wallAt = (line, y) => {
  const k = Math.max(1, line.findIndex(([, py]) => py <= y)), [ax, ay] = line[k - 1], [bx, by] = line[k]
  return ax + (bx - ax) * Math.max(0, Math.min(1, (y - ay) / (by - ay)))
}
// A root thins out to its tip and lets go a few fine hairs. It is kept round its own beginning.
// `free` is how far it may stand off the wall, in metres.
function root(line, top, out, y, long, width, free = 0.22) {
  const x = wallAt(line, y) - out * 0.03
  const away = pick(free * 0.23, free) + (wallAt(line, top) - x) * out, side = random(Math.round(next() * 1e6))
  const at = (t) => [out * away * (1 - (1 - t) ** 2.4) + rough(t * 5, y * 7) * Math.min(0.05, free * 0.3) * t, -long * t ** 1.25 - 0.01]
  const mid = Array.from({ length: 13 }, (_, k) => at(k / 12)), path = new Path2D(), hairs = new Path2D()
  const edge = (sign) => mid.map(([px, py], k) => {
    const [ax, ay] = mid[Math.max(0, k - 1)], [bx, by] = mid[Math.min(12, k + 1)], d = Math.hypot(bx - ax, by - ay) || 1
    const r = (width / 2) * (1 - (k / 12) ** 1.6) * (1 + 0.25 * Math.sin(k * 2.7 + y * 9)) + 0.0025
    return [px - ((by - ay) / d) * r * sign, py + ((bx - ax) / d) * r * sign]
  })
  follow(path, [...edge(1), ...edge(-1).reverse()], true)
  for (let k = 3; k < 12; k++) {
    if (side() < 0.45) continue
    const [px, py] = mid[k], turn = (side() - 0.35) * Math.min(0.16, free * 0.7)
    hairs.moveTo(px, py)
    hairs.quadraticCurveTo(px + turn, py - 0.03, px + turn * 1.2, py - 0.05 - side() * 0.13)
  }
  return { x, y, long, path, hairs, tip: mid[12], phase: next() * TAU, pull: starPull(x, y - long / 2) }
}
export const roots = lands.flatMap(({ walls }) => walls.flatMap(({ line, top, out }) => {
  const wild = Array.from({ length: 9 }, () => root(line, top, out, top - pick(0.05, 0.9), pick(0.2, 0.95), pick(0.01, 0.036)))
  return HANGING.get(line) ?? wild
}))
for (const y of [2.3, 2.9, 3.2, 4.1, 4.4, 5.2, 5.9, 6.6]) roots.push(root(ROCK, y, 1, y, pick(0.35, 1.1), pick(0.014, 0.036)))
export const leanOf = ({ x, long, phase, pull }, time) => (wind(time, x) * 0.02 + Math.sin(time * 0.9 + phase) * 0.012 + pull) * long

// What lies in the soil: layers, stones, roots and, rarely, something lost long ago.
const cells = new Map()
const cellOf = (x) => {
  const key = Math.floor(x / CELL)
  if (!cells.has(key)) cells.set(key, { x0: key * CELL, soil: new Path2D(), blades: [], front: [], plants: [], stones: [] })
  return cells.get(key)
}
// Nothing grows round the lever of the drum and before the foot of the oak.
const CLEAR = [[DRUM.lever - 0.4, DRUM.lever + 0.4], [162.4, 164.8]]
const within = (list, x) => list.some(([a, b]) => x > a && x < b)
// What would lie or grow there or where the stone is hewn is made as well, for its part of the chance, and left out.
const lay = (list, x, thing) => bareStone(x) || within(CLEAR, x) || list.push(thing)
const soilAt = (x) => (bareStone(x) ? new Path2D() : cellOf(x).soil)
const pebble = (x, y, r, flat = 0.7) => {
  const count = 5 + Math.floor(next() * 4), turn = next() * TAU
  return Array.from({ length: count }, (_, i) => {
    const a = turn + (i / count) * TAU, d = r * pick(0.78, 1.1)
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * flat]
  })
}
// It stays in its piece of land: beside a belt it goes down along the box.
function rootlet(path, land, x, y, a, long, depth) {
  const points = [[x, y]]
  for (let i = 0; i < 6; i++) {
    a += pick(-0.4, 0.4)
    x = clamp(x + (Math.cos(a) * long) / 6, land.x0 + 0.05, land.x1 - 0.05)
    y += (Math.sin(a) * long) / 6
    points.push([x, y])
    if (depth && next() < 0.3) rootlet(path, land, x, y, a + pick(-0.9, 0.9), long * 0.45, depth - 1)
  }
  follow(path, points)
}
function layers({ x0, x1, top }) {
  for (const depth of [0.24, 0.5, 0.92, 1.5, 2.3])
    for (let x = x0 + pick(0.05, 0.9); x < x1 - 0.3;) {
      const to = Math.min(x1 - 0.12, x + pick(0.4, 2.1)), line = [], { soil } = cellOf(x)
      for (let at = x; at < to; at += 0.16) line.push([at, top - depth + rough(at * 0.9, depth * 7) * 0.07 + upturn(at)])
      const buried = line.filter(([, y]) => y < top - 0.08)
      if (buried.length > 1) follow(soil, buried)
      x = to + pick(0.2, 1.3)
    }
  for (let x = x0 + 0.2; x < x1 - 0.2; x += pick(0.14, 0.62)) {
    const r = 0.018 + next() ** 3 * 0.16, y = top - 0.1 - r - next() * 2.6, { soil } = cellOf(x), stone = pebble(x, y, r)
    follow(soil, stone, true)
    if (r > 0.07) follow(soil, [stone[0], [x + r * 0.1, y + r * 0.1], stone[3]])
  }
}
function bury(piece) {
  const { x0, x1, top } = piece
  layers(piece)
  for (let x = x0 + pick(0.2, 1); x < x1 - 0.2; x += pick(0.6, 1.9))
    rootlet(soilAt(x), piece, x, top - 0.02, -Math.PI / 2 + pick(-0.5, 0.5), pick(0.25, 1.05), 2)
  for (let x = x0 + pick(2, 7); x < x1 - 0.6; x += pick(6, 13)) RELICS[Math.floor(next() * RELICS.length)](cellOf(x).soil, x, top - pick(0.75, 1.7))
}

for (const crack of rockCracks(ROCK)) follow(cellOf(crack[0][0]).soil, crack)

// Nothing grows where a machine works; along its way the grass stays short.
const BARE = [
  [BUTTON.x - 0.7, BUTTON.x + 0.7], [PLATE.x - 0.85, PLATE.x + 0.85], [LOG.x - 0.72, LOG.x + 0.72],
  [98, 99.95], [SWING.crankX - 0.28, SWING.crankX + 0.28], [LEVER.x - 0.5, LEVER.x + 0.5],
]
const LOW = [
  [CART.x - 1.2, -19], [CRATE_BANK.x0 + 1, CRATE_BANK.x1], [BED.x0, BED.x1], [THROW.home - 1.2, THROW.edge], [SLOPE.topX - SLOPE.far - 0.5, SLOPE.topX],
]

const PLANTS = createPlants(next)
function plant({ x0, x1, top }) {
  for (let x = x0 + 0.04; x < x1 - 0.04; x += pick(0.02, 0.09)) {
    const lush = rough(x * 0.42, 1), low = within(LOW, x)
    if (within(BARE, x) || next() > 0.5 + lush * 0.5) continue
    const h = (low ? 0.05 : 0.07) + next() ** 3 * (low ? 0.1 : 0.2 + Math.max(0, lush) * 0.3)
    const blade = { x, top, h, bend: (pick(-0.4, 0.4) + starPull(x, top) * 1.6) * h, w: 0.005 + h * 0.022 }
    lay(next() < 0.17 && h < 0.2 ? cellOf(x).front : cellOf(x).blades, x, blade)
  }
  for (let x = x0 + pick(0.3, 1.2); x < x1 - 0.3; x += pick(0.8, 2.6)) {
    if (within(BARE, x - 0.2) || within(BARE, x + 0.2) || within(LOW, x)) continue
    const kind = ['fern', 'seeds', 'mushrooms', 'fern', 'sapling', 'seeds', 'flower', 'mushrooms'][Math.floor(next() * 8)]
    lay(cellOf(x).plants, x, { x, top: top - 0.01, kind, pull: starPull(x, top) * 1.2, ...PLANTS[kind](pick(0.26, 0.5)) })
  }
  for (let x = x0 + pick(0.2, 0.9); x < x1 - 0.2; x += pick(0.35, 1.7)) {
    if (within(BARE, x)) continue
    const r = 0.022 + next() ** 3 * 0.13
    const stone = pebble(x, top + r * 0.22, r, 0.62)
    if (!within([[BED.x0, BED.x1]], x)) lay(cellOf(x).stones, x, stone)
  }
}
for (const piece of PIECES) if (!piece.belt) { bury(piece); plant(piece) }

// Turf that hangs over an edge: a sod with a torn underside, and long grass that has fallen over it.
function sod(x, top, out) {
  const path = new Path2D(), hairs = new Path2D(), lip = pick(0.055, 0.08), at = ([u, v]) => [out * u, v]
  const torn = Array.from({ length: 16 }, (_, k) => [lip * (1 - k / 8) + pick(-0.008, 0.008), -(0.06 + next() ** 3 * 0.15)])
  follow(path, [[-0.4, 0], [-0.16, 0.012], [0, 0.01], [lip * 0.75, -0.014], [lip, -0.045], ...torn, [-0.4, -0.12]].map(at), true)
  for (let i = 0; i < 13; i++) {
    const from = pick(-0.13, lip * 0.8), over = Math.max(from, lip * 0.6) + pick(0.02, 0.05), w = pick(0.005, 0.008)
    const [tipX, tipY] = at([lip + pick(-0.01, 0.055), -(0.06 + next() ** 2 * 0.3)])
    path.moveTo(...at([from - 0.012, -0.012]))
    path.quadraticCurveTo(...at([over + w, 0.05]), tipX, tipY)
    path.quadraticCurveTo(...at([over - w, 0.03]), ...at([from + 0.012, -0.012]))
  }
  roots.push({ x, y: top, long: 0.35, path, hairs, tip: at([lip, -0.05]), phase: next() * TAU, pull: 0 })
  if (bareStone(x)) return
  const crest = tops.find(({ x0, x1, points }) => (out > 0 ? x1 : x0) === x && Math.abs(points.at(out > 0 ? -1 : 0)[1] - top) < 0.05).points
  const round = [[0.045, -0.008], [lip, -0.045]].map(([u, v]) => [x + out * u, top + v])
  if (out > 0) crest.push(...round)
  else crest.unshift(...round.reverse())
}
// Earth has crumbled from the wall and lies at its foot with a few stones, too low and too steep to be a stair.
const heaps = []
function crumble({ x, low, high, out, line }) {
  const path = new Path2D(), wide = pick(0.1, 0.15), tall = Math.min(0.17, (high - low) * 0.2)
  const slope = [[1, -0.02], [0.7, 0.02], [0.36, tall * 0.42], [0.2, tall * 0.62], [0, tall]].map(([u, v]) => [wide * u, v])
  follow(path, [[-0.1, -0.05], ...slope, [-0.1, tall * 1.2]].map(([u, v]) => [x + out * u, low + v]), true)
  lay(heaps, x, { x, path })
  for (const [u, r] of [[0.06, pick(0.055, 0.075)], [0.17, pick(0.035, 0.05)], [0.27, pick(0.018, 0.03)]])
    lay(cellOf(x).stones, x, pebble(x + out * u, low + r * 0.3, r, 0.75))
  for (let i = 0, count = high - low > 1 ? 4 : 0; i < count; i++) {
    const y = high - 0.07 - 0.62 * ((i + next()) / count)
    roots.push(root(line, high, out, y, pick(0.12, 0.42), pick(0.009, 0.024), 0.055))
  }
}
for (const wall of steps) if (!tight(wall.x)) {
  sod(wall.x, wall.high, wall.out)
  crumble(wall)
}
// The edges of the pits that no machine needs.
for (const [x, out] of [[-4, 1], [-2.8, -1], [10, 1], [11.3, -1], [110.9, 1], [119.2, -1]])
  sod(x, PIECES.find(({ x0, x1 }) => (out > 0 ? x1 : x0) === x).top, out)
for (const piece of PIECES) if (piece.belt) layers(piece)
for (const blade of TUFTS) cellOf(blade.x).blades.push(blade)
const grown = roots.filter(({ x }) => !bareStone(x))

const visible = (pen) => [...cells.values()].filter((c) => pen.sees(c.x0 - 2.5, c.x0 + CELL + 2.5))

// How far a tip moves: the wind bends it, and the hero parts it when walking through.
function sway(time, { x, top, h }, walker) {
  const blow = wind(time, x) * h * 0.3, d = x - walker.x
  const near = Math.max(0, 1 - Math.abs(d) / 0.4)
  if (!near || Math.abs(top - walker.y) > 0.25) return [blow, 0]
  const press = near ** 1.4
  return [blow * (1 - press) + (d / (Math.abs(d) + 0.07)) * press * Math.min(h, 0.32) * 0.85, press * 0.42]
}
function drawBlades(g, list, time, walker) {
  g.beginPath()
  for (const blade of list) {
    const { x, top, h, bend, w } = blade, [lean, press] = sway(time, blade, walker)
    const tx = x + bend + lean, ty = top + h * (1 - press), mx = x + bend * 0.2 + lean * 0.3, my = top + h * 0.58
    g.moveTo(x - w, top - 0.03)
    g.quadraticCurveTo(mx - w * 0.8, my, tx, ty)
    g.quadraticCurveTo(mx + w * 0.8, my, x + w, top - 0.03)
  }
  g.fill()
}

export function drawLand(pen, time) {
  const { g } = pen
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = INK
  g.fillStyle = INK
  g.lineWidth = 0.005
  for (const r of grown) {
    if (!pen.sees(r.x - 1, r.x + 1)) continue
    g.save()
    g.transform(1, 0, -leanOf(r, time) / r.long, 1, r.x, r.y)
    g.fill(r.path)
    g.stroke(r.hairs)
    g.restore()
  }
  for (const { x0, x1, path } of lands) if (pen.sees(x0, x1)) g.fill(path)
  for (const { x, path } of heaps) if (pen.sees(x, x)) g.fill(path)
  for (const { soil } of visible(pen)) pen.tracePath(soil, 0.011, 0.62)
  for (const { x0, x1, points } of tops) if (pen.sees(x0, x1)) pen.edge(points, 0.02)
  drawPitEdges(pen)
  drawShaftEdges(pen)
  g.lineCap = g.lineJoin = 'butt'
  g.lineJoin = 'miter'
}
// Grass and plants behind everything that stands on the ground.
export function drawPlants(pen, time, walker) {
  const { g } = pen, near = visible(pen)
  drawFloating(pen, time)
  for (const { stones } of near)
    for (const stone of stones) {
      pen.shape(stone)
      pen.rim(stone, 0.012)
    }
  g.fillStyle = INK
  drawBlades(g, near.flatMap((c) => c.blades), time, walker)
  for (const { plants } of near)
    for (const { x, top, kind, fill, stems, petals, give, pull } of plants) {
      const [lean] = sway(time, { x, top, h: 0.4 }, walker)
      g.save()
      g.transform(1, 0, lean * give * 2.2 + pull, 1, x, top)
      g.strokeStyle = g.fillStyle = INK
      g.lineWidth = kind === 'sapling' ? 0.016 : 0.011
      g.stroke(stems)
      g.fill(fill)
      if (petals) {
        g.fillStyle = rgba([206, 214, 208], 0.55 + 0.4 * pen.glow(x, top + 0.2))
        g.fill(petals)
      }
      g.restore()
    }
}
// A few short blades in front of the feet, so that the hero stands in the grass and not on it.
export function drawFrontGrass(pen, time, walker) {
  pen.g.fillStyle = INK
  drawBlades(pen.g, visible(pen).flatMap((c) => c.front), time, walker)
}
