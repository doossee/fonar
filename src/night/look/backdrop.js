import { DRUM } from '../drum.js'
import { STAR } from '../star.js'
import { UPPER } from '../world.js'
import { during, mix, mod, near, smooth } from './ease.js'
import { random } from './parts.js'
import { TILE, HEIGHT, canvas, grove, melt } from './forest.js'
import { REST, clearing, createHome } from './home.js'
import { createRuins } from './ruins.js'
import { createDeer } from './deer.js'
import { EYE, createCurtain } from './curtain.js'
import { createFall, forestLeft } from './fall.js'
import { HORIZON, createHollows } from './hollow.js'
import { eachRun } from './seams.js'

// Tiles meet exactly on a pixel of the screen; an overlap or a gap would show as a thin line.
const onPixel = (g, v) => Math.round(v * g.getTransform().a) / g.getTransform().a

function grain() {
  const c = canvas(256, 256), g = c.getContext('2d'), image = g.createImageData(256, 256)
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.random() * 255
    image.data[i + 3] = 24
  }
  g.putImageData(image, 0, 0)
  return c
}
// A torn strip of mist that repeats sideways and fades out above and below.
function mist(seed) {
  const W = 512, H = 192, next = random(seed), c = canvas(W, H), g = c.getContext('2d'), image = g.createImageData(W, H)
  const octaves = [[4, 3, 0.5], [9, 6, 0.27], [21, 12, 0.15], [47, 25, 0.08]].map(([nx, ny, power]) => ({
    nx, ny, power, grid: Array.from({ length: nx * (ny + 1) }, next),
  }))
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let n = 0
      for (const { nx, ny, power, grid } of octaves) {
        const u = (x / W) * nx, v = (y / H) * ny, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j)
        const at = (p, q) => grid[(p % nx) + Math.min(q, ny) * nx]
        n += power * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b)
      }
      const k = (y * W + x) * 4
      image.data[k] = 196
      image.data[k + 1] = 204
      image.data[k + 2] = 200
      image.data[k + 3] = 255 * smooth(Math.max(0, Math.min(1, (n - 0.34) / 0.42))) * Math.sin((y / H) * Math.PI) ** 1.4
    }
  g.putImageData(image, 0, 0)
  return c
}
// Pale beams that come down through the crowns.
function beams() {
  const c = canvas(900, 600), g = c.getContext('2d'), next = random(5), blurs = 'filter' in g
  if (blurs) g.filter = 'blur(9px)'
  for (let i = 0; i < 9; i++) {
    const x = 330 + i * 62 + next() * 40, w = 8 + next() * 34, fall = 230 + next() * 60
    const light = g.createLinearGradient(x, 0, x - fall, 600)
    light.addColorStop(0, `rgba(236,242,238,${0.3 + next() * 0.35})`)
    light.addColorStop(1, 'rgba(236,242,238,0)')
    g.fillStyle = light
    g.beginPath()
    g.moveTo(x, -30)
    g.lineTo(x + w, -30)
    g.lineTo(x + w * 2.4 - fall, 630)
    g.lineTo(x - fall, 630)
    g.fill()
  }
  return blurs ? c : melt(c, 9)
}
// A flock far away. Each bird is two strokes that open and close.
function flock(g, w, h, time) {
  const period = 47, t = (time + 31) % period
  if (t > 21) return
  const x = w * (1.1 - t * 0.062), y = h * (0.2 + 0.03 * Math.sin(t * 0.4)), size = h * 0.0085
  g.save()
  g.strokeStyle = 'rgba(66,74,72,0.75)'
  g.lineWidth = size * 0.24
  g.lineCap = g.lineJoin = 'round'
  g.beginPath()
  for (let i = 0; i < 9; i++) {
    const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, s = size * (0.85 + (i % 3) * 0.12)
    const bx = x + row * size * 3.1 + Math.sin(t * 0.7 + i) * size, by = y + side * row * size * 1.7 + Math.cos(t * 0.9 + i * 2) * size * 0.5
    const beat = Math.sin(t * 9 + i * 1.3) * (Math.sin(t * 0.8 + i) > -0.4 ? 1 : 0.15)
    g.moveTo(bx - s * 1.4, by - beat * s * 0.9)
    g.quadraticCurveTo(bx - s * 0.6, by - s * 0.55 - beat * s * 0.35, bx, by)
    g.quadraticCurveTo(bx + s * 0.6, by - s * 0.55 - beat * s * 0.35, bx + s * 1.4, by - beat * s * 0.9)
  }
  g.stroke()
  g.restore()
}

// The nearest trees leave the middle of every machine free, and the house at the end of the way.
const NEAREST = [
  ['birch', 230, 43, 3], ['oak', 665, 64, 5], ['pine', 990, 54, 8], ['oak', 1790, 46, 11], ['snag', 2208, 46, 14],
  ['birch', 3040, 42, 17], ['pine', 3840, 58, 20], ['oak', 4440, 44, 23],
  ['birch', 4920, 38, 26], ['oak', 5290, 40, 29], ['pine', 6215, 62, 32], ['snag', 6640, 60, 35], ['oak', 6980, 62, 38],
]
// Behind which of the layers the pictures of the fallen forest come.
const FALLEN = [[], ['ridges', 'between', 'beyond', 'poles'], ['wrecks'], []]
// As in the camera: this many metres fill the height of a screen that is wide enough.
const TALL = 7.6
// The near mist lies at the feet of the hero. But whoever flies round the star, rides down with the drum or is thrown up by it leaves
// the path, and the mist does not go along: it stays on the bank, or thins out and gathers again where they have come to.
function createFeetMist() {
  let level = UPPER, last = 0
  return (h, camera, scale, time, feet) => {
    const stands = camera.y + (h * HORIZON - feet) / scale, goal = Math.max(UPPER, stands), here = during(camera.x, STAR.x - 9, DRUM.x + 4, 2)
    level = near(level, goal, 1.2, Math.max(0, time - last))
    last = time
    return { low: feet + (stands - level) * here * scale, power: 1 - here * smooth(Math.abs(goal - level) - 1) }
  }
}

// `start` is the place of a row that stands behind the house in the last picture.
export function createBackdrop() {
  const layers = [
    { depth: 0.05, start: 1622, stays: 0.45, images: grove(7, {
      kinds: Array.from({ length: 24 }, (_, i) => ['pine', 'birch', 'pine'][i % 3]), width: 15, color: '#a2a9a7', blur: 7, sharp: 0.5,
      ground: 640, amp: 26, plants: [['bush', 16, 30]],
    }) },
    { depth: 0.13, start: 473, images: grove(23, {
      kinds: ['birch', 'pine', 'oak', 'birch', 'snag', 'pine', 'birch', 'oak', 'pine', 'birch', 'pine', 'oak', 'birch', 'pine'], width: 24, color: '#858d8b', blur: 3.6, sharp: 0.7,
      ground: 672, amp: 22, plants: [['bush', 13, 38], ['fern', 10, 34]],
    }) },
    { depth: 0.25, parted: true, start: 2349, images: grove(41, {
      kinds: ['oak', 'pine', 'birch', 'oak', 'snag', 'birch', 'pine', 'oak'], width: 36, color: '#616967', blur: 1.7, sharp: 1.1,
      ground: 705, amp: 18, plants: [['bush', 8, 44], ['fern', 13, 44], ['grass', 16, 36], ['stump', 2, 40]], detail: true,
    }) },
    // The nearest trees are easy to tell apart, so it takes three tiles before one comes back.
    { depth: 0.42, parted: true, start: 5790, images: grove(67, {
      trees: NEAREST, color: '#3f4645', blur: 0.7, sharp: 1.6,
      ground: 742, amp: 14, plants: [['fern', 11, 56], ['grass', 20, 44], ['bush', 4, 50], ['fallen', 2, 70], ['stump', 2, 48]], detail: true,
    }, 3) },
  ]
  const noise = grain(), haze = [mist(3), mist(11)], rays = beams(), drawCurtain = createCurtain()
  const drawRuins = createRuins(), drawDeer = createDeer(), home = createHome(), drawFall = createFall(), drawHollows = createHollows(haze), feetMist = createFeetMist()

  function sky(g, w, h, time, dawn) {
    const glow = g.createRadialGradient(w * 0.58, h * 0.36, 0, w * 0.58, h * 0.36, Math.max(w, h) * 0.78)
    glow.addColorStop(0, `rgb(${206 + dawn * 34}, ${212 + dawn * 31}, ${208 + dawn * 30})`)
    glow.addColorStop(0.4, `rgb(${146 + dawn * 56}, ${153 + dawn * 54}, ${151 + dawn * 52})`)
    glow.addColorStop(1, `rgb(${44 + dawn * 58}, ${49 + dawn * 58}, ${50 + dawn * 56})`)
    g.fillStyle = glow
    g.fillRect(0, 0, w, h)
    drift(g, 0, -time * 5, h * -0.12, w * 2.1, h * 0.7, 0.28, w)
    flock(g, w, h, time)
  }
  function drift(g, kind, x, y, width, height, alpha, w) {
    const wide = onPixel(g, width)
    g.globalAlpha = alpha
    for (let at = onPixel(g, -mod(-x, wide)); at < w; at += wide) g.drawImage(haze[kind], at, y, wide, height)
    g.globalAlpha = 1
  }
  return {
    drawFar(g, w, h, camera, scale, time, dawn) {
      sky(g, w, h, time, dawn)
      const lift = Math.round(Math.min(0, EYE * (scale - h / TALL)))
      g.save()
      // On a narrow screen the path lies higher, and the forest with it.
      g.translate(0, lift)
      layers.forEach(({ depth, start, images, parted, stays = 0 }, i) => {
        const size = (h * 1.24) / HEIGHT, width = onPixel(g, TILE * size), y = Math.min(0, camera.y * scale * depth * 0.25 - h * 0.155)
        const first = clearing(w, h) - start * size - (camera.x - REST) * scale * depth, left = mix(stays, 1, forestLeft(camera.x, i))
        // A row of trees between two places on the screen.
        const row = (begins, from, to) => {
          let tile = Math.floor((from - begins) / width)
          for (let x = onPixel(g, begins + tile * width); x < to; x += width) g.drawImage(images[mod(tile++, images.length)], x, y, width, HEIGHT * size)
        }
        g.globalAlpha = left
        if (left > 0.004 && !parted) row(first, 0, w)
        if (left > 0.004 && parted) eachRun((x) => w / 2 + (x - camera.x) * scale * depth, w, scale, (moved, a, b, power) => {
          const from = onPixel(g, Math.max(0, a)), to = onPixel(g, Math.min(w, b)), begins = first + moved * scale * depth
          if (to <= from) return
          g.globalAlpha = left * power
          if (from <= 0 && to >= w) return row(begins, 0, w)
          g.save()
          g.beginPath()
          g.rect(from, -h, to - from, h * 3)
          g.clip()
          row(begins, from, to)
          g.restore()
        })
        g.globalAlpha = 1
        // What the star has laid down keeps its own height over the path.
        g.translate(0, -lift)
        for (const name of FALLEN[i]) drawFall(name, g, w, h, camera, scale)
        g.translate(0, lift)
        if (i === 2) {
          drawDeer(g, w, h, camera, scale, time)
          home.walls(g, w, h, camera, scale, time)
        }
        const width2 = w * (1.3 + i * 0.35)
        drift(g, i % 2, time * (3 + i * 3.5) - camera.x * scale * depth, h * (0.4 + i * 0.05), width2, h * 0.52, 0.5 - i * 0.05, w)
        if (i === 2) home.lamps(g, w, h, camera, scale, time)
        if (i === 1) {
          drawRuins(g, w, h, camera, scale, time)
          g.globalCompositeOperation = 'screen'
          g.globalAlpha = 0.3 + Math.sin(time * 0.21) * 0.1
          g.drawImage(rays, w * (0.12 + Math.sin(time * 0.05) * 0.02), -h * 0.04, w * 0.95, h)
          g.globalAlpha = 1
          g.globalCompositeOperation = 'source-over'
        }
      })
      g.restore()
      drawHollows(g, w, h, camera, time)
    },
    // Thin mist in front of everything creeps along the ground; `feet` is where the hero stands on the screen.
    drawNear(g, w, h, camera, scale, time, feet) {
      const { low, power } = feetMist(h, camera, scale, time, feet)
      drift(g, 0, time * 11 - camera.x * scale * 1.12, low - h * 0.15, w * 1.5, h * 0.24, 0.19 * power, w)
      drift(g, 1, time * 6 - camera.x * scale * 1.25, low - h * 0.08, w * 1.9, h * 0.2, 0.14 * power, w)
      drawCurtain(g, w, h, camera, scale, time)
      const edge = g.createRadialGradient(w / 2, h * 0.52, Math.min(w, h) * 0.38, w / 2, h * 0.52, Math.max(w, h) * 0.7)
      edge.addColorStop(0, 'rgba(0,0,0,0)')
      edge.addColorStop(1, 'rgba(0,0,0,0.74)')
      g.fillStyle = edge
      g.fillRect(0, 0, w, h)
      g.save()
      g.globalCompositeOperation = 'overlay'
      g.translate(-Math.random() * 256, -Math.random() * 256)
      g.fillStyle = g.createPattern(noise, 'repeat')
      g.fillRect(0, 0, w + 256, h + 256)
      g.restore()
    },
  }
}
