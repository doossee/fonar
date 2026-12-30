import { DT } from './units.js'
import { BRIDGE, CHECKPOINTS, END_X, PLAYER } from './world.js'
import { startSim, stepSim, nearest, spot, dispose } from './sim.js'
import { barGap, groundEnds, roomAhead } from './touch.js'
import { createBackdrop } from './look/backdrop.js'
import { HORIZON } from './look/hollow.js'
import { casters, drawForeground, drawScenery } from './look/scenery.js'
import { createPen, LIGHT } from './look/parts.js'
import { createLamp } from './look/light.js'
import { stepWater } from './look/water.js'
import { createChild, moveChild, reachFor, drawChild, drawLanternBody, flameAt } from './look/child.js'
import { drawBreath } from './look/breath.js'
import { footing } from './look/footing.js'
import { createChalk } from './look/chalk.js'
import { drawLens } from './look/lens.js'
import { callsLantern, drawKeys, drawThread } from './look/hints.js'
import { cartGrip } from './look/rails.js'
import { liftGrip } from './look/slope.js'
import { crankGrip } from './look/swing.js'
import { beltGrip, handGrip, leavesAt } from './look/wheel.js'
import { leverGrip } from './look/drum.js'
import { createFx } from './look/fx.js'
import { createLife } from './look/life.js'
import { CART } from './cart.js'
import { SLOPE } from './slope.js'
import { seat as seatOf } from './swing.js'
import { createJournal, LIKE } from './journal.js'
import { bookmark, keep } from './bookmark.js'
import { bindThumbs } from './thumbs.js'
import { createCamera, WIDE } from './camera.js'
import { createEcho } from './echo.js'
import * as audio from './audio.js'

const VIEW_HEIGHT = 7.6, VIEW_MIN_WIDTH = 8.5
// The height of the band with the buttons for the thumbs, in pixels.
const THUMBS = 78
const FEET = PLAYER.half + PLAYER.radius
const canvas = document.getElementById('view'), g = canvas.getContext('2d')
const pen = createPen(g), chalk = createChalk(g), lamp = createLamp(), backdrop = createBackdrop()
const fx = createFx(), life = createLife(), echo = createEcho(fx, audio), camera = createCamera()
const touch = matchMedia('(pointer: coarse)').matches
const hud = document.getElementById('hud'), lanternButton = document.querySelector('[data-action=use]')

let sim, child, before, turned
let width = 0, height = 0, base = 1, view = { x: 0, y: 0, scale: 1 }, shot = null, plate = { right: 0, bottom: 0 }, heading = 0
let time = 0, dark = 1, stride = 0, wasGrounded = true, fallSpeed = 0, lens = true, glow = LIGHT.empty
const held = new Set()
const pressed = { jump: false, use: false }
const learned = { walk: false, jump: false, use: false, crank: false, cart: false, push: false, lift: false, belt: false, hand: false, bucket: false,
  pole: false, climb: false, slide: false, weights: false, stamp: false,
}
const journal = createJournal({ replay: (area) => begin(area), toggleLens: () => { lens = !lens; return lens } })

const pose = (body) => ({ ...body.translation(), angle: body.rotation() })
const bodies = () => [
  sim.player, sim.lever, sim.seatBody, sim.drumBody, sim.ownBody, sim.otherBody, sim.bridgeBody, sim.liftBody, sim.cartBody, ...sim.things.map((t) => t.body),
]
// The angle at which the hero is carried round, 0 for whoever stands on their own feet.
const turnOf = ({ ownFrame }) => ownFrame?.angle ?? 0
const remember = () => {
  before = new Map(bodies().map((b) => [b, pose(b)]))
  turned = turnOf(sim)
}

function begin(checkpoint) {
  if (sim) dispose(sim)
  sim = Object.assign(startSim(checkpoint), { bridgeSag: 0, plateSag: 0 })
  const p = sim.player.translation()
  child = createChild(p.x, p.y)
  dark = 1
  keep(checkpoint)
  journal.enter(checkpoint)
  measurePlate()
  camera.begin(sim, { width, base, heading })
  life.begin()
  echo.begin()
  remember()
}

// After a fall or a crash the machines stay as the player has set them, so that the next try can be a better one.
function retry() {
  const { swing, lift, cart, wheel, star, drum, things } = sim, set = ['foot', 'shoe'].map((id) => [id, things.find((t) => t.id === id).body.translation()])
  begin(sim.checkpoint)
  Object.assign(sim.swing, swing)
  sim.seatBody.setTranslation(seatOf(sim.swing), true)
  for (const [id, place] of set) sim.things.find((t) => t.id === id).body.setTranslation(place, true)
  sim.lift.last = lift.hit > SLOPE.softHit ? { foot: lift.foot, hit: lift.hit } : lift.last
  sim.cart.last = cart.last
  Object.assign(sim.wheel, { choice: wheel.choice, pulley: wheel.pulley, set: wheel.set, hand: wheel.hand, last: wheel.last })
  Object.assign(sim.star, { last: star.last, way: star.way, known: star.known })
  Object.assign(sim.drum, { count: drum.count, set: drum.set, last: drum.last, marks: drum.marks })
}

const KEYS = {
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', ...Object.fromEntries(LIKE.E.map((code) => [code, 'use'])),
}
function press(action) {
  audio.unlock()
  if (sim?.finished) return
  if (action === 'jump' || action === 'use') pressed[action] = true
  else held.add(action)
}
addEventListener('keydown', (e) => {
  if (!e.repeat && journal.key(e.code)) return
  // An arrow that is held since before the start, or while a page is being closed, works right after it.
  if (['left', 'right'].includes(KEYS[e.code])) held.add(KEYS[e.code])
  // In the notebook and on a button the keys belong to the page.
  if (journal.reading() || (e.code === 'Space' && e.target.closest?.('button'))) return
  if (e.code === 'KeyR' && sim && !e.repeat) begin(sim.finished ? 0 : sim.checkpoint)
  if (!KEYS[e.code]) return
  e.preventDefault()
  if (!e.repeat) press(KEYS[e.code])
})
addEventListener('keyup', (e) => held.delete(KEYS[e.code]))
addEventListener('blur', () => held.clear())
addEventListener('touchend', audio.unlock)
bindThumbs({ press, release: (action) => held.delete(action) })
function resize() {
  // A frame that is folded away has no size. The last one stays, or the camera would lose its place for good.
  if (!innerWidth || !innerHeight) return
  const ratio = Math.min(devicePixelRatio, 2)
  width = innerWidth
  height = innerHeight
  canvas.width = width * ratio
  canvas.height = height * ratio
  g.setTransform(ratio, 0, 0, ratio, 0, 0)
  base = Math.min(height / VIEW_HEIGHT, width / VIEW_MIN_WIDTH)
}
addEventListener('resize', resize)
// Where the plate with the task and the hint ends, and how far its title and its buttons reach.
function measurePlate() {
  const title = document.createRange()
  title.selectNodeContents(document.getElementById('task'))
  plate = hud.getBoundingClientRect()
  heading = Math.max(title.getBoundingClientRect().right, document.getElementById('book').getBoundingClientRect().right)
}
new ResizeObserver(measurePlate).observe(hud)

function readInput() {
  const dir = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
  const input = { dir: sim.finished ? 0 : dir, jump: pressed.jump, use: pressed.use }
  pressed.jump = pressed.use = false
  return input
}
// Where the hands meet the thing that is being pushed, seen from the hero.
function pushPoint() {
  if (sim.hands?.held || sim.wagons.state === 'push') return { gap: barGap(sim) + 0.04, y: 0 }
  if (!sim.pushed) return null
  const p = sim.player.translation(), q = sim.pushed.body.translation(), half = sim.pushed.size / 2
  const y = Math.max(-0.2, Math.min(0.12, q.y + half * 0.6 - p.y))
  const face = sim.pushed.shape === 'ball' ? Math.sqrt(Math.max(0, half ** 2 - (p.y + y - q.y) ** 2)) : half
  return { gap: Math.abs(q.x - p.x) - face, y }
}
// Where a property sits in a thing that is at a point: the grip of a box is in the claws under it.
const seat = ({ shape, size }, { x, y }, kind) => ({ x, y: kind === 'grip' && shape === 'box' ? y - size * 0.42 : y })
// A property flows between the lantern and the thing, and the hero reaches out for it.
function exchange(event) {
  const thing = nearest(sim)
  if (!thing) return
  const taken = event === 'take', kind = taken ? sim.lantern.kind : thing.gifts.at(-1).kind
  const { x, y } = seat(thing, spot(sim, thing), kind), color = LIGHT[kind]
  reachFor(child, { x, y })
  fx.flow(taken ? { x, y } : child.lantern, taken ? child.lantern : { x, y }, color)
}
// Where the handles of the machines are.
const GRIPS = {
  crank: () => crankGrip(sim), cart: () => cartGrip(sim), lift: () => liftGrip(sim), belt: () => beltGrip(sim), hand: () => handGrip(sim),
  weights: () => leverGrip(sim),
}
function reactTo(event) {
  audio.play(event)
  echo.react(sim, event)
  if (event in learned) learned[event] = true
  if (event === 'passed') {
    keep(sim.checkpoint)
    journal.passed(sim)
  }
  // Whoever has come to the end begins anew the next time.
  if (event === 'home') keep(0)
  if (event in GRIPS) reachFor(child, GRIPS[event](), GRIPS[event])
  if (event === 'take' || event === 'give') {
    learned.use = true
    exchange(event)
  }
}
// Returns the speed with which the hero has just come down, or 0.
function moveHero(input) {
  const p = sim.player.translation(), v = sim.player.linvel(), target = nearest(sim)
  const landed = sim.grounded && !wasGrounded && !sim.carried ? Math.abs(fallSpeed) : 0
  wasGrounded = sim.grounded
  fallSpeed = v.y
  if (landed > 1) {
    audio.play('land', Math.min(1, landed / 9))
    fx.puff(p.x, p.y - FEET, Math.round(landed * 2), landed * 0.35)
    fx.scatter(p.x, p.y - FEET, Math.round(leavesAt(p.x, p.y - FEET) * landed * 45), landed * 0.45)
  }
  moveChild(child, {
    p, v, landed, face: sim.face, grounded: sim.grounded, slope: sim.slope, push: pushPoint(), over: sim.over,
    carrier: sim.grounded ? sim.groundBody?.linvel().x || sim.frame : 0,
    slipping: sim.grounded && input.dir !== 0 && sim.groundThing?.grip === 0,
    look: target && spot(sim, target), dir: input.dir, room: roomAhead(sim, 0.7), ends: groundEnds(sim), time, frame: sim.ownFrame,
  }, DT)
  const step = Math.floor(child.phase * 2)
  if (step !== stride && sim.grounded && child.moving > 0.5) {
    audio.play('step')
    fx.puff(p.x - sim.face * 0.1, p.y - FEET, 1, 0.3)
  }
  stride = step
  return landed
}
// The planks of the bridge sag under the hero, the plate sinks when its load is enough.
function giveWay() {
  const { x } = sim.player.translation(), onBridge = sim.bridge && sim.grounded && x > BRIDGE.x0 && x < BRIDGE.x1, step = 0.8 * DT
  sim.bridgeSag += ((onBridge ? 0.06 : 0) - sim.bridgeSag) * 0.12
  sim.plateSag += Math.max(-step, Math.min(step, (sim.pressed ? 0.05 : 0) - sim.plateSag))
}
// These sounds frighten the birds.
const LOUD = new Set(['break', 'plate', 'bell', 'stop', 'died', 'hook', 'floor', 'boom'])
function advance() {
  const input = readInput()
  remember()
  stepSim(sim, input)
  if (input.dir) learned.walk = true
  for (const event of sim.events) reactTo(event)
  journal.step(sim, DT)
  const landed = moveHero(input), v = sim.player.linvel()
  giveWay()
  echo.step(sim)
  fx.step(DT)
  stepWater(DT)
  const loud = landed > 5 || sim.events.some((event) => LOUD.has(event))
  const trolley = { x: CART.x + sim.cart.s, y: CART.railY, v: sim.cart.v }
  const flown = life.step(DT, { hero: sim.player.translation(), lantern: child.lantern, speed: Math.hypot(v.x, v.y), loud, trolley })
  if (flown) audio.play('wings')
  if (sim.reset) retry()
}

// Where everything is between two steps of the physics, together with the ground that gives way under it, and by how many
// seconds that is behind the last step.
function between(alpha) {
  const mix = (a, b) => a + (b - a) * alpha
  const poses = new Map(bodies().map((b) => {
    const to = pose(b), from = before.get(b) ?? to
    return [b, { x: mix(from.x, to.x), y: mix(from.y, to.y), angle: to.angle }]
  }))
  const p = poses.get(sim.player), sunk = footing(sim, p.x, p.y - FEET, p.x)
  p.y += sunk
  p.x += mix(...child.aside)
  // A turn is counted from zero again after a whole one, so it is mixed the short way round.
  const turn = turnOf(sim) - turned
  if (sim.ownFrame) Object.assign(p, { angle: turned + Math.atan2(Math.sin(turn), Math.cos(turn)) * alpha, part: alpha })
  for (const { body, size } of sim.things) {
    const at = poses.get(body)
    at.y += footing(sim, at.x, at.y - size / 2, p.x)
  }
  return { poses, p, sunk, late: (1 - alpha) * DT }
}
// The lantern between two steps of the physics: its place, colour and strength.
function lanternNow(p) {
  const target = LIGHT[sim.lantern?.kind ?? 'empty']
  glow = glow.map((c, i) => c + (target[i] - c) * 0.12)
  const flicker = 1 + Math.sin(time * 9) * 0.02 + Math.sin(time * 23) * 0.015
  return {
    ...flameAt(child, p),
    color: glow.map(Math.round), radius: (sim.lantern ? 2.6 : 1.9) * flicker,
  }
}
// Draws in the metres of the world.
function inWorld(paint) {
  g.save()
  g.translate(width / 2, height * HORIZON)
  g.scale(view.scale, -view.scale)
  g.translate(-view.x, -view.y)
  paint()
  g.restore()
}
function drawWorld({ poses, p, sunk, late }, near) {
  const light = lanternNow(p), stage = { sim, poses, near, time, late, walker: { x: p.x, y: p.y - FEET } }
  pen.begin({ ...light, reach: light.radius }, view)
  lamp.set(light, { ...light, power: 1, swing: p.angle + child.swing, solid: casters(stage), thin: [] })
  lamp.draw(g, 0.9)
  drawBreath(pen, child.breath)
  drawScenery(pen, stage)
  // The feet of the hero stand where the physics has them, so the whole figure is moved and not only its middle.
  pen.frame(0, sunk, 0, () => {
    const body = { ...p, y: p.y - sunk }
    drawLanternBody(pen, child, body)
    drawChild(pen, child, body)
  })
  drawForeground(pen, stage)
  life.draw(pen, light)
  fx.draw(pen, view, time)
  lamp.draw(g, 0.3)
  const kind = near && (sim.lantern?.kind ?? near.gifts.at(-1)?.kind)
  if (kind) drawThread(g, light, seat(near, near.body ? poses.get(near.body) : spot(sim, near), kind), LIGHT[kind], sim.lantern, time)
}
function draw(alpha, dt) {
  const now = between(alpha), { poses, p } = now, near = sim.over ? null : nearest(sim)
  const { x, y, zoom } = shot ?? camera.follow(sim, p, { width, base, heading }, dt)
  const scale = base * zoom, half = width / scale / 2, bottom = y - (height * (1 - HORIZON)) / scale
  // Below `low` the buttons for the thumbs lie in the corners, `hud` is the lower right corner of the plate with the task.
  view = {
    x, y, scale, wide: width / base > WIDE, left: x - half, right: x + half, bottom, low: touch ? bottom + THUMBS / scale : -Infinity,
    hud: { x: x - half + plate.right / scale, y: y + (height * HORIZON - plate.bottom) / scale },
  }
  backdrop.drawFar(g, width, height, view, base, time, Math.max(0, Math.min(1, (p.x - END_X + 10) / 10)))
  inWorld(() => drawWorld(now, near))
  backdrop.drawNear(g, width, height, view, scale, time, height * HORIZON + (y - p.y + FEET) * scale)
  inWorld(() => {
    chalk.begin()
    if (lens) drawLens(chalk, sim, poses, p, view)
    if (!touch) drawKeys(g, chalk, { sim, near, time, learned, raised: lens }, p)
  })
  if (touch) lanternButton.classList.toggle('calls', callsLantern({ sim, near, learned }))
  dark = sim.over ? Math.max(dark, Math.min(1, sim.overTime * 1.1)) : Math.max(0, dark - dt * 1.1)
  if (dark > 0) {
    g.fillStyle = `rgba(0,0,0,${dark})`
    g.fillRect(0, 0, width, height)
  }
  document.body.classList.toggle('finished', sim.finished)
}

let last = performance.now(), rest = 0, frozen = false
function frame(now) {
  requestAnimationFrame(frame)
  if (frozen) return
  // The first time that the browser hands over can lie before the start of the game.
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000))
  last = now
  time += dt
  // The world stands still while a page is being read, so nothing in it sounds.
  if (journal.reading()) echo.hush()
  else rest += dt
  for (; rest >= DT; rest -= DT) advance()
  draw(rest / DT, dt)
}
// The letters are drawn on the canvas too, so they have to be there before the first picture; without a network it begins anyway.
async function loadLetters() {
  const fonts = ['500 20px Piazzolla', '700 20px Piazzolla', '800 20px Piazzolla', '700 20px Caveat'].map((font) => document.fonts.load(font, 'Яя0−×√≈²'))
  await Promise.race([Promise.allSettled(fonts), new Promise((go) => setTimeout(go, 3000))])
  document.fonts.addEventListener('loadingdone', chalk.clear)
}
document.getElementById('again').onclick = () => begin(0)
audio.prepare()
// The keys work before the first picture, so the notebook and the hints have to know the place by then.
journal.enter(bookmark())
await loadLetters()
// A page that is opened out of sight can be without a size at first.
while (!innerWidth || !innerHeight) await new Promise((go) => addEventListener('resize', go, { once: true }))
resize()
begin(bookmark())
frame(performance.now())
document.body.classList.remove('waiting')
// For tests: time moved by hand, and a camera that can be put anywhere.
if (import.meta.env.DEV) window.game = {
  get sim() { return sim },
  get child() { return child },
  fx,
  // An area goes by its number or its name.
  begin: (area) => begin(typeof area === 'string' ? CHECKPOINTS.findIndex(({ id }) => id === area) : area),
  freeze(on) { frozen = on },
  tick(steps = 1) {
    for (let i = 0; i < steps && !journal.reading(); i++) advance()
    time += steps * DT
    draw(1, steps * DT)
  },
  shoot(x, y, zoom = 1) { shot = x === undefined ? null : { x, y, zoom } },
  toScreen: (x, y) => ({ x: width / 2 + (x - view.x) * view.scale, y: height * HORIZON - (y - view.y) * view.scale, scale: view.scale }),
}
