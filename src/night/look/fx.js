import { TAU } from '../units.js'
import { waterAt } from '../world.js'
import { add, any, cloud, drawAir, drawStreaks, fewer, floorAt, fly, sweep } from './air.js'
import { clamp } from './ease.js'
import { createLitter } from './litter.js'
import { INK, LIGHT, rgba, rough, wind } from './parts.js'
import { createSplashes } from './water.js'

const either = () => (Math.random() < 0.5 ? -1 : 1)

// What clouds are made of. Everything but water shines on the side of the lantern.
const four = (color, spots) => [1, 2, 3, 4].map((seed) => cloud(seed, 1, color, spots))
const DUST = four([84, 91, 88], 30), EARTH = four([34, 38, 36], 38)
const SPRAY = four([206, 214, 210], 14), SHINING = four(LIGHT.empty, 30)

// The part of a cloud below `floor` is cut off, so that dust never lies over the black soil.
function drawCloud(g, picture, x, y, r, floor) {
  const low = Math.max(y - r, floor), cut = (low - y + r) / (2 * r)
  if (cut < 1) g.drawImage(picture, 0, cut * picture.height, picture.width, (1 - cut) * picture.height, x - r, low, r * 2, y + r - low)
}
// Dust that is kicked up, and a few grains that fall back.
function createDust() {
  const clouds = [], grains = []
  const grain = (x, y, vx, vy, floor, r = any(0.0025, 0.0055)) => add(grains, { x, y, vx, vy, r, floor }, 120)
  return {
    spray: (item) => add(clouds, { kind: SPRAY, picture: Math.floor(any(0, 4)), ...item }, 90),
    // `half` is half of the width of what comes down: the dust escapes at its edges, and a wide thing raises larger clouds.
    puff(x, y, count, force, half = 0.1) {
      // At the moment of a blow the feet are a few centimetres too deep. Dust from a thing or a machine sinks past its edge.
      const land = floorAt(x), floor = y - land < 0.1 ? Math.max(y - 0.02, land) : land, from = Math.max(y, floor)
      for (let i = 0; i < count; i++) {
        const side = count > 1 ? (i % 2 ? 1 : -1) : either(), push = any(0.15, 1) * force
        const edge = x + side * (half + any(-0.05, 0.04))
        add(clouds, {
          kind: DUST, x: edge, y: from + any(0.03, 0.07), vx: side * push * 0.85, vy: any(0.05, 0.3) * force, floor,
          life: any(0.8, 1.5) + force * 0.15, from: 0.03, to: any(0.07, 0.14) + force * 0.045 + half * 0.16,
          picture: Math.floor(any(0, 4)), strength: any(0.5, 1) * Math.min(1, 0.45 + force * 0.4),
        }, 90)
        if (Math.random() < 0.45) grain(edge, from + 0.02, side * any(0.1, 0.9) * force, any(0.5, 1.5) * Math.sqrt(force), floor)
      }
    },
    // Crumbs that are shaken off something: they fall straight down.
    crumbs(x, y, count, half) {
      for (let i = 0; i < count; i++)
        grain(x + any(-1, 1) * half, y, any(-0.15, 0.15), any(-0.3, 0.1), floorAt(x), any(0.003, 0.008))
    },
    // Earth torn up at `x` by something that slides with the speed `v`: a cloud that rolls on a little, clods that fly.
    tear(x, y, v) {
      const strong = Math.min(1, Math.abs(v) / 2.5)
      add(clouds, {
        kind: EARTH, x: x - Math.sign(v) * any(0, 0.1), y: y + any(0.02, 0.06), floor: y,
        vx: v * any(0.15, 0.7), vy: any(0.2, 0.8) * strong, life: any(0.8, 1.6), from: 0.05, to: any(0.12, 0.2) + strong * 0.14,
        picture: Math.floor(any(0, 4)), strength: any(0.6, 1) * (0.4 + strong * 0.6),
      }, 90)
      grain(x, y + 0.02, v * any(0.2, 1.1), any(0.4, 2) * strong, y, any(0.004, 0.013))
    },
    step(dt, time) {
      const slow = Math.exp(-3.4 * dt)
      for (const d of clouds) {
        const breeze = wind(time, d.x) * 0.16
        d.age += dt
        d.vx = breeze + (d.vx - breeze) * slow
        const sinks = d.kind === SPRAY ? -0.2 : -0.02
        d.vy = sinks + (d.vy - sinks) * slow
        d.x += d.vx * dt
        d.y += d.vy * dt
      }
      for (const p of grains) fly(p, dt)
      sweep(clouds, (d) => d.age >= d.life)
      sweep(grains, (p) => p.y < p.floor)
    },
    draw(pen) {
      const { g } = pen, lamp = pen.lamp()
      for (const { kind, x, y, age, life, from, to, picture, strength, floor } of clouds) {
        const k = age / life, r = from + (to - from) * (1 - (1 - k) ** 2.4)
        const alpha = strength * Math.min(1, k * 8) * (1 - k) ** 1.5
        // Dust is pale on the side of the lantern and dark on the other, so it is seen both on the mist and on black.
        const lit = kind === SPRAY ? 0 : pen.glow(x, y), shift = (r * 0.25) / (Math.hypot(lamp.x - x, lamp.y - y) || 1)
        const dx = (lamp.x - x) * shift, dy = (lamp.y - y) * shift
        g.globalAlpha = alpha
        drawCloud(g, kind[picture], x - dx * lit, y - dy * lit, r, floor)
        if (lit < 0.05) continue
        g.globalAlpha = alpha * lit * 0.7
        drawCloud(g, SHINING[picture], x + dx, y + dy, r, floor)
      }
      g.globalAlpha = 0.85
      g.fillStyle = INK
      g.beginPath()
      for (const { x, y, r } of grains) {
        g.moveTo(x + r, y)
        g.arc(x, y, r, 0, TAU)
      }
      g.fill()
      g.globalAlpha = 1
    },
  }
}

// What claws leave in the earth: every claw its own furrow, as long as the way of the braking, with a crumb of earth
// heaped up at its end.
function createFurrows() {
  let furrows = []
  return {
    begin() { furrows = [] },
    // `claw` digs at `x` right now; as long as it goes on without a jump, it is one furrow.
    furrow(claw, x, y) {
      const last = furrows.findLast((one) => one.claw === claw)
      if (last && last.y === y && Math.abs(x - last.to) < 0.1) last.to = x
      else add(furrows, { claw, from: x, to: x, y }, 24)
    },
    draw(pen) {
      const lines = []
      for (const { claw, from, to, y } of furrows) {
        const long = Math.abs(to - from), side = Math.sign(to - from), low = y - 0.012 - 0.013 * (claw % 2)
        if (long < 0.03 || !pen.sees(Math.min(from, to), Math.max(from, to))) continue
        const count = Math.ceil(long / 0.09) + 1, high = 0.02 + Math.min(0.03, long * 0.06), foot = y - 0.004
        const depth = (i) => low + 0.004 * rough(from * 9 + i, claw) + (i ? 0 : 0.008)
        lines.push(Array.from({ length: count + 1 }, (_, i) => [from + (i / count) * (to - from), depth(i)]))
        const crumb = [[-0.05, foot], [-0.01, y + high * 0.7], [0.025, y + high], [0.05, y + high * 0.5], [0.09, foot]]
        pen.shape(crumb.map(([dx, top]) => [to + side * dx, top]))
      }
      pen.trace(lines, 0.011)
    },
  }
}

// Splinters of broken wood and sparks struck from iron.
function createPieces(dust, water) {
  const chips = [], glints = []
  return {
    chips(x, y, count) {
      for (let i = 0; i < count; i++) {
        const big = i % 5 === 0, vx = any(-1.7, 1.7)
        add(chips, {
          x: x + any(-0.15, 0.15), y: y + any(-0.04, 0.04), vx, vy: any(0.3, 2.7), left: 1,
          angle: any(0, TAU), spin: any(6, 15) * -Math.sign(vx),
          long: big ? any(0.08, 0.14) : any(0.025, 0.07), wide: big ? any(0.014, 0.024) : any(0.005, 0.011), nick: any(-0.3, 0.3),
        }, 60)
      }
      dust.puff(x, y, Math.min(5, 1 + Math.round(count / 5)), 0.8)
    },
    // `v` and `rise` are the speeds of the fastest spark, along the iron and up from it, in m/s.
    glints(x, y, count, v, rise) {
      const floor = floorAt(x)
      for (let i = 0; i < fewer(count); i++) {
        const vx = v * any(0.25, 1), vy = any(-0.1, 1) * rise
        add(glints, { x, y, vx, vy, floor, life: any(0.14, 0.45), thick: Math.random() < 0.3 }, 90)
      }
    },
    step(dt) {
      for (const c of chips) {
        fly(c, c.left < 1 ? 0 : dt)
        const ground = floorAt(c.x), swims = ground === waterAt(c.x), floor = ground + c.wide / 2
        if (c.y > floor) {
          c.angle += c.spin * dt
          continue
        }
        // It bounces once or twice and stays lying flat; on water it swims.
        if (c.vy < -1 && !swims) Object.assign(c, { y: floor, vy: c.vy * -0.28, vx: c.vx * 0.5, spin: c.spin * 0.5 })
        else {
          if (c.left === 1 && swims) water.ring(c.x, 0.1)
          c.y = floor
          c.angle += (Math.round(c.angle / Math.PI) * Math.PI - c.angle) * Math.min(1, dt * 14)
          c.left -= dt * 0.5
        }
      }
      for (const p of glints) fly(p, dt)
      sweep(chips, (c) => c.left <= 0)
      sweep(glints, (p) => p.age > p.life || p.y < p.floor)
    },
    draw(pen) {
      const { g } = pen
      for (const { x, y, angle, long, wide, nick, left } of chips)
        pen.frame(x, y, angle, () => {
          g.globalAlpha = Math.min(1, left * 3)
          pen.shape([[-long / 2, -wide * 0.1], [long * nick, -wide / 2], [long / 2, wide * 0.05], [-long * nick, wide / 2]])
          if (pen.glow(0, 0) > 0.05) pen.trace([[[-long * 0.35, 0], [long * 0.35, 0]]], 0.004)
          g.globalAlpha = 1
        })
      g.lineCap = 'round'
      // They cool in three steps: white, dim, nearly out.
      for (const [from, to, alpha, moment] of [[0, 0.4, 0.95, 0.018], [0.4, 0.75, 0.6, 0.012], [0.75, 1, 0.28, 0.008]]) {
        const hot = glints.filter(({ age, life }) => age >= from * life && age < to * life)
        drawStreaks(g, hot, rgba(LIGHT.empty, alpha), moment, 0.013)
      }
      g.lineCap = 'butt'
    },
  }
}

// The stream between the lantern and a thing: every spark swims along the thread, sways round it and draws a small tail.
const SPARKS = 30, TAIL = 6
function createStreams() {
  const streams = []
  let lamp = { x: 0, y: 0 }
  function place({ from, to, gives }, { swirl, turns, phase, dx, dy }, u) {
    // They loosen slowly from the thing and are drawn into the lantern; they shoot out of the lantern and settle in the thing.
    const e = gives ? 1 - (1 - u) ** 1.9 : u ** 1.9, w = 1 - e, top = Math.max(from.y, to.y) + 0.35
    const loose = (gives ? e : w) ** 2, d = Math.hypot(to.x - from.x, to.y - from.y) || 1
    const sway = Math.sin(phase + e * turns * TAU) * swirl * Math.sin(Math.PI * e)
    return [
      w * w * from.x + w * e * (from.x + to.x) + e * e * to.x + dx * loose - ((to.y - from.y) / d) * sway,
      w * w * from.y + 2 * w * e * top + e * e * to.y + dy * loose + ((to.x - from.x) / d) * sway,
    ]
  }
  return {
    flow(from, to, color) {
      const gives = Math.hypot(from.x - lamp.x, from.y - lamp.y) < Math.hypot(to.x - lamp.x, to.y - lamp.y)
      const sparks = Array.from({ length: SPARKS }, (_, i) => ({
        wait: (i / SPARKS) * 0.34 + any(0, 0.04), time: any(0.5, 0.68), swirl: any(0.03, 0.12) * either(),
        turns: any(0.5, 1.1), phase: any(0, TAU), dx: any(-0.22, 0.22), dy: any(-0.2, 0.2),
      }))
      add(streams, { from: { ...from }, to: { ...to }, color, gives, sparks }, 4)
    },
    step(dt) {
      for (const s of streams) s.age += dt
      sweep(streams, (s) => s.age > 1.15)
    },
    draw(pen) {
      const { g } = pen
      lamp = pen.lamp()
      g.lineCap = 'round'
      for (const stream of streams) {
        // The lantern goes on moving while the sparks are on their way.
        Object.assign(stream[stream.gives ? 'from' : 'to'], { x: lamp.x, y: lamp.y })
        const flying = stream.sparks.map((s) => ({ s, u: (stream.age - s.wait) / s.time })).filter(({ u }) => u > 0 && u < 1.12)
        const tail = ({ s, u }) => Array.from({ length: TAIL + 1 }, (_, k) => place(stream, s, clamp(u - k * 0.028)))
        const tails = flying.map(tail)
        for (let k = TAIL - 1; k >= 0; k--) {
          const thin = 1 - k / TAIL
          g.strokeStyle = rgba(stream.color, 0.12 + 0.78 * thin ** 1.6)
          g.lineWidth = 0.004 + 0.01 * thin
          g.beginPath()
          for (const tail of tails) {
            g.moveTo(...tail[k])
            g.lineTo(...tail[k + 1])
          }
          g.stroke()
        }
      }
      g.lineCap = 'butt'
    },
  }
}

// The canvas is moved and scaled for the camera; this tells which part of the world it shows.
function viewOf(g) {
  const { a, e, f } = g.getTransform(), { width, height } = g.canvas
  return { left: -e / a, right: (width - e) / a, bottom: (f - height) / a, top: f / a }
}

export function createFx() {
  const dust = createDust(), earth = createFurrows(), streams = createStreams()
  const water = createSplashes(dust.spray), pieces = createPieces(dust, water), litter = createLitter()
  let now = 0
  return {
    begin: earth.begin,
    puff: dust.puff,
    crumbs: dust.crumbs,
    tear: dust.tear,
    furrow: earth.furrow,
    flow: streams.flow,
    splash: water.splash,
    drip: water.drip,
    chips: pieces.chips,
    glints: pieces.glints,
    scatter: litter.scatter,
    step(dt) {
      dust.step(dt, now)
      litter.step(dt, now)
      for (const part of [water, pieces, streams]) part.step(dt)
    },
    draw(pen, camera, time) {
      now = time
      drawAir(pen, viewOf(pen.g), time)
      for (const part of [earth, dust, water, pieces, litter, streams]) part.draw(pen)
    },
  }
}
