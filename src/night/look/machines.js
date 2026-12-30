import { G, TAU } from '../units.js'
import { THROW, bucketFloor } from '../throw.js'
import { random, rgba } from './parts.js'
import { grain, hewn, part, stamp, stone, tangent } from './tackle.js'
import { arc, polar, rect } from './shapes.js'

const { home: HOME, pipe: MOUTH, edge: EDGE, bank: BANK, top: TOP } = THROW

const FLANGES = [6.72, 8.2, 9.7, 11.2, 12.7, 14.2, 15.7]
// Round things seen from the side: half widths at growing heights.
const turned = (x, profile) => [...profile.map(([y, r]) => [x + r, y]), ...profile.map(([y, r]) => [x - r, y]).reverse()]
const around = (x, r, y, step = 0.36) => [-3, -2, -1, 0, 1, 2, 3].map((k) => [x + Math.sin(k * step) * r, y])

const PIPE = part(({ shape, rod, disc, line, rivets }) => {
  const profile = [[MOUTH, 0.325], [MOUTH + 0.02, 0.35], [MOUTH + 0.06, 0.35], [MOUTH + 0.085, 0.3]]
  for (const y of FLANGES) {
    profile.push(
      [y - 0.05, 0.296], [y - 0.05, 0.37], [y - 0.008, 0.37], [y - 0.008, 0.335],
      [y + 0.008, 0.335], [y + 0.008, 0.37], [y + 0.05, 0.37], [y + 0.05, 0.303],
    )
    for (const x of [-0.335, 0.335]) shape(rect(HOME + x - 0.018, y - 0.075, HOME + x + 0.018, y + 0.075))
    line([[HOME - 0.36, y], [HOME + 0.36, y]])
    rivets(around(HOME, 0.33, y + 0.03))
    rivets(around(HOME, 0.28, y - 0.12), 0.007)
    // The seam of the rolled sheet.
    line([[HOME + 0.13, y + 0.06], [HOME + 0.13, y + 1.38]])
    rivets(Array.from({ length: 11 }, (_, i) => [HOME + 0.1, y + 0.16 + i * 0.115]), 0.007)
  }
  shape(turned(HOME, [...profile, [17, 0.3]]))
  line([[HOME - 0.3, MOUTH + 0.085], [HOME + 0.3, MOUTH + 0.085]], [[HOME + 0.13, MOUTH + 0.09], [HOME + 0.13, 6.66]])
  rivets(around(HOME, 0.28, MOUTH + 0.13), 0.007)
  rivets(Array.from({ length: 9 }, (_, i) => [HOME + 0.1, MOUTH + 0.22 + i * 0.115]), 0.007)
  // A patch over a hole.
  const patch = [[HOME - 0.314, 5.74], [HOME - 0.09, 5.72], [HOME - 0.07, 6.02], [HOME - 0.314, 6.05]]
  shape(patch)
  line([...patch, patch[0]])
  rivets([[-0.27, 5.77], [-0.12, 5.76], [-0.11, 5.98], [-0.27, 6.0], [-0.19, 5.765], [-0.19, 5.99]].map(([x, y]) => [HOME + x, y]), 0.007)
  // The clamp and the two rods that hold the pipe up.
  shape(rect(HOME - 0.322, 6.24, HOME + 0.322, 6.32))
  line([[HOME - 0.32, 6.24], [HOME + 0.32, 6.24]], [[HOME - 0.32, 6.32], [HOME + 0.32, 6.32]])
  for (const side of [-1, 1]) {
    shape(rect(HOME + side * 0.38 - 0.07, 6.25, HOME + side * 0.38 + 0.07, 6.31))
    disc(HOME + side * 0.41, 6.31, 0.035)
    rod([[HOME + side * 0.41, 6.3], [HOME + side * 3.6, 17]], 0.024)
  }
})
// The flap hangs on the left edge of the mouth; an iron ball on its arm keeps it shut.
const LEAF = 0.62
const FLAP = part(({ shape, disc, rod, line, rivets }) => {
  shape([[-0.03, -0.022], [LEAF - 0.05, -0.03], [LEAF, -0.05], [LEAF + 0.02, -0.03], [LEAF - 0.02, 0.012], [-0.03, 0.02]])
  rod([[0, 0], [-0.13, 0.03], [-0.31, 0.03]], 0.034)
  disc(-0.34, 0.03, 0.07)
  disc(0, 0, 0.036)
  line([[0.06, -0.004], [LEAF - 0.06, -0.01]])
  rivets([[0.12, -0.012], [0.3, -0.014], [0.46, -0.016], [0, 0], [-0.34, 0.03]])
})
const FLAP_HINGE = { x: HOME - 0.335, y: MOUTH - 0.014 }
const SHUT = -0.11
const LATERAL = 0.335 - THROW.size / 2
const HELD = Math.acos(LATERAL / LEAF)

// The box pushes the flap open on its way out, and the ball shuts it behind the box.
function flapAngle({ sim, poses }) {
  const { body } = sim.things.find((t) => t.id === 'cargo'), { x, y } = poses.get(body), fallen = MOUTH - y, half = THROW.size / 2
  if (Math.abs(x - HOME) > 0.3 || fallen > MOUTH - TOP - half - 0.02) return SHUT
  const freed = LEAF * Math.sin(HELD) + half
  if (fallen < freed) return -Math.min(HELD, Math.max(-SHUT, Math.atan2(fallen + half, LATERAL)))
  if (body.linvel().y > -1) return SHUT
  const since = Math.sqrt((2 * fallen) / G) - Math.sqrt((2 * freed) / G), closing = since / 0.25
  if (closing < 1) return -HELD + (HELD + SHUT) * closing ** 2
  return SHUT - 0.13 * Math.abs(Math.sin((closing - 1) * 5.1)) * Math.exp(-(closing - 1) * 2)
}
// Now and then a drop gathers on the lip of the flap and falls.
function drawDrop({ g }, time) {
  const t = (time % 5.3) - 2.2, x = FLAP_HINGE.x + LEAF, lip = FLAP_HINGE.y - 0.125, y = lip - (G / 2) * Math.max(0, t) ** 2
  if (t < -1.4 || y < TOP) return
  const r = 0.013 * Math.min(1, (t + 1.4) / 1.2), long = 1 + Math.min(1.6, Math.max(0, t) * 3)
  g.fillStyle = rgba([206, 214, 210], 0.6)
  g.beginPath()
  g.ellipse(x, y - r, r / Math.sqrt(long), r * long, 0, 0, TAU)
  g.fill()
}
function drawPipe(pen, stage) {
  drawDrop(pen, stage.time)
  pen.frame(FLAP_HINGE.x, FLAP_HINGE.y, flapAngle(stage), () => stamp(pen, FLAP))
  stamp(pen, PIPE)
}

// The scale: a beam on a knife edge, the tub on its long arm and a stone on the short one.
const KNIFE = { x: 85.95, y: bucketFloor - 0.235 }
const ROD_AT = [-0.66, 0.085]
const STONE_AT = [0.3, -0.07]
// The tub is open in front, so one sees from afar that it is empty: a trough, boards at its ends, iron bars behind.
// The trough is higher than the floor in it, because the box stays where it lies when the tub sinks.
function tub({ shape, rod, line, rivets }, x0, x1, floor) {
  const { wall, w } = THROW.bucket, rim = floor + wall, low = 0.045, knee = floor - 0.035, slant = 0.19
  const at = (side, dx, y) => [side < 0 ? x0 + dx : x1 - dx, y]
  for (let i = 1; i < 6; i++) {
    const x = x0 + ((x1 - x0) * i) / 6
    rod([[x, floor], [x, rim - 0.055]], 0.013)
  }
  rod([[x0, rim - 0.055], [x1, rim - 0.055]], 0.022)
  shape([at(-1, slant, low), at(1, slant, low), at(1, 0, knee), at(1, 0, floor + 0.065), at(-1, 0, floor + 0.068), at(-1, 0, knee)])
  line([at(-1, 0.02, knee + 0.012), at(1, 0.02, knee + 0.012)])
  line(...grain([x0 + 0.24, floor + 0.02], [x1 - 0.24, floor + 0.02], 0.09, 4), ...grain([x0 + 0.24, 0.12], [x1 - 0.24, 0.12], 0.1, 9))
  for (const side of [-1, 1]) {
    shape([at(side, 0, knee), at(side, w, knee), at(side, w, rim - 0.004), at(side, w - 0.016, rim), at(side, 0.014, rim), at(side, 0, rim - 0.014)])
    // The iron that holds the end board runs down round the knee of the trough.
    rod([at(side, -0.004, rim - 0.09), at(side, -0.004, knee - 0.002), at(side, slant - 0.002, low)], 0.024)
    line([at(side, 0.035, rim - 0.03), at(side, 0.035, knee + 0.02), at(side, slant + 0.03, low + 0.02)])
    rivets([[0.017, rim - 0.07], [0.017, floor + 0.09], [0.017, knee + 0.045], [0.1, knee - 0.068], [0.17, low + 0.045]].map(([d, y]) => at(side, d, y)))
  }
}
const SCALE = part((build) => {
  const { shape, disc, bore, rod, line, rivets } = build, { from, to, w } = THROW.bucket
  const x0 = EDGE + from - w - KNIFE.x, x1 = EDGE + to + w - KNIFE.x
  tub(build, x0, x1, bucketFloor - KNIFE.y)
  shape([[x0 + 0.1, -0.015], [-0.9, -0.055], [0, -0.075], [0.32, -0.055], [0.4, -0.02], [0.4, 0.035], [0.36, 0.055], [-0.7, 0.058], [x0 + 0.1, 0.045]])
  line(...grain([x0 + 0.2, 0.01], [-0.12, -0.005], 0.1, 3))
  for (const x of [-0.8, 0.22]) {
    shape(rect(x - 0.03, -0.074, x + 0.03, 0.07))
    line([[x - 0.03, -0.07], [x - 0.03, 0.066]], [[x + 0.03, -0.07], [x + 0.03, 0.066]])
    rivets([[x, 0.035], [x, -0.035]])
  }
  shape([[-0.075, -0.09], [0.075, -0.09], [0.075, 0.075], [-0.075, 0.075]])
  rivets([[-0.045, 0.045], [0.045, 0.045], [-0.045, -0.055], [0.045, -0.055]])
  for (const [x, y] of [ROD_AT, STONE_AT]) {
    disc(x, y, 0.034)
    bore(x, y, 0.016)
  }
  rod([[-0.66, 0.02], [-0.66, 0.06]], 0.03)
})
const WEIGHT = part(({ shape, rod, disc, bore, line, rivets }) => {
  rod([[0, 0], [0, -0.07]], 0.02)
  disc(0, -0.09, 0.036)
  bore(0, -0.09, 0.016)
  rod([[-0.13, -0.27], [0, -0.115], [0.13, -0.27]], 0.026)
  shape(stone(0, -0.41, 0.36, 0.4, 4))
  shape(rect(-0.185, -0.45, 0.185, -0.395))
  line([[-0.18, -0.395], [0.18, -0.395]], [[-0.18, -0.45], [0.18, -0.45]])
  line([[-0.07, -0.25], [-0.02, -0.34], [-0.06, -0.385]], [[0.04, -0.48], [0.09, -0.54]])
  rivets([[0, -0.423], [-0.12, -0.423], [0.12, -0.423]])
})
// The bearing in the far wall: an arm, its tie, and the stirrup in which the knife edge hangs.
const CONSOLE = part(({ shape, disc, bore, rod, line, rivets }) => {
  const { x, y } = KNIFE, arm = y + 0.56, wall = 86.49
  for (const [at, h] of [[arm, 0.1], [arm + 0.62, 0.085]]) {
    shape([[wall, at - h], [wall + 0.2, at - h], [wall + 0.2, at + h], [wall, at + h]])
    rivets([[wall + 0.03, at - h + 0.03], [wall + 0.03, at + h - 0.03]], 0.011)
  }
  shape([[x - 0.09, arm - 0.02], [wall + 0.02, arm - 0.045], [wall + 0.02, arm + 0.045], [x - 0.07, arm + 0.03]])
  line([[x - 0.04, arm], [wall - 0.01, arm]])
  rod([[x + 0.02, arm + 0.02], [wall + 0.02, arm + 0.62]], 0.028)
  disc(x, arm, 0.05)
  for (const side of [-1, 1]) rod([[x + side * 0.02, arm], [x + side * 0.06, arm - 0.1], [x + side * 0.06, y + 0.06], [x, y - 0.04]], 0.02)
  disc(x, y, 0.03)
  bore(x, y, 0.012)
})
const DIP = 0.04
// The tub settles under the box in half a second, and only then does the latch let go.
const settled = ({ caught: t }) => 1 - Math.exp(-9 * t) * (Math.cos(13 * t) + 0.69 * Math.sin(13 * t))
const tipping = (thrower) => (settled(thrower) * DIP) / (KNIFE.x - (EDGE + (THROW.bucket.from + THROW.bucket.to) / 2))
const onBeam = ([x, y], a) => [KNIFE.x + x * Math.cos(a) - y * Math.sin(a), KNIFE.y + x * Math.sin(a) + y * Math.cos(a)]

function drawScale(pen, { sim }) {
  const tilt = tipping(sim.thrower)
  pen.frame(...onBeam(STONE_AT, tilt), 0, () => stamp(pen, WEIGHT))
  stamp(pen, CONSOLE)
  pen.frame(KNIFE.x, KNIFE.y, tilt, () => stamp(pen, SCALE))
}

const HINGE = { x: BANK, y: TOP - THROW.bridge.h / 2 }
const SPAN = BANK - EDGE
const EYE = 4.9
const STRUTS = [[1.6, 0.3], [3, 0.42], [4.4, 0.3]]
// Drawn from the hinge outwards; the deck is the side with the lower y, it looks up when the bridge lies.
const BRIDGE = part(({ shape, disc, bore, rod, line, rivets }) => {
  const next = random(41)
  for (let x = 0.1; x < SPAN - 0.03;) {
    const w = Math.min(0.19 + next() * 0.1, SPAN - x), worn = next() * 0.006
    shape([[x, -0.1 + worn], [x + w - 0.012, -0.1 + next() * 0.006], [x + w - 0.012, -0.04], [x, -0.04]])
    line(arc(x + w / 2, -0.03, 0.035, -2.5, -0.7, 4))
    x += w
  }
  shape([[0.02, -0.05], [SPAN - 0.02, -0.05], [SPAN - 0.02, 0.05], [SPAN - 0.3, 0.05], [SPAN - 1, 0.1], [0.6, 0.1], [0.1, 0.06]])
  line([[0.1, -0.042], [SPAN - 0.05, -0.042]], ...grain([0.2, 0.03], [SPAN - 0.2, 0.02], 0.12, 5))
  // The rod under the beam keeps it from bending.
  for (const [x, y] of STRUTS) {
    shape([[x - 0.05, 0.07], [x + 0.05, 0.07], [x + 0.03, y], [x - 0.03, y]])
    shape(rect(x - 0.05, y - 0.01, x + 0.05, y + 0.035))
  }
  rod([[0.55, 0.06], ...STRUTS.map(([x, y]) => [x, y + 0.02]), [5.45, 0.06]], 0.028)
  for (const x of [0.62, ...STRUTS.map(([x]) => x), EYE, 5.4]) {
    shape(rect(x - 0.032, -0.108, x + 0.032, 0.115))
    line([[x - 0.032, -0.1], [x - 0.032, 0.11]], [[x + 0.032, -0.1], [x + 0.032, 0.11]])
    rivets([[x, -0.07], [x, 0.01], [x, 0.08]])
  }
  for (const [x, w] of [[0.36, 0.3], [SPAN - 0.15, 0.115]]) {
    line([[x - w, 0.042], [x + w, 0.042], [x + w, -0.02], [x - w, -0.02], [x - w, 0.042]])
    rivets([[x - w * 0.7, 0.011], [x, 0.011], [x + w * 0.7, 0.011]])
  }
  disc(0, 0, 0.1)
  disc(EYE, -0.135, 0.042)
  bore(EYE, -0.135, 0.02)
})

const PULLEY = { x: 87.15, y: 6.5, r: 0.22 }
const DRUM = { x: PULLEY.x, y: 4.3, r: 0.26, tip: 0.36, root: 0.318, teeth: 18 }
const LATCH = { x: 86.7, y: 3.98, rest: 1.466 }
const POST = hewn([PULLEY.x, 1.5], [PULLEY.x, 7], 0.15, 0.11, 4)
// Behind the drum: the arm of the latch and the rod that holds the post against the pull of the chain.
const STAYS = part(({ shape, disc, rod, line }) => {
  rod([[PULLEY.x, LATCH.y - 0.16], [LATCH.x + 0.1, LATCH.y - 0.1], [LATCH.x, LATCH.y]], 0.045)
  rod([[PULLEY.x, 6.22], [88.8, 1.9]], 0.022)
  const at = (t) => [PULLEY.x + (88.8 - PULLEY.x) * t, 6.22 + (1.9 - 6.22) * t]
  rod([at(0.66), at(0.72)], 0.06)
  line([at(0.665), at(0.715)])
  disc(...at(0.99), 0.05)
  shape(stone(88.84, 1.92, 0.34, 0.2, 9))
})
const FRAME = part(({ shape, disc, line, rivets }) => {
  const { x } = PULLEY
  shape(POST)
  line(...grain([x, 1.95], [x, 6.9], 0.12, 6))
  // A small roof keeps the rain off the wheel.
  shape([[x - 0.46, 6.85], [x, 7.06], [x + 0.46, 6.85], [x + 0.48, 6.9], [x, 7.12], [x - 0.48, 6.9]])
  shape([[x - 0.2, 6.96], [x + 0.2, 6.96], [x + 0.05, 6.8], [x - 0.05, 6.8]])
  shape(rect(x - 0.03, 6.9, x + 0.03, 7.17))
  line([[x - 0.44, 6.885], [x, 7.09], [x + 0.44, 6.885]])
  disc(x, PULLEY.y, 0.078)
  for (const [y, h] of [[2.02, 0.05], [3.86, 0.04], [4.74, 0.04], [6.2, 0.04]]) {
    shape(rect(x - 0.082, y - h, x + 0.082, y + h))
    line([[x - 0.08, y - h], [x + 0.08, y - h]], [[x - 0.08, y + h], [x + 0.08, y + h]])
    rivets([[x - 0.04, y], [x + 0.04, y]])
  }
  shape(rect(x - 0.075, DRUM.y - 0.1, x + 0.075, DRUM.y + 0.1))
  rivets([[x - 0.045, DRUM.y + 0.07], [x + 0.045, DRUM.y + 0.07], [x - 0.045, DRUM.y - 0.07], [x + 0.045, DRUM.y - 0.07]])
  // The squared end of the axle, where a crank fits.
  line(arc(x, DRUM.y, 0.032, 0.6, 0.6 + TAU, 4))
  for (const [dx, w, seed] of [[-0.16, 0.2, 3], [0.15, 0.24, 6]]) shape(stone(x + dx, 1.93, w, 0.16, seed))
})
// The drum is a cage of bars between two flanges; the teeth on the flange fall against the latch.
const CAGE = part(({ shape, hole, ring, rivets }) => {
  const { tip, root, teeth, r } = DRUM, step = TAU / teeth
  shape(Array.from({ length: teeth }, (_, i) => [polar(tip, i * step), polar(root, i * step + 0.03)]).flat())
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    hole([...arc(0, 0, 0.2, a + 0.12, a + TAU / 6 - 0.12, 5), ...arc(0, 0, 0.075, a + TAU / 6 - 0.3, a + 0.3, 3)])
  }
  ring(0, 0, r)
  ring(0, 0, 0.21)
  rivets(Array.from({ length: 12 }, (_, i) => polar(0.29, (i / 12) * TAU)))
})
// A latch that stands just past its balance: a small tug, and its iron ball throws it over to the other side.
const PAWL = part(({ shape, disc, rod, line, rivets }) => {
  shape([[-0.03, -0.032], [0.24, -0.026], [0.3, -0.05], [0.336, -0.085], [0.352, -0.03], [0.46, -0.018], [0.46, 0.018], [0.1, 0.03], [-0.03, 0.032]])
  rod([[0.1, 0.01], [0.1, 0.06]], 0.036)
  disc(0, 0, 0.044)
  disc(0.5, 0, 0.058)
  line([[0.05, 0], [0.44, 0]])
  rivets([[0, 0]], 0.014)
})
// Seconds since the latch let the drum go.
const released = ({ bridge }) => bridge / THROW.bridge.speed
function pawlTurn(thrower) {
  const t = released(thrower), tug = 0.17 * Math.max(0, Math.min(1, settled(thrower)))
  if (!t) return LATCH.rest + tug
  const fall = t / 0.36, over = 2.1
  if (fall < 1) return LATCH.rest + 0.17 + (over - 0.17) * fall ** 2
  return LATCH.rest + over - 0.3 * Math.exp(-(fall - 1) * 2.6) * Math.abs(Math.sin((fall - 1) * 4))
}
// The way of the chain from the ring on the bridge over the pulley, and its length up to there.
function chainWay(angle) {
  const c = Math.cos(angle), s = Math.sin(angle), up = 0.15, from = [HINGE.x + c * EYE + s * up, HINGE.y + s * EYE - c * up]
  const { free, contact } = tangent(from, PULLEY, 1)
  return { from, contact, length: free + PULLEY.r * contact }
}
const HAULED = chainWay(Math.PI / 2).length

function drawChain(pen, { from, contact }, slack) {
  const [to, ...round] = arc(PULLEY.x, PULLEY.y, PULLEY.r, contact, 0, 7), dx = to[0] - from[0], dy = to[1] - from[1]
  const sag = 0.02 + 0.0065 * dx * dx + slack
  const span = Array.from({ length: 15 }, (_, i) => [from[0] + (dx * i) / 14, from[1] + (dy * i) / 14 - 4 * sag * (i / 14) * (1 - i / 14)])
  pen.chain([...span, ...round, [DRUM.x + DRUM.r, DRUM.y]], 0, 0.085)
}
function drawFrame(pen, paid, thrower) {
  stamp(pen, STAYS)
  pen.frame(DRUM.x, DRUM.y, (177 / 180) * Math.PI + paid / DRUM.r, () => stamp(pen, CAGE))
  pen.wheel(PULLEY.x, PULLEY.y, PULLEY.r, paid / PULLEY.r, { spokes: 5, rim: 0.2, hub: 0.24 })
  stamp(pen, FRAME)
  pen.rim(POST, 0.014)
  pen.frame(LATCH.x, LATCH.y, pawlTurn(thrower), () => stamp(pen, PAWL))
}
// The rod runs from the beam of the scale up to the latch; its long eye lets the latch fall over freely.
const ROD_TOP = [LATCH.x - 0.02, LATCH.y + 0.12]
function drawRod(pen, thrower) {
  const from = onBeam(ROD_AT, tipping(thrower)), rest = onBeam(ROD_AT, 0), to = [ROD_TOP[0], ROD_TOP[1] + from[1] - rest[1]]
  pen.line([from, to], 0.018)
  const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
  for (const [a, b] of [[0.42, 0.45], [0.955, 1]]) pen.line([at(a), at(b)], 0.045)
}
// The shelf in the near wall on which the end of the bridge comes to rest.
const SHELF = part(({ shape, line, rivets }) => {
  const top = HINGE.y - 0.05
  shape(rect(EDGE - 0.3, top - 0.065, EDGE + 0.16, top))
  shape([[EDGE - 0.2, top - 0.5], [EDGE - 0.02, top - 0.46], [EDGE + 0.13, top - 0.05], [EDGE - 0.2, top - 0.05]])
  line([[EDGE - 0.02, top - 0.035], [EDGE + 0.14, top - 0.035]])
  rivets([[EDGE + 0.04, top - 0.12]])
})

function drawBridge(pen, stage) {
  const { sim: { thrower, bridgeBody }, poses } = stage, { x, y } = poses.get(bridgeBody)
  const angle = Math.atan2(y - HINGE.y, x - HINGE.x), way = chainWay(angle), landed = thrower.caught - 0.5 - 1 / THROW.bridge.speed
  drawFrame(pen, way.length - HAULED, thrower)
  drawRod(pen, thrower)
  pen.frame(HINGE.x, HINGE.y, angle, () => {
    stamp(pen, BRIDGE)
    pen.g.globalAlpha = Math.max(0, -Math.cos(angle))
    pen.edge([[0.1, -0.1], [SPAN, -0.1]], 0.016)
    pen.g.globalAlpha = 1
  })
  pen.disc(HINGE.x, HINGE.y, 0.1)
  pen.traceRing(HINGE.x, HINGE.y, 0.045)
  drawChain(pen, way, landed > 0 ? 0.05 + 0.07 * Math.exp(-3 * landed) * Math.cos(11 * landed) : 0)
}

// Chapter 5: the pipe that brings the box, the tub on its scale and the drawbridge.
export function drawThrower(pen, stage) {
  if (pen.sees(HOME - 4, HOME + 4)) drawPipe(pen, stage)
  if (!pen.sees(EDGE - 1, BANK + 3)) return
  stamp(pen, SHELF)
  drawScale(pen, stage)
  drawBridge(pen, stage)
}
