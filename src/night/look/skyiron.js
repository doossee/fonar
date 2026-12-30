import { STAR } from '../star.js'
import { random } from './parts.js'
import { cross, dot, plus, unit } from './vectors.js'

// The body of the fallen star: a lump of sky iron, modelled in the round. The air has melted thumb marks into it, pieces have
// broken off it, and between the plates of its crust there are cracks, out of which the light comes. Directions from its middle
// are unit vectors: x right, y up, z towards the viewer.
const next = random(4021), pick = (a, b) => a + next() * (b - a)
const anywhere = () => {
  const y = pick(-1, 1), a = next() * Math.PI * 2, r = Math.sqrt(1 - y * y)
  return [Math.cos(a) * r, y, Math.sin(a) * r]
}
// Directions spread over the whole stone: of several each takes the one that is furthest from all before it.
function scatter(count) {
  const list = []
  while (list.length < count) {
    const places = Array.from({ length: 9 }, anywhere).map((at) => ({ at, room: Math.min(4, ...list.map((other) => 1 - dot(other, at))) }))
    list.push(places.reduce((a, b) => (a.room > b.room ? a : b)).at)
  }
  return list
}

// Smooth unevenness in space, -1..1. It repeats after 16 steps, which nobody can see on a stone.
const grains = random(77), GRAINS = Float32Array.from({ length: 4096 }, () => grains() * 2 - 1)
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = x - i, t = y - j, r = z - k
  const u = s * s * (3 - 2 * s), v = t * t * (3 - 2 * t), w = r * r * (3 - 2 * r)
  const i0 = i & 15, i1 = (i + 1) & 15, j0 = (j & 15) << 4, j1 = ((j + 1) & 15) << 4, k0 = (k & 15) << 8, k1 = ((k + 1) & 15) << 8
  const a = GRAINS[i0 | j0 | k0], b = GRAINS[i0 | j1 | k0], c = GRAINS[i0 | j0 | k1], d = GRAINS[i0 | j1 | k1]
  const e = a + (GRAINS[i1 | j0 | k0] - a) * u, f = b + (GRAINS[i1 | j1 | k0] - b) * u
  const g = c + (GRAINS[i1 | j0 | k1] - c) * u, h = d + (GRAINS[i1 | j1 | k1] - d) * u
  const near = e + (f - e) * v
  return near + (g + (h - g) * v - near) * w
}

const LUMPS = scatter(9).map((at, i) => ({ at, high: (i % 2 ? -1 : 1) * pick(0.05, 0.13) }))
// Where pieces have broken off, and how far the broken face is from the middle. It bulges like a ball of this size.
const FACES = [[0.8, 0.35, 0.45, 0.42], [-0.5, -0.72, 0.4, 0.415], [-0.62, 0.6, -0.5, 0.425], [0.3, -0.5, -0.8, 0.42], [0.15, 0.95, 0.2, 0.445]]
  .map(([x, y, z, far]) => ({ out: unit([x, y, z]), far })), BULGE = 0.95
// Each mark is a round bowl; the great ones came first, the small ones fill the room between them.
const MARKS = scatter(76).map((at, i) => ({ at, wide: (0.35 - 0.14 * (i / 75) ** 0.6) * pick(0.9, 1.1), bend: pick(0.36, 0.52) }))

// The cracks are the borders of a few plates. Where three plates meet is a joint; a crack leads from joint to joint.
const PLATES = scatter(7)
const JOINTS = PLATES.flatMap((a, i) => PLATES.slice(i + 1).flatMap((b, j) => PLATES.slice(i + j + 2).flatMap((c) => {
  const middle = unit(cross(plus(b, a, -1), plus(c, a, -1)))
  return [middle, middle.map((v) => -v)].filter((at) => PLATES.every((plate) => dot(plate, at) < dot(a, at) + 1e-6)).map((at) => ({ at, plates: [a, b, c] }))
})))
// It breaks where the iron is weakest, never straight: every piece of the way is bent in its middle, again and again.
function crackle(from, to) {
  let way = [from, to]
  for (let bend = 0.2; dot(way[0], way[1]) < Math.cos(0.055); bend *= 0.88) {
    way = way.flatMap((at, i) => (i ? [unit(plus(plus(way[i - 1], at, 1), cross(way[i - 1], at), 2 * pick(-bend, bend))), at] : [at]))
  }
  return way
}
// The crust has burst at two places: there the cracks gape, far from them they are nearly closed.
const WOUNDS = [unit([0.35, -0.25, 0.9]), unit([-0.6, 0.35, -0.75])]
const gapeAt = (at) => WOUNDS.reduce((sum, wound) => sum + 0.03 * Math.exp((dot(at, wound) - 1) * 3.4), 0)
function crackOf(way, share = () => 1) {
  const seed = next() * 90
  // How far the two edges are from the middle, in metres.
  const edges = way.map((at, i) => {
    const open = Math.max(0, gapeAt(at) * share(i / (way.length - 1)) * (0.6 + 0.8 * noise(i * 0.4, seed, 0.5)))
    return [open * pick(0.55, 1.25), open * pick(0.55, 1.25)]
  })
  return { way, edges }
}
const BORDERS = JOINTS.flatMap((from, i) => JOINTS.slice(i + 1).filter((to) => from.plates.filter((plate) => to.plates.includes(plate)).length === 2)
  .map((to) => crackOf(crackle(from.at, to.at))))
// Short ones run from the borders into the plates and end there.
const SPURS = BORDERS.map(({ way }, k) => {
  const i = 1 + Math.floor(next() * (way.length - 2)), side = cross(way[i], unit(plus(way[i + 1], way[i - 1], -1)))
  return crackOf(crackle(way[i], unit(plus(plus(way[i], side, (k % 2 ? 1 : -1) * pick(0.2, 0.55)), anywhere(), 0.15))), (s) => 0.8 * (1 - s) ** 0.7)
})
const CRACKS = [...BORDERS, ...SPURS]

// The whole surface lies on one square sheet: an octahedron unfolded. FAR is how far each cell is from the middle; SHEET has its
// normal, how strongly the light out of the cracks falls on it, and how near it is to a ridge between two marks, 0..1.
const MAP = 224, KEEPS = 5, WAY = new Float32Array(MAP * MAP * 3), FAR = new Float32Array(MAP * MAP), SHEET = new Float32Array(MAP * MAP * KEEPS)
for (let k = 0; k < MAP * MAP; k++) {
  const a = (((k % MAP) + 0.5) / MAP) * 2 - 1, b = (((k / MAP) | 0) + 0.5) / MAP * 2 - 1, y = 1 - Math.abs(a) - Math.abs(b), t = Math.max(0, -y)
  const x = a < 0 ? a + t : a - t, z = b < 0 ? b + t : b - t, d = Math.sqrt(x * x + y * y + z * z)
  WAY[k * 3] = x / d
  WAY[k * 3 + 1] = y / d
  WAY[k * 3 + 2] = z / d
}
// Loops that run for every cell go through flat lists, and what is near is sought only once for every square of cells.
const flat = (list, read) => Float64Array.from(list.flatMap(read)), TILE = 16
const LUMPED = flat(LUMPS, ({ at, high }) => [...at, high]), BROKEN = flat(FACES, ({ out, far }) => [...out, far])
const BOWLS = flat(MARKS, ({ at, wide, bend }) => [...at, wide * wide - 2, bend])
// The last number is how far a crack is open, in metres.
const KNOTS = flat(CRACKS, ({ way, edges }) => way.flatMap((at, i) => [...at, edges[i][0] + edges[i][1]]))
function nearTo(list, step, k, least) {
  const x = WAY[k * 3], y = WAY[k * 3 + 1], z = WAY[k * 3 + 2], near = []
  for (let i = 0; i < list.length; i += step) if (list[i] * x + list[i + 1] * y + list[i + 2] * z > least) near.push(i)
  return near
}
// Which knot of a crack gives a cell the most light, and how much.
const LAMP = new Uint16Array(MAP * MAP)
const shareOf = (i, x, y, z) => {
  const near = 1 / (1 + (1 - KNOTS[i] * x - KNOTS[i + 1] * y - KNOTS[i + 2] * z) * 420)
  return near * (0.35 + 0.65 * near) * Math.min(1, 0.1 + KNOTS[i + 3] * 26)
}

// Nearly a sine, one wave from each whole number to the next.
const wave = (t) => {
  const u = t - Math.floor(t) - 0.5
  return u * (16 * Math.abs(u) - 8)
}
const WORN = 0.006
function skinAt(x, y, z, bowls) {
  const wx = x + wave(y * 1.43 + z * 0.95) * 0.02, wy = y + wave(z * 1.27 - x * 1.11 + 0.16) * 0.02, wz = z + wave(x * 1.59 + y * 0.8 + 0.32) * 0.02
  let deep = -1, second = -1, whole = 1.09
  for (let n = 0; n < bowls.length; n++) {
    const i = bowls[n], one = BOWLS[i + 4] * (BOWLS[i + 3] + 2 * (BOWLS[i] * wx + BOWLS[i + 1] * wy + BOWLS[i + 2] * wz))
    if (one > deep) {
      second = deep
      deep = one
    } else if (one > second) second = one
  }
  for (let i = 0; i < LUMPED.length; i += 4) {
    const c = LUMPED[i] * x + LUMPED[i + 1] * y + LUMPED[i + 2] * z
    if (c > 0) whole += LUMPED[i + 3] * c * c
  }
  // Between the marks some of the old skin is left; its rims and the ridges are worn round.
  const bowl = deep > WORN ? deep : Math.max(0, deep + WORN) ** 2 / WORN / 4, ridge = Math.max(0, 1 - (deep - second) / 0.006) * Math.min(1, bowl / 0.005)
  const uneven = noise(x * 3 + 9, y * 3, z * 3) * 0.028 + noise(x * 24, y * 24, z * 24) * 0.0022
  return [STAR.size * whole + uneven - bowl - ridge * ridge * 0.00125, ridge]
}
// A broken face is rough and has no marks. Where it would lie far outside the skin nothing has broken off.
function faceAt(x, y, z, faces, skin) {
  let face = 9
  for (let n = 0; n < faces.length; n++) {
    const i = faces[n], c = BROKEN[i] * x + BROKEN[i + 1] * y + BROKEN[i + 2] * z, q = BULGE - BROKEN[i + 3]
    face = Math.min(face, Math.sqrt(BULGE * BULGE - q * q * (1 - c * c)) - q * c)
  }
  if (face > skin + 0.075) return 9
  return face + noise(x * 5 + 3, y * 5, z * 5) * 0.022 + noise(x * 13 + 5, y * 13, z * 13) * 0.008 + noise(x * 31, y * 31 + 5, z * 31) * 0.004
}
const EDGE = 0.045
function raise(from) {
  const middle = from + (TILE / 2) * (MAP + 1), bowls = nearTo(BOWLS, 5, middle, 0.72), faces = nearTo(BROKEN, 4, middle, 0.3), knots = nearTo(KNOTS, 4, middle, 0.88)
  for (let n = 0; n < TILE * TILE; n++) {
    const k = from + (n % TILE) + ((n / TILE) | 0) * MAP, x = WAY[k * 3], y = WAY[k * 3 + 1], z = WAY[k * 3 + 2]
    const [skin, ridge] = skinAt(x, y, z, bowls), face = faceAt(x, y, z, faces, skin), rest = Math.max(0, EDGE - Math.abs(face - skin))
    // Neighbours of a cell have the same lamp.
    if ((n & 1) === 0 && ((n / TILE) & 1) === 0) {
      let most = 0
      for (let m = 0; m < knots.length; m++) {
        const share = shareOf(knots[m], x, y, z)
        if (share > most) {
          most = share
          LAMP[k] = knots[m]
        }
      }
      LAMP[k + 1] = LAMP[k + MAP] = LAMP[k + MAP + 1] = LAMP[k]
    }
    const lamp = LAMP[k], open = KNOTS[lamp + 3], off = STAR.size * Math.sqrt(Math.max(0, 2 - 2 * (KNOTS[lamp] * x + KNOTS[lamp + 1] * y + KNOTS[lamp + 2] * z)))
    // Where the face meets the skin the edge is worn off, and a crack is a groove.
    const groove = Math.max(0, 1 - off / (open * 0.9 + 0.004))
    FAR[k] = Math.min(face, skin) - (rest * rest) / EDGE / 4 - Math.min(0.045, open * 1.2) * groove
    SHEET[k * KEEPS + 4] = face < skin ? 0 : ridge
  }
}
function turnOut(k) {
  const i = k % MAP, j = (k / MAP) | 0, a = j < MAP - 1 ? k + MAP : k, b = j ? k - MAP : k, c = i < MAP - 1 ? k + 1 : k, d = i ? k - 1 : k
  const x = WAY[k * 3], y = WAY[k * 3 + 1], z = WAY[k * 3 + 2], far = FAR[k]
  const ox = WAY[a * 3] * FAR[a] - WAY[b * 3] * FAR[b], oy = WAY[a * 3 + 1] * FAR[a] - WAY[b * 3 + 1] * FAR[b], oz = WAY[a * 3 + 2] * FAR[a] - WAY[b * 3 + 2] * FAR[b]
  const px = WAY[c * 3] * FAR[c] - WAY[d * 3] * FAR[d], py = WAY[c * 3 + 1] * FAR[c] - WAY[d * 3 + 1] * FAR[d], pz = WAY[c * 3 + 2] * FAR[c] - WAY[d * 3 + 2] * FAR[d]
  let nx = oy * pz - oz * py, ny = oz * px - ox * pz, nz = ox * py - oy * px
  const long = Math.sqrt(nx * nx + ny * ny + nz * nz) * (nx * x + ny * y + nz * z < 0 ? -1 : 1)
  nx /= long
  ny /= long
  nz /= long
  // The light stands a little over the crack, so that it also reaches the crust beside it.
  const lamp = LAMP[k], up = far + 0.02, lx = KNOTS[lamp] * up - x * far, ly = KNOTS[lamp + 1] * up - y * far, lz = KNOTS[lamp + 2] * up - z * far
  const facing = Math.max(0, (lx * nx + ly * ny + lz * nz) / Math.sqrt(lx * lx + ly * ly + lz * lz))
  const at = k * KEEPS
  SHEET[at] = nx
  SHEET[at + 1] = ny
  SHEET[at + 2] = nz
  SHEET[at + 3] = shareOf(lamp, x, y, z) * (0.12 + 0.88 * facing)
}
for (let v = 0; v < MAP; v += TILE) for (let u = 0; u < MAP; u += TILE) raise(v * MAP + u)
for (let k = 0; k < MAP * MAP; k++) turnOut(k)

// Where a direction lies on the sheet, in cells; the two numbers are left in PLACE.
const PLACE = new Float64Array(2)
function unfold(x, y, z) {
  const k = 1 / (Math.abs(x) + Math.abs(y) + Math.abs(z)), a = x * k, b = z * k
  const over = y < 0
  PLACE[0] = (((over ? (1 - Math.abs(b)) * (a < 0 ? -1 : 1) : a) + 1) * MAP) / 2 - 0.5
  PLACE[1] = (((over ? (1 - Math.abs(a)) * (b < 0 ? -1 : 1) : b) + 1) * MAP) / 2 - 0.5
}
// How far the surface is from the middle in a direction.
export function farAt(x, y, z) {
  unfold(x, y, z)
  return FAR[Math.min(MAP - 1, Math.round(Math.max(0, PLACE[1]))) * MAP + Math.min(MAP - 1, Math.round(Math.max(0, PLACE[0])))]
}
// Reads the sheet between its cells; what it finds is left in FOUND.
export const FOUND = new Float32Array(KEEPS)
export function look(x, y, z) {
  unfold(x, y, z)
  const u = Math.max(0, Math.min(MAP - 1.001, PLACE[0])), v = Math.max(0, Math.min(MAP - 1.001, PLACE[1]))
  const i = u | 0, j = v | 0, s = u - i, t = v - j, at = (j * MAP + i) * KEEPS, below = at + MAP * KEEPS
  const w0 = (1 - s) * (1 - t), w1 = s * (1 - t), w2 = (1 - s) * t, w3 = s * t
  for (let n = 0; n < KEEPS; n++) FOUND[n] = SHEET[at + n] * w0 + SHEET[at + KEEPS + n] * w1 + SHEET[below + n] * w2 + SHEET[below + KEEPS + n] * w3
}
// The cracks on the surface of the stone, in metres: for every knot its middle and its two edges, nine numbers. The light lies in
// the groove, a little deeper than the lips on both its sides.
export const STRIPS = CRACKS.map(({ way, edges }) => {
  const sides = way.map((at, i) => unit(cross(at, plus(way[i + 1] ?? at, way[i - 1] ?? at, -1))))
  const lips = way.map((at, i) => {
    const open = edges[i][0] + edges[i][1], [a, b] = [1, -1].map((k) => farAt(...plus(at, sides[i], (k * (open + 0.012)) / STAR.size)))
    return (a + b) / 2 - open * 0.4
  })
  return Float32Array.from(way.flatMap((at, i) => {
    const near = lips.slice(Math.max(0, i - 2), i + 3), far = near.reduce((sum, one) => sum + one) / near.length, middle = at.map((c) => c * far)
    return [...middle, ...plus(middle, sides[i], edges[i][0]), ...plus(middle, sides[i], -edges[i][1])]
  }))
})
