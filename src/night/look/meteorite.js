import { STAR } from '../star.js'
import { TAU } from '../units.js'
import { mix } from './ease.js'
import { FOUND, STRIPS, farAt, look } from './skyiron.js'
import { cross, dot, plus, unit } from './vectors.js'

// The fallen star as it hangs in the pit, slowly turns and shines out of its cracks. Its body is modelled in `skyiron.js`.

// How the stone is turned: the rows of the matrix are the axes of the viewer in the frame of the stone.
const TILT = [unit([0.93, 0.33, -0.1]), unit([-0.31, 0.9, 0.29])]
TILT[0] = unit(plus(TILT[0], TILT[1], -dot(TILT[0], TILT[1])))
TILT.push(cross(TILT[0], TILT[1]))
const SPIN = 0.11
// The light in the stone breathes, once in six seconds: 0 when it is weakest, 1 when it is strongest.
export const breathAt = (time) => 0.5 + 0.5 * Math.sin((time * TAU) / 6)
function turnAt(time) {
  const c = Math.cos(time * SPIN), s = Math.sin(time * SPIN), [x, y, z] = TILT
  return [plus(x.map((v) => v * c), z, s), y, plus(z.map((v) => v * c), x, -s)]
}

// The outline: in every direction the point that stands out furthest.
const RAYS = 200, LEANS = Array.from({ length: 9 }, (_, k) => [Math.cos((k - 4) * 0.12), Math.sin((k - 4) * 0.12)])
function outlineOf([u, v, w]) {
  const out = new Float32Array(RAYS)
  for (let i = 0; i < RAYS; i++) {
    const c = Math.cos((i / RAYS) * TAU), s = Math.sin((i / RAYS) * TAU), x = u[0] * c + u[1] * s, y = v[0] * c + v[1] * s, z = w[0] * c + w[1] * s
    for (const [flat, deep] of LEANS) out[i] = Math.max(out[i], farAt(x * flat + u[2] * deep, y * flat + v[2] * deep, z * flat + w[2] * deep) * flat)
  }
  return out
}

// The light on the crust is painted dot by dot on a small canvas, a few rows in every frame: the stone turns so slowly that
// nobody sees it. Its dots are white, as strong as the light is.
const HALF = 0.56, DOTS = 240, ROWS = 40
const AWAY = new Float32Array(DOTS * DOTS), RAY = new Uint8Array(DOTS * DOTS), CROSS = new Float32Array(DOTS * DOTS * 2)
for (let k = 0; k < DOTS * DOTS; k++) {
  const x = (((k % DOTS) + 0.5) / DOTS - 0.5) * 2 * HALF, y = ((Math.floor(k / DOTS) + 0.5) / DOTS - 0.5) * 2 * HALF, d = Math.hypot(x, y)
  AWAY[k] = d
  CROSS.set([x / d, y / d], k * 2)
  RAY[k] = Math.round(((Math.atan2(y, x) / TAU + 1) % 1) * RAYS) % RAYS
}
function paintRows([[a, b, c], [d, e, f], [h, l, m]], outline, data, from, count) {
  for (let k = from * DOTS, o = 3; k < (from + count) * DOTS; k++, o += 4) {
    const t = AWAY[k] / outline[RAY[k]]
    if (t >= 0.995) {
      data[o] = 0
      continue
    }
    const cx = CROSS[k * 2], cy = CROSS[k * 2 + 1], x = cx * t, y = cy * t, z = Math.sqrt(1 - t * t)
    look(a * x + b * y + c * z, d * x + e * y + f * z, h * x + l * y + m * z)
    const [p, q, r, shine, ridge] = FOUND, nx = p * a + q * d + r * h, ny = p * b + q * e + r * l, nz = p * c + q * f + r * m
    // The bright mist lies all round the stone. What is turned up more than a ball would be there catches a little of the sky.
    const mist = Math.max(0, nx * cx + ny * cy) ** 2 * t ** 5 * 0.17, sky = Math.max(0, (ny - y) * 0.85 - (nx - x) * 0.5) * 0.3
    data[o] = 255 * Math.min(1, (mist + sky) * (1 + ridge * 0.8) + ridge * 0.035 + shine * 0.8)
  }
}
function createCrust() {
  const canvas = Object.assign(document.createElement('canvas'), { width: DOTS, height: DOTS }), g = canvas.getContext('2d')
  const image = g.createImageData(DOTS, ROWS)
  let row = 0, last = -9
  image.data.fill(255)
  const strip = (turn, outline, from) => {
    paintRows(turn, outline, image.data, from, ROWS)
    g.putImageData(image, 0, from)
  }
  return {
    canvas,
    paint(turn, outline, time) {
      const whole = Math.abs(time - last) > 0.1
      last = time
      if (whole) for (let from = 0; from < DOTS; from += ROWS) strip(turn, outline, from)
      else {
        strip(turn, outline, row)
        row = (row + ROWS) % DOTS
      }
    },
  }
}

// Seen from the side a crack is hidden by its own lips, so it gets thin where the stone turns away.
const HIDDEN = 0.02, OPEN = 0.15
function drawCracks({ g }, [u, v, w], power) {
  const cores = new Path2D()
  for (const strip of STRIPS) {
    const place = (i, axis) => u[axis] * strip[i] + v[axis] * strip[i + 1] + w[axis] * strip[i + 2]
    const edge = (k, side) => {
      const x = place(k, 0), y = place(k, 1), share = Math.min(1, 0.12 + place(k, 2) / OPEN)
      return [x + (place(k + side, 0) - x) * share, y + (place(k + side, 1) - y) * share]
    }
    // Only what lies on the side of the viewer is drawn, from one end along one edge and back along the other.
    for (let from = 0, i = 0; i <= strip.length; i += 9) {
      if (i < strip.length && place(i, 2) > HIDDEN) continue
      if (i - from > 9) {
        cores.moveTo(...edge(from, 3))
        for (let k = from + 9; k < i; k += 9) cores.lineTo(...edge(k, 3))
        for (let k = i - 9; k >= from; k -= 9) cores.lineTo(...edge(k, 6))
        cores.closePath()
      }
      from = i + 9
    }
  }
  g.fillStyle = `rgba(255,255,255,${power})`
  g.fill(cores)
  g.strokeStyle = `rgba(250,252,251,${0.6 * power})`
  g.lineWidth = 0.004
  g.stroke(cores)
}

// Where a crack goes over the edge of the stone its light gets out into the mist: at which angle, and how strongly, 0..1.
export function leaksAt(time) {
  const [u, v, w] = turnAt(time), list = [], breath = mix(0.75, 1, breathAt(time))
  for (const strip of STRIPS) {
    let power = 0, x = 0, y = 0
    for (let i = 0; i < strip.length; i += 9) {
      const deep = u[2] * strip[i] + v[2] * strip[i + 1] + w[2] * strip[i + 2]
      if (Math.abs(deep) > 0.16) continue
      const wide = Math.hypot(strip[i + 3] - strip[i + 6], strip[i + 4] - strip[i + 7], strip[i + 5] - strip[i + 8]), share = wide * (1 - (deep / 0.16) ** 2) ** 2
      power += share
      x += share * (u[0] * strip[i] + v[0] * strip[i + 1] + w[0] * strip[i + 2])
      y += share * (u[1] * strip[i] + v[1] * strip[i + 1] + w[1] * strip[i + 2])
    }
    if (power > 0.004) list.push({ angle: Math.atan2(y, x), power: Math.min(1, power * 9) * breath })
  }
  return list
}

const crust = createCrust()
export function drawMeteorite(pen, time) {
  const { g } = pen, turn = turnAt(time), outline = outlineOf(turn), breath = breathAt(time)
  crust.paint(turn, outline, time)
  pen.frame(STAR.x, STAR.y, 0, () => {
    pen.shape(Array.from(outline, (r, i) => [Math.cos((i / RAYS) * TAU) * r, Math.sin((i / RAYS) * TAU) * r]))
    g.globalAlpha = mix(0.74, 1, breath)
    g.drawImage(crust.canvas, -HALF, -HALF, HALF * 2, HALF * 2)
    g.globalAlpha = 1
    drawCracks(pen, turn, mix(0.66, 1, breath))
  })
}
