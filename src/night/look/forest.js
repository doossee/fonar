import { TAU } from '../units.js'
import { random } from './parts.js'

export const TILE = 2400
export const HEIGHT = 1000
// How far a crown or a fallen trunk may stick out of the tile.
const SPILL = 420
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) })
// Gives back the memory of pictures nobody needs any more. A phone has little of it for a page, and collects them too late.
export const drop = (...images) => { for (const image of images) image.width = 0 }

// Every kind of tree has its own way to grow. Lengths are in units of a tile that is 1000 high; angles in radians.
export const KINDS = {
  oak: { limbs: 7, from: 60, to: 520, rise: [0.2, 0.95], reach: [110, 230], twist: 0.55, lift: 0.035, twigs: 0.5, thick: 0.42 },
  pine: { limbs: 22, from: 30, to: 640, rise: [-0.3, 0.25], reach: [26, 120], twist: 0.22, lift: -0.02, twigs: 0.34, thick: 0.2 },
  birch: { limbs: 11, from: 20, to: 470, rise: [0.5, 1.15], reach: [80, 190], twist: 0.3, lift: -0.13, twigs: 0.62, thick: 0.26 },
  snag: { limbs: 4, from: 420, to: 640, rise: [0, 0.8], reach: [24, 90], twist: 0.4, lift: 0, twigs: 0.3, thick: 0.34, broken: true },
}

// A closed shape along a line that gets thinner from `w0` to `w1`.
export function tapered(g, path, w0, w1) {
  const right = []
  g.beginPath()
  path.forEach(([x, y], i) => {
    const [ax, ay] = path[Math.max(0, i - 1)], [bx, by] = path[Math.min(path.length - 1, i + 1)]
    const d = Math.hypot(bx - ax, by - ay) || 1, w = (w0 + (w1 - w0) * (i / (path.length - 1))) / 2
    const nx = (-(by - ay) / d) * w, ny = ((bx - ax) / d) * w
    if (i) g.lineTo(x + nx, y + ny)
    else g.moveTo(x + nx, y + ny)
    right.push([x - nx, y - ny])
  })
  for (const [x, y] of right.reverse()) g.lineTo(x, y)
  g.fill()
}

export function limb(g, x, y, angle, length, width, next, kind, drops) {
  const steps = Math.max(3, Math.round(length / 15)), path = [[x, y]], side = Math.cos(angle) < 0 ? 1 : -1
  let a = angle
  for (let i = 1; i <= steps; i++) {
    a += (next() - 0.5) * kind.twist + kind.lift * side
    x += (Math.cos(a) * length) / steps
    y += (Math.sin(a) * length) / steps
    path.push([x, y])
    if (width > 1.3 && next() < kind.twigs) {
      const turn = (next() < 0.5 ? -1 : 1) * (0.35 + next() * 0.75)
      limb(g, x, y, a + turn, length * (0.2 + next() * 0.38), width * (1 - i / steps) * 0.55 + 0.5, next, kind, drops)
    }
    if (width > 3 && next() < 0.14) drops.push([x, y])
  }
  tapered(g, path, width, Math.max(0.5, width * 0.28))
  if (width < 1.6) return
  for (const turn of [-0.2 - next() * 0.5, 0.2 + next() * 0.5])
    limb(g, x, y, a + turn, length * (0.35 + next() * 0.3), width * 0.4, next, kind, drops)
}

export function tree(g, x, ground, w, kind, next, drops) {
  const floor = ground(x), lean = (next() - 0.5) * 70, crown = kind.broken ? 260 + next() * 200 : -30, bow = (next() - 0.5) * 34
  const at = (t) => [
    x + lean * t + Math.sin(t * Math.PI) * bow + Math.sin(t * 17 + x) * w * 0.07 + Math.sin(t * 41 + x) * w * 0.035,
    floor + (crown - floor) * t,
  ]
  const thick = (t) => w * (1 - 0.5 * t) * (1 + 0.45 * Math.max(0, 1 - t * 9) ** 2)
  const trunk = Array.from({ length: 29 }, (_, i) => at(i / 28)), left = [], right = []
  trunk.forEach(([px, py], i) => {
    const half = (thick(i / 28) / 2) * (1 + (next() - 0.5) * 0.12)
    left.push([px - half, py])
    right.push([px + half, py])
  })
  if (kind.broken) {
    const [px, py] = trunk.at(-1), half = thick(1) / 2
    for (let i = 0; i <= 11; i++) {
      const k = i / 11, high = (1 - k) ** 1.5 * 1.5 + 0.12, tooth = i % 2 ? 0.45 + next() * 0.55 : 0.1 + next() * 0.2
      left.push([px - half + k * half * 2, py - w * high * tooth])
    }
  }
  g.beginPath()
  left.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py)))
  for (const [px, py] of right.reverse()) g.lineTo(px, py)
  g.fill()
  // Roots run out over the forest floor.
  for (let i = 0; i < 5; i++) {
    const side = i % 2 ? 1 : -1, out = w * (0.8 + next() * 1.3), end = x + side * out
    // It begins inside the trunk, so that its cut end is not seen.
    const root = [
      [x + side * w * 0.05, floor - w * 1.9], [x + side * w * 0.15, floor - w * (0.8 + next() * 0.6)], [x + side * w * 0.52, floor - w * 0.3],
      [x + side * out * 0.75, floor - w * 0.02], [end, floor + w * 0.16],
    ]
    tapered(g, root, w * 0.42, w * 0.07)
    // Earth lies under the root, also where the floor dips.
    g.beginPath()
    for (const [px, py] of [...root, [end, Math.max(floor, ground(end)) + w * 0.2], [x, floor + w * 0.2]]) g.lineTo(px, py)
    g.fill()
  }
  for (let i = 0; i < 3; i++) {
    const t = 0.1 + next() * 0.6, [px, py] = at(t)
    g.beginPath()
    g.ellipse(px + (next() < 0.5 ? -1 : 1) * thick(t) * 0.42, py, w * 0.14, w * (0.2 + next() * 0.2), 0, 0, TAU)
    g.fill()
  }
  for (let i = 0; i < kind.limbs; i++) {
    const y = kind.from + ((i + next()) / kind.limbs) * (kind.to - kind.from), t = (y - floor) / (crown - floor)
    if (t <= 0 || t >= 1) continue
    const rise = kind.rise[0] + next() * (kind.rise[1] - kind.rise[0]), reach = kind.reach[0] + next() * (kind.reach[1] - kind.reach[0])
    const [px, py] = at(t)
    limb(g, px, py, next() < 0.5 ? -rise : Math.PI + rise, reach, w * kind.thick * (0.7 + next() * 0.6), next, kind, drops)
  }
  return { at, thick }
}
// Furrows of the bark along the trunk, darker and lighter than the trunk itself.
function bark(g, { at, thick }, w, next) {
  g.lineCap = 'round'
  for (let i = 0; i < w * 5; i++) {
    const from = next() * 0.92, to = Math.min(0.99, from + 0.015 + next() * 0.06), k = (next() - 0.5) * 0.86
    g.strokeStyle = next() < 0.55 ? 'rgba(8,10,10,0.5)' : 'rgba(150,160,156,0.16)'
    g.lineWidth = 0.7 + next() * 1.4
    g.beginPath()
    for (let j = 0; j <= 4; j++) {
      const t = from + ((to - from) * j) / 4, [x, y] = at(t)
      g.lineTo(x + thick(t) * k + Math.sin(t * 190 + i) * 0.9, y)
    }
    g.stroke()
  }
}

const UNDERGROWTH = {
  bush(g, x, y, r, next) {
    for (let i = 0; i < 34; i++) {
      const a = -Math.PI * (0.08 + next() * 0.84), d = r * (0.45 + next() * 0.6)
      const tip = [x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d]
      tapered(g, [[x + (next() - 0.5) * r * 0.5, y + 3], [(x + tip[0]) / 2 + (next() - 0.5) * 8, (y + tip[1]) / 2], tip], 2.2, 0.7)
      for (let k = 0; k < 4; k++) {
        g.beginPath()
        g.ellipse(tip[0] + (next() - 0.5) * r * 0.32, tip[1] + (next() - 0.5) * r * 0.28, 1.6 + next() * 3.4, 1.1 + next() * 1.5, next() * TAU, 0, TAU)
        g.fill()
      }
    }
  },
  fern(g, x, y, r, next) {
    for (let i = 0; i < 8; i++) {
      const side = i % 2 ? 1 : -1, reach = r * (0.6 + next() * 0.8), rise = r * (0.5 + next() * 0.7), path = []
      for (let k = 0; k <= 10; k++) {
        const t = k / 10
        path.push([x + side * reach * t, y - rise * Math.sin(t * 2.2) * 1.05])
      }
      tapered(g, path, 2, 0.6)
      path.slice(2).forEach(([px, py], k) => {
        const leaf = r * 0.2 * (1 - k / 10)
        for (const up of [-1, 1]) tapered(g, [[px, py], [px + side * leaf * 0.5, py + up * leaf]], 2, 0.5)
      })
    }
  },
  grass(g, x, y, r, next) {
    for (let i = 0; i < 26; i++) {
      const root = x + (next() - 0.5) * r * 1.8, h = r * (0.35 + next() * 0.75), lean = (next() - 0.5) * h * 0.7
      tapered(g, [[root, y + 3], [root + lean * 0.3, y - h * 0.6], [root + lean, y - h]], 2, 0.4)
    }
  },
  stump(g, x, y, r) {
    g.beginPath()
    for (const [u, v] of [
      [-0.95, -0.06], [-0.6, 0.06], [-0.4, 0.22], [-0.34, 0.5], [-0.3, 0.66], [-0.25, 0.86], [-0.2, 0.7], [-0.14, 0.74],
      [-0.08, 0.58], [0.12, 0.53], [0.27, 0.5], [0.32, 0.42], [0.34, 0.24], [0.52, 0.07], [0.9, -0.06],
    ]) g.lineTo(x + u * r, y - v * r)
    g.fill()
  },
  // It lies on the floor with its whole length, otherwise light comes through under it.
  fallen(g, x, y, r, next, floorAt) {
    const lie = Array.from({ length: 15 }, (_, i) => x + r * (i * 0.31 - 2.2)).map((px, i) => [px, floorAt(px) - r * (0.12 - i * 0.004) + Math.sin(i * 1.7) * r * 0.025])
    tapered(g, lie, r * 0.4, r * 0.2)
    for (const [end, side] of [[lie[0], -1], [lie.at(-1), 1]])
      for (let i = 0; i < 6; i++) {
        const up = (i / 5 - 0.5) * r * (side < 0 ? 0.34 : 0.17)
        tapered(g, [[end[0] - side * 4, end[1] + up], [end[0] + side * r * (0.08 + next() * 0.3), end[1] + up * 1.1]], r * 0.09, 0.6)
      }
    for (let i = 0; i < 6; i++) {
      const at = x + (next() - 0.3) * r * 3
      tapered(g, [[at, y - r * 0.3], [at + (next() - 0.5) * r * 0.6, y - r * (0.7 + next() * 0.6)]], 4, 0.8)
    }
  },
}
function floor(g, y, amp, color, plants, p, next) {
  const at = (x) => y + amp * (Math.sin((x / TILE) * TAU * 2 + p[0]) * 0.5 + Math.sin((x / TILE) * TAU * 5 + p[1]) * 0.32 + Math.sin((x / TILE) * TAU * 13 + p[2]) * 0.14)
  const earth = g.createLinearGradient(0, y - amp, 0, HEIGHT)
  earth.addColorStop(0, color)
  earth.addColorStop(0.35, color)
  earth.addColorStop(1, 'rgba(120,128,126,0)')
  g.fillStyle = earth
  g.beginPath()
  g.moveTo(0, HEIGHT)
  for (let x = 0; x <= TILE; x += 12) g.lineTo(x, at(x))
  g.lineTo(TILE, HEIGHT)
  g.fill()
  g.fillStyle = color
  for (const [name, count, size] of plants)
    for (let i = 0; i < count; i++) {
      const x = ((i + next()) / count) * TILE
      UNDERGROWTH[name](g, x, at(x), size * (0.6 + next() * 0.8), next, at)
    }
  return at
}

// Cuts a tile to its width; trees and trunks that stick out of the tiles beside it come in at its sides.
function fold(before, wide, after, spill) {
  const width = wide.width - spill * 2, out = canvas(width, wide.height), g = out.getContext('2d')
  for (const [image, x] of [[wide, -spill], [before, -spill - width], [after, width - spill]]) g.drawImage(image, x, 0)
  return out
}

// Safari cannot blur on a canvas. There a picture is halved and doubled again: done `times` times, that is as soft as a blur
// of √((4^times − 1) / 3) points, and shrinking it a little before gives every softness in between.
export function melt(image, blur) {
  const times = Math.max(1, Math.floor(Math.log(3 * blur ** 2 + 1) / Math.log(4)))
  const first = Math.min(1, Math.sqrt((4 ** times - 1) / 3) / blur)
  const smaller = Array.from({ length: times + 1 }, (_, i) => first / 2 ** i)
  return [...smaller, ...smaller.slice(0, -1).reverse(), 1].reduce((from, k) => {
    const to = canvas(image.width * k, image.height * k)
    to.getContext('2d').drawImage(from, 0, 0, to.width, to.height)
    if (from !== image) drop(from)
    return to
  }, image)
}
// Blurs a whole tile at once together with the edges of the tiles beside it, so that no seam shows between them. A picture
// without such neighbours is used up.
export function soften(image, blur, before = image, after = image) {
  if (!blur) return image
  const { width, height } = image, margin = Math.ceil(blur * 3)
  const wide = canvas(width + margin * 2, height), w = wide.getContext('2d')
  for (const [part, x] of [[before, margin - width], [image, margin], [after, margin + width]]) w.drawImage(part, x, 0)
  const out = canvas(width, height), g = out.getContext('2d'), blurs = 'filter' in g
  if (blurs) g.filter = `blur(${blur}px)`
  const soft = blurs ? wide : melt(wide, blur)
  g.drawImage(soft, -margin, 0)
  drop(wide, soft, ...(before === image ? [image] : []))
  return out
}

// One tile of a forest layer with room at its sides for what sticks out.
function paintTile(next, waves, { kinds = [], trees = [], width, color, sharp, ground, amp, plants, detail }, from) {
  const spill = Math.round(SPILL * sharp), image = canvas(TILE * sharp + spill * 2, HEIGHT * sharp), g = image.getContext('2d')
  g.translate(spill, 0)
  g.scale(sharp, sharp)
  g.fillStyle = g.strokeStyle = color
  g.lineCap = 'round'
  const at = floor(g, ground, amp, color, plants, waves, next)
  g.fillStyle = color
  const drops = []
  const grow = (name, x, w, own) => {
    const trunk = tree(g, x, at, w, KINDS[name], own, drops)
    if (detail) bark(g, trunk, w, own)
    g.fillStyle = g.strokeStyle = color
  }
  kinds.forEach((name, i) => grow(name, ((i + next() * 0.7) / kinds.length) * TILE, width * (0.6 + next() * 0.8), next))
  for (const [name, x, w, seed] of trees) if (x >= from && x < from + TILE) grow(name, x - from, w, random(seed))
  // Old moss hangs in threads from the branches.
  if (detail)
    for (const [x, y] of drops) {
      const long = 10 + next() ** 2 * 62
      g.lineWidth = 0.8 + next()
      for (let k = 0; k < 3; k++) {
        g.beginPath()
        g.moveTo(x + k * 2.2, y)
        g.quadraticCurveTo(x + k * 2.2 + 3, y + long * 0.5, x + k * 2 + (next() - 0.5) * 7, y + long * (0.5 + next() * 0.5))
        g.stroke()
      }
    }
  return image
}
// A layer of the forest: `tiles` different pictures that follow each other and then begin again.
// `kinds` are scattered by chance; `trees` have their own places: kind, place, width and the seed of the shape.
// `sharp` is the size of the image for one unit; `detail` adds bark and moss.
export function grove(seed, look, tiles = 1) {
  const first = random(seed), waves = [first() * TAU, first() * TAU, first() * TAU], near = (list, k) => list[(k + tiles) % tiles]
  const wide = Array.from({ length: tiles }, (_, k) => paintTile(k ? random(seed * 31 + k * 7919) : first, waves, look, k * TILE))
  const cut = wide.map((image, k) => fold(near(wide, k - 1), image, near(wide, k + 1), Math.round(SPILL * look.sharp)))
  drop(...wide)
  const soft = cut.map((image, k) => soften(image, look.blur * look.sharp, near(cut, k - 1), near(cut, k + 1)))
  if (look.blur) drop(...cut)
  return soft
}
