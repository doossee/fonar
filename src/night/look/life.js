import { AT } from '../way.js'
import { TAU } from '../units.js'
import { calm } from './air.js'
import { clamp, near, smooth } from './ease.js'
import { path } from './lantern.js'
import { INK, LIGHT, random, rgba } from './parts.js'

// Those who live in the forest: crows on posts, moths round the lantern.
// Crows never sit on anything whose weight matters in a puzzle. One that is `late` comes only when the child is there.
const PERCHES = [
  { x: AT.belts + 7.1, y: 0.42, face: -1 },
  { x: AT.belts + 33.1, y: 2.7, face: -1 },
  { x: AT.belts + 33.8, y: 2.69, face: 1 },
  { x: AT.cart + 19.4, y: 4.44, face: -1 },
  { x: AT.weight + 11.86, y: 2.82, face: -1, late: true },
  { x: AT.swing + 13.3, y: 5.005, face: -1 },
]
const SIZE = 0.4
const SHY = 2.7
const WATCHFUL = 5.5
const SEEN = 7.6
const TAKEOFF = 0.16
const APPROACH = 2.6
const REST = 14

const SITTING = path((p) => {
  p.moveTo(0.17, 0.62)
  p.bezierCurveTo(0.29, 0.47, 0.21, 0.25, 0.04, 0.2)
  p.lineTo(-0.12, 0.16)
  p.lineTo(-0.55, -0.05)
  p.lineTo(-0.62, 0)
  p.lineTo(-0.59, 0.08)
  p.lineTo(-0.5, 0.11)
  p.bezierCurveTo(-0.33, 0.3, -0.2, 0.54, -0.04, 0.67)
  p.bezierCurveTo(0.04, 0.74, 0.13, 0.72, 0.17, 0.62)
})
const FOLDED = path((p) => {
  p.moveTo(0.12, 0.52)
  p.bezierCurveTo(0.06, 0.34, -0.14, 0.24, -0.46, 0.08)
  p.moveTo(0.02, 0.4)
  p.lineTo(-0.36, 0.15)
  p.moveTo(-0.04, 0.46)
  p.lineTo(-0.4, 0.17)
})
const HEAD = path((p) => {
  p.arc(0.03, 0.06, 0.118, 0, TAU)
  p.moveTo(0.1, 0.01)
  p.lineTo(0.36, 0.035)
  p.quadraticCurveTo(0.24, 0.13, 0.08, 0.14)
})
// Only a sitting bird holds its head up.
const NECK = path((p) => {
  p.moveTo(-0.1, 0.04)
  p.lineTo(-0.11, -0.12)
  p.lineTo(0.11, -0.12)
  p.lineTo(0.12, 0)
})
const JAW = path((p) => {
  p.moveTo(0.1, 0.03)
  p.lineTo(0.32, 0.01)
  p.lineTo(0.1, -0.05)
})
const FLYING = path((p) => {
  p.moveTo(0.34, 0.08)
  p.bezierCurveTo(0.18, 0.14, -0.12, 0.12, -0.3, 0.05)
  p.lineTo(-0.66, 0.09)
  p.lineTo(-0.7, 0.03)
  p.lineTo(-0.69, -0.03)
  p.lineTo(-0.64, -0.08)
  p.lineTo(-0.28, -0.06)
  p.bezierCurveTo(-0.08, -0.13, 0.2, -0.11, 0.34, -0.04)
})

const farFrom = ({ perch }, { x, y }) => Math.hypot(x - perch.x, y - perch.y)
// A bird gets out of the way of a trolley in time: the faster it runs, the farther away it still is.
function blocks({ perch }, { x, y, v }) {
  const ahead = perch.x - x, soon = ahead / v
  return v !== 0 && Math.abs(perch.y - y) < 1 && soon > 0 && (soon < 1.4 || Math.abs(ahead) < 1.6)
}
const frightens = (bird, { hero, loud, trolley }) => farFrom(bird, hero) < (loud ? 10 : SHY) || blocks(bird, trolley)
const flee = (bird, hero, more) =>
  Object.assign(bird, { mode: 'leave', time: 0, legs: 0, face: hero.x > bird.x ? -1 : 1, ...more })

function fidget(bird) {
  const mood = bird.next()
  bird.wait = 0.5 + bird.next() * 2.4
  bird.bowTo = 0
  if (mood < 0.45) bird.nodTo = (bird.next() - 0.4) * 0.9
  else if (mood < 0.6) Object.assign(bird, { nodTo: -1.1, bowTo: 0.25 })
  else if (mood < 0.75) Object.assign(bird, { nodTo: 0, bowTo: -0.3, wait: 0.35 })
  else if (mood < 0.86) Object.assign(bird, { hop: 0.26, face: -bird.face, nodTo: 0 })
  else bird.nodTo = 0
}
// What a crow does in one step; each returns true at the moment when the bird is frightened away.
const MODES = {
  sit(bird, dt, world) {
    if (frightens(bird, world)) return flee(bird, world.hero)
    const { hero } = world, dx = hero.x - bird.x
    bird.wait -= dt
    if (farFrom(bird, hero) < WATCHFUL) {
      if (bird.face !== Math.sign(dx) && !bird.hop) Object.assign(bird, { face: Math.sign(dx) || 1, hop: 0.26 })
      // It watches the child, now and then with the head tilted a little.
      const tilt = Math.sin(bird.time * 1.7 + bird.perch.x) > 0.55 ? 0.22 : 0
      Object.assign(bird, { nodTo: clamp(Math.atan2(hero.y + 0.4 - bird.y, Math.abs(dx)), -0.7, 0.5) - tilt, bowTo: 0 })
    } else if (bird.wait < 0) fidget(bird)
    bird.hop = Math.max(0, bird.hop - dt)
    bird.y = bird.perch.y + Math.sin((bird.hop / 0.26) * Math.PI) * 0.07
    bird.open = near(bird.open, 0, 9, dt)
    bird.beat = near(bird.beat, 1.75, 12, dt)
    // Just landed, it bows under its own weight.
    if (bird.open > 0.25) bird.bowTo = 0.45
  },
  leave(bird, dt) {
    const t = bird.time - TAKEOFF
    Object.assign(bird, { bowTo: t < 0 ? -0.35 : 0, nodTo: 0, pitch: 0.75 - clamp(t * 0.6, 0, 0.55) })
    if (t < 0) return
    bird.beat += dt * TAU * (5.2 - Math.min(1.4, t * 0.6))
    const thrust = Math.max(0, Math.cos(bird.beat))
    bird.vx = near(bird.vx, bird.face * 4.6, 1.5, dt)
    bird.vy = near(bird.vy, t < 1.6 ? 2.7 : 1.1, 5, dt)
    bird.x += bird.vx * dt
    bird.y += bird.vy * (0.65 + thrust * 0.7) * dt
    if (Math.abs(bird.x - bird.perch.x) > 17) Object.assign(bird, { mode: 'gone', time: 0 })
  },
  // After a while in peace it comes back, when somebody is there to see it, from the side where nobody is.
  gone(bird, dt, world) {
    const far = farFrom(bird, world.hero), face = world.hero.x > bird.perch.x ? 1 : -1
    if (bird.time > REST && far < SEEN && far > SHY + 2 && !frightens(bird, world))
      Object.assign(bird, { mode: 'come', time: 0, face, turn: face, beat: 0.35 })
  },
  // It flies down, glides, swings up to its perch from a little below, and beats its wings against its own speed.
  come(bird, dt, world) {
    const { x, y } = bird.perch, { face } = bird, left = APPROACH - bird.time, brakes = smooth((0.75 - left) / 0.5)
    const flaps = left > 1.15 ? 0.3 + 1.1 * Math.sin((left - 1.15) * 24) : 0.75
    const beat = brakes ? 1.75 + 1.05 * Math.sin((0.75 - left) * 27) : flaps
    const seated = { mode: 'sit', time: 0, x, y, vx: 0, vy: 0, bow: 0, wait: 0.9, open: 1, legs: 0 }
    if (left < 0) return void Object.assign(bird, seated)
    // Its feet come over the edge of the perch before they are set down.
    const over = 0.67 * Math.exp(-((left / 0.25) ** 2))
    Object.assign(bird, {
      x: x - face * (0.5 + 1.25 * left) * left, y: y + (0.55 * left - 0.42 + over) * left, vx: face * (0.5 + 2.5 * left), vy: 0,
      pitch: 0.05 + 0.85 * brakes, legs: brakes, beat: near(bird.beat, beat, 20, dt),
    })
    if (frightens(bird, world)) return flee(bird, world.hero, { time: TAKEOFF })
  },
}
function crow(perch, index) {
  const next = random(index * 131 + 17), { x, y, face, late } = perch
  return {
    perch, next, x, y, face, mode: late ? 'gone' : 'sit', time: late ? REST : 0, turn: face,
    nod: 0, nodTo: 0, bow: 0, bowTo: 0, hop: 0, wait: next() * 2, beat: 0, pitch: 0, legs: 0, open: 0, vx: 0, vy: 0,
  }
}
function stepCrow(bird, dt, world) {
  bird.time += dt
  const scared = MODES[bird.mode](bird, dt, world)
  bird.nod = near(bird.nod, bird.nodTo, 16, dt)
  bird.bow = near(bird.bow, bird.bowTo, 12, dt)
  bird.turn = near(bird.turn, bird.face, 18, dt)
  return Boolean(scared)
}

// One wing from the side: it is long only while it points up or down.
function wing(g, beat, back) {
  const arm = 0.22 + 0.95 * Math.sin(beat), hand = 0.22 + 0.95 * Math.sin(beat - 0.75)
  const wrist = [0.13 - back, 0.05 + Math.sin(arm) * 0.44], tip = [-0.2 - back, wrist[1] + Math.sin(hand) * 0.62], root = [-0.2, 0.03]
  g.beginPath()
  g.moveTo(0.2, 0.05)
  g.quadraticCurveTo(0.24 - back, (0.05 + wrist[1]) / 2, ...wrist)
  g.quadraticCurveTo(wrist[0] - 0.08, wrist[1] + (tip[1] - wrist[1]) * 0.7, ...tip)
  for (let i = 1; i <= 5; i++) {
    const t = i / 6, x = tip[0] + (root[0] - 0.1 - tip[0]) * t, y = tip[1] + (root[1] - tip[1]) * t
    g.lineTo(x + 0.07, y - (tip[1] - root[1]) * 0.09)
    g.lineTo(x - 0.05, y)
  }
  g.lineTo(...root)
  g.fill()
}
function drawFlying(g, { beat, pitch, legs }) {
  if (legs) {
    g.lineWidth = 0.035
    g.beginPath()
    for (const x of [-0.02, 0.07]) {
      g.moveTo(x - 0.02, 0.36)
      g.lineTo(x + 0.02 + 0.1 * legs, 0.36 - 0.17 * legs)
      g.lineTo(x + 0.05 * legs, 0.36 - 0.34 * legs)
    }
    g.stroke()
  }
  g.translate(0, 0.42)
  g.rotate(pitch)
  wing(g, beat - 0.12, 0.07)
  g.fill(FLYING)
  wing(g, beat, 0)
  g.translate(0.34, 0)
  g.rotate(-pitch * 0.8)
  g.fill(HEAD)
}
function drawSitting(g, { mode, bow, nod, open, beat }) {
  const crouch = 1 - Math.max(0, -bow) * 0.35
  g.lineWidth = 0.035
  g.beginPath()
  for (const x of [-0.02, 0.06]) {
    g.moveTo(x, 0.22 * crouch)
    g.lineTo(x + 0.03, 0.09 * crouch)
    g.lineTo(x, 0)
    g.moveTo(x - 0.05, 0)
    g.lineTo(x + 0.09, 0)
  }
  g.stroke()
  g.translate(0, 0.2 * crouch)
  g.rotate(-Math.max(0, bow) * 0.6)
  g.translate(0, -0.2)
  if (open > 0.04) {
    g.save()
    g.translate(-0.06 * (1 - open), 0.42)
    g.rotate(0.5 + 0.4 * open)
    g.scale(1, open)
    wing(g, beat - 0.12, 0.07)
    wing(g, beat, 0)
    g.restore()
  }
  g.fill(SITTING)
  g.lineWidth = 0.02
  g.strokeStyle = rgba([120, 132, 128], 0.22)
  g.stroke(FOLDED)
  g.translate(0.07, 0.68)
  g.rotate(nod)
  g.fill(NECK)
  g.fill(HEAD)
  g.rotate(bow < -0.12 && mode === 'sit' ? -0.32 : -0.05)
  g.fill(JAW)
}
function drawCrow(pen, bird) {
  if (bird.mode === 'gone' || !pen.sees(bird.x - 1, bird.x + 1)) return
  const { g } = pen, flying = bird.mode === 'come' || (bird.mode === 'leave' && bird.time > TAKEOFF)
  g.save()
  g.translate(bird.x, bird.y)
  // A bird that turns is never as thin as a card.
  g.scale(Math.max(0.6, Math.abs(bird.turn)) * (Math.sign(bird.turn) || 1) * SIZE, SIZE)
  g.fillStyle = g.strokeStyle = INK
  g.lineCap = 'round'
  if (flying) drawFlying(g, bird)
  else drawSitting(g, bird)
  g.restore()
}

// Moths gather round the lantern as soon as the child stands still.
function createMoths() {
  const moths = Array.from({ length: 3 }, (_, i) => ({ x: 0, y: -99, vx: 0, vy: 0, phase: i * 2.4 }))
  let still = 0, clock = 0
  function flutter(m, i, lantern, dt) {
    const drawn = still > 1.6 + i * 0.9, a = clock * (3.1 + i * 0.7) + m.phase, r = 0.2 + 0.12 * Math.sin(clock * 1.7 + m.phase)
    if (Math.hypot(m.x - lantern.x, m.y - lantern.y) > 6) {
      const from = m.phase + clock
      Object.assign(m, { x: lantern.x + Math.cos(from) * 3, y: lantern.y + 1.4 + Math.abs(Math.sin(from)) * 2, vx: 0, vy: 0 })
    }
    const goal = drawn ? [lantern.x + Math.cos(a) * r, lantern.y + 0.08 + Math.sin(a * 1.27) * r * 0.9] : [lantern.x + Math.cos(m.phase) * 4, lantern.y + 3]
    m.vx += ((goal[0] - m.x) * 16 - m.vx * 4 + Math.sin(clock * 23 + m.phase) * 6) * dt
    m.vy += ((goal[1] - m.y) * 16 - m.vy * 4 + Math.sin(clock * 29 + m.phase * 2) * 7) * dt
    const v = Math.hypot(m.vx, m.vy), most = 2.2
    if (v > most) Object.assign(m, { vx: (m.vx / v) * most, vy: (m.vy / v) * most })
    m.x += m.vx * dt
    m.y += m.vy * dt
  }
  return {
    begin() {
      still = 0
      for (const m of moths) m.y = -99
    },
    step(dt, lantern, speed) {
      clock += dt
      still = speed < 0.4 ? still + dt : 0
      moths.forEach((m, i) => flutter(m, i, lantern, dt))
    },
    draw({ g }, lantern) {
      for (const m of moths) {
        const close = 1 - Math.hypot(m.x - lantern.x, m.y - lantern.y) / 1.5
        if (close <= 0) continue
        const open = 0.35 + 0.65 * Math.abs(Math.sin(clock * 34 + m.phase))
        g.fillStyle = rgba(LIGHT.empty, Math.min(0.6, close * 1.1))
        g.save()
        g.translate(m.x, m.y)
        g.rotate(Math.atan2(m.vy, m.vx) * 0.3)
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(-0.018, 0.026 * open)
        g.lineTo(0.012, 0.03 * open)
        g.lineTo(0.004, 0)
        g.lineTo(0.012, -0.02 * open)
        g.lineTo(-0.014, -0.018 * open)
        g.fill()
        g.restore()
      }
    },
  }
}

export function createLife() {
  const moths = createMoths()
  let crows = []
  return {
    begin() {
      crows = PERCHES.map(crow)
      moths.begin()
    },
    // `loud` is true at the moment of a crash, `trolley` runs on the rail where a crow likes to sit.
    // Returns the number of birds that have just taken off.
    step(dt, { hero, lantern, speed, loud, trolley }) {
      moths.step(dt, lantern, speed)
      return crows.filter((bird) => stepCrow(bird, dt, { hero, loud, trolley })).length
    },
    draw(pen, lantern) {
      for (const bird of crows) drawCrow(pen, bird)
      if (!calm.matches) moths.draw(pen, lantern)
    },
  }
}
