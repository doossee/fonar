import { random, rgba, rough } from './parts.js'

// Everything written over the world is written with chalk: by hand, with grain, and with soot under it, so that it can
// be read on the black ground and in the pale mist alike.
const HAND = 'Caveat, Piazzolla, cursive'
export const CHALK = '#f2f4ef'
const SOOT = [6, 8, 8]
// The letters of this hand are low, so they are set larger than the size they stand for.
const TALL = 1.3
const ANCHOR = { left: 0, center: 0.5, right: 1 }
const TILE = 128, KEPT = 220

const sheet = (width, height) => Object.assign(document.createElement('canvas'), { width, height })
// Where the chalk has jumped over the board: short slanted scratches that repeat without a seam.
function scratches() {
  const canvas = sheet(TILE, TILE), g = canvas.getContext('2d'), next = random(11)
  g.lineCap = 'round'
  for (let i = 0; i < 620; i++) {
    const x = next() * TILE, y = next() * TILE, long = 1 + next() ** 2 * 5, angle = -0.7 + (next() - 0.5) * 0.7
    g.strokeStyle = rgba([0, 0, 0], 0.25 + next() * 0.6)
    g.lineWidth = 0.7 + next() * 0.9
    g.beginPath()
    for (const dx of [0, -TILE]) for (const dy of [0, -TILE]) {
      g.moveTo(x + dx, y + dy)
      g.lineTo(x + dx + Math.cos(angle) * long, y + dy + Math.sin(angle) * long)
    }
    g.stroke()
  }
  return canvas
}

// The hand trembles on a long line, so it is cut into pieces of about half a metre.
const steps = ([x0, y0], [x1, y1]) => Math.max(1, Math.min(30, Math.round(Math.hypot(x1 - x0, y1 - y0) / 0.45)))
export function createChalk(g) {
  const worn = scratches(), sticks = new Map(), words = new Map(), spare = []
  let frame = null, pixel = 100

  // A pattern of worn chalk in one colour. Its grain is as fine as the pixels of the screen and stays with the world.
  function stick(color) {
    if (!sticks.has(color)) {
      const canvas = sheet(TILE, TILE), c = canvas.getContext('2d')
      c.fillStyle = color
      c.fillRect(0, 0, TILE, TILE)
      c.globalCompositeOperation = 'destination-out'
      c.drawImage(worn, 0, 0)
      sticks.set(color, { pattern: g.createPattern(canvas, 'repeat'), pixel: 0 })
    }
    const held = sticks.get(color)
    if (held.pixel !== pixel) held.pattern.setTransform(new DOMMatrix([1 / pixel, 0, 0, -1 / pixel, 0, 0]))
    held.pixel = pixel
    return held.pattern
  }
  function write(value, color, px) {
    const canvas = spare.pop() ?? sheet(1, 1), c = canvas.getContext('2d'), font = `700 ${px}px ${HAND}`
    c.font = font
    const wide = c.measureText(value).width, high = c.measureText('0').actualBoundingBoxAscent, pad = Math.ceil(px * 0.45)
    canvas.width = Math.ceil(wide) + 2 * pad
    canvas.height = Math.ceil(px * 1.1) + 2 * pad
    const base = pad + Math.round(px * 0.78)
    c.font = font
    c.fillStyle = color
    c.fillText(value, pad, base)
    c.globalCompositeOperation = 'destination-out'
    // Small letters would lose whole strokes to the grain.
    c.globalAlpha = Math.max(0, Math.min(0.85, (px - 16) / 30))
    c.fillStyle = c.createPattern(worn, 'repeat')
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.globalAlpha = 1
    c.globalCompositeOperation = 'destination-over'
    c.lineJoin = 'round'
    c.strokeStyle = rgba(SOOT, 0.75)
    c.shadowColor = rgba(SOOT, 0.95)
    for (const [width, blur] of [[0.09, 0.12], [0.16, 0.34]]) {
      c.lineWidth = px * width
      c.shadowBlur = px * blur
      c.strokeText(value, pad, base)
    }
    return { canvas, wide, pad, middle: base - high / 2 }
  }
  function word(value, color, size) {
    const px = Math.max(8, Math.round(size * TALL * pixel)), key = `${px}|${color}|${value}`
    const found = words.get(key) ?? write(value, color, px)
    // The last used word is the last to be wiped off.
    words.delete(key)
    words.set(key, found)
    if (words.size > KEPT) {
      const [[oldest, { canvas }]] = words
      words.delete(oldest)
      spare.push(canvas)
    }
    return found
  }
  // A hand never draws quite straight: the knees of the line stand a little aside.
  function trace([x0, y0], [x1, y1], knees, seed) {
    const d = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / d, uy = (y1 - y0) / d, sway = Math.min(0.011, d * 0.02)
    g.moveTo(x0, y0)
    for (let i = 1; i <= knees; i++) {
      const t = i / knees, off = i < knees ? rough(i * 2.3 + seed, seed) * sway : 0
      g.lineTo(x0 + (x1 - x0) * t - uy * off, y0 + (y1 - y0) * t + ux * off)
    }
  }
  // The soot fades out sideways, so that the line has no second edge.
  function soot(width) {
    g.lineCap = g.lineJoin = 'round'
    for (const [more, alpha] of [[0.13, 0.09], [0.085, 0.12], [0.045, 0.2]]) {
      g.strokeStyle = rgba(SOOT, alpha)
      g.lineWidth = width + more
      g.stroke()
    }
  }
  function stroke(color, width) {
    const w = Math.max(width, 2 / pixel)
    soot(w)
    g.strokeStyle = stick(color)
    g.lineWidth = w
    g.stroke()
  }

  const chalk = {
    // To be called when the canvas already measures in metres.
    begin() {
      frame = g.getTransform()
      pixel = frame.a
    },
    clear: () => words.clear(),
    // The width of a word in metres.
    width: (value, size, color = CHALK) => word(value, color, size).wide / pixel,
    text(x, y, value, { color = CHALK, size = 0.2, align = 'center', alpha = 1 } = {}) {
      const { canvas, wide, pad, middle } = word(value, color, size)
      g.save()
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalAlpha *= alpha
      g.drawImage(canvas, Math.round(frame.e + x * frame.a - wide * ANCHOR[align]) - pad, Math.round(frame.f + y * frame.d - middle))
      g.restore()
    },
    // Several strokes of one colour cost as much as one.
    strokes(pairs, color = CHALK, width = 0.024) {
      g.beginPath()
      pairs.forEach(([from, to], i) => trace(from, to, steps(from, to), i * 1.3 + 2))
      stroke(color, width)
    },
    outline(points, width) {
      g.beginPath()
      for (const [x, y] of points) g.lineTo(x, y)
      g.closePath()
      stroke(CHALK, width)
    },
    arrow(x, y, dx, dy, color = CHALK, width = 0.042) {
      const d = Math.hypot(dx, dy)
      if (d < 0.05) return
      const ux = dx / d, uy = dy / d, head = Math.min(0.19, d * 0.6), tip = [x + dx, y + dy]
      g.beginPath()
      trace([x, y], tip, 3, 5)
      for (const side of [0.44, -0.5]) trace([tip[0] - head * (ux + uy * side), tip[1] - head * (uy - ux * side)], tip, 1, 0)
      stroke(color, width)
    },
    dots(points, r, color) {
      g.beginPath()
      for (const [x, y, k = 1] of points) {
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2, far = r * k * (1 + rough(i * 1.9 + x, 3) * 0.16)
          g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * far, y + Math.sin(a) * far)
        }
        g.closePath()
      }
      soot(0)
      g.fillStyle = stick(color)
      g.fill()
    },
  }
  return chalk
}
