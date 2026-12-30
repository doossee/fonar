import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { throwBall, pickUp, canPickUp, jump, createWorld, HERO_MASS } from './physics.js'
import { STYLES, makeKit } from './styles.js'
import { HEROES, animate, phaseSpeed } from './heroes.js'
import { buildStage } from './stage.js'
import { CHAPTERS, enter, guess, tick, release, setSlopeFriction, setGravity, throwAround } from './chapter.js'
import { CARDS, SCENES, taskText, gravityName } from './panels.js'
import * as sound from './sound.js'

const $ = (id) => document.getElementById(id)
const STEP = 1 / 120
const FORCE_SCALE = 1 / 160
// The hero stands slightly turned to the camera, so that the face is visible.
const YAW = 0.65
const FADE_IN = 2.5
const ZOOM_TIME = 1.5
const CONTROLS = ['move', 'arrows', 'act', 'jump', 'frictionPanel', 'release', 'tiltPanel', 'gravityPanel', 'launchPanel']

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
renderer.shadowMap.enabled = true
const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200)
const controls = new OrbitControls(camera, renderer.domElement)
Object.assign(controls, { enablePan: false, minDistance: 4, maxDistance: 70, maxPolarAngle: 1.75, enableDamping: true })
camera.position.set(0, 3.4, 13)
controls.target.set(0, 1.1, 0)

const params = new URLSearchParams(location.search)
const style = STYLES[params.get('style')] ? params.get('style') : 'void'
const hero = HEROES[params.get('hero')] ? params.get('hero') : 'spark'
document.documentElement.dataset.style = style
const kit = makeKit(STYLES[style])
const stage = buildStage(kit)
const rig = HEROES[hero].build(kit)
const stand = new THREE.Group()
stage.heroLight.position.set(0.4, 1.3, 1.6)
stand.add(rig.root, stage.heroLight)
stage.land.add(stand)

let ch, chapter
let zoomLeft = 0
let phase = 0, moving = 0, slip = 0, turn = -YAW, time = 0, spin = 0
let before = { held: true, vy: 0 }
const held = new Set()

function showCard(scene) {
  const card = CARDS[scene]
  $('card').hidden = !card
  if (!card) return
  $('cardTitle').textContent = card.title
  $('cardFormula').textContent = card.formula ?? ''
  $('cardNote').textContent = card.note ?? ''
  const options = card.guesses
    ? Object.entries(card.guesses).map(([key, text]) => [text, () => go(guess(ch, key))])
    : Object.entries(card.next).map(([scene, text]) => [text, () => go(enter(scene, ch))])
  $('cardButtons').replaceChildren(...options.map(([text, onclick]) =>
    Object.assign(document.createElement('button'), { textContent: text, onclick })))
}
function go(next) {
  ch = next
  const { scene, world } = ch
  before = { held: world.ball.held, vy: 0, heroY: 0 }
  zoomLeft = ZOOM_TIME
  chapter = Object.keys(CHAPTERS).find((key) => CHAPTERS[key].first === scene) ?? chapter
  history.replaceState(null, '', `#${chapter}`)
  for (const b of $('chapters').children) b.setAttribute('aria-pressed', String(b.dataset.key === chapter))
  stage.tilt(world.angle)
  stage.flat.visible = !world.planet
  stage.planet.visible = !!world.planet
  if (scene === 'orbit' || !world.planet) stage.trail.userData.clear()
  for (const id of CONTROLS) $(id).hidden = !SCENES[scene].show?.includes(id)
  $('mu').value = world.mu
  $('tilt').value = 0
  $('gravity').value = world.g
  showValues()
  showCard(scene)
  if (CARDS[scene] && scene !== 'predictDrop') sound.chime()
}
function showValues() {
  $('muValue').textContent = Number($('mu').value).toFixed(2).replace('.', ',')
  $('tiltValue').textContent = `${$('tilt').value}°`
  $('gravityValue').textContent = gravityName(Number($('gravity').value))
  $('speedValue').textContent = `${Number($('throwSpeed').value).toFixed(1).replace('.', ',')} м/с`
}
function restart() {
  if (ch.scene === 'free' || ch.scene === 'freeG') {
    const { mu, angle, g } = ch.world
    ch.world = createWorld(mu, { angle, g })
  } else go({ ...enter(ch.scene), guess: ch.guess })
}
const act = () => { if (!throwBall(ch.world)) pickUp(ch.world) }

$('mu').oninput = () => {
  const mu = Number($('mu').value)
  if (ch.scene === 'slope') setSlopeFriction(ch, mu)
  else ch.world.mu = mu
  showValues()
}
$('tilt').oninput = () => {
  ch.world.angle = (Number($('tilt').value) * Math.PI) / 180
  stage.tilt(ch.world.angle)
  showValues()
}
$('gravity').oninput = () => {
  const g = Number($('gravity').value)
  if (ch.scene === 'findG') setGravity(ch, g)
  else ch.world.g = g
  showValues()
}
$('throwSpeed').oninput = showValues
$('launch').onclick = () => {
  throwAround(ch, Number($('throwSpeed').value))
  ch.result = null
  stage.trail.userData.clear()
  sound.whoosh()
}
$('jump').onclick = () => {
  if (ch.scene === 'findG' && ch.result) setGravity(ch, ch.world.g)
  if (jump(ch.world)) sound.leap()
}
$('release').onclick = () => release(ch)
$('act').onclick = act
$('restart').onclick = restart
$('chapters').append(...Object.entries(CHAPTERS).map(([key, { name, first }]) => {
  const b = Object.assign(document.createElement('button'), { textContent: name, onclick: () => go(enter(first)) })
  b.dataset.key = key
  return b
}))
$('sound').onclick = () => { $('sound').textContent = sound.toggle() ? 'Звук выключен' : 'Звук включён' }
const hold = (id, dir) => {
  $(id).onpointerdown = (e) => { e.currentTarget.setPointerCapture(e.pointerId); held.add(dir) }
  $(id).onpointerup = $(id).onpointercancel = () => held.delete(dir)
}
hold('left', -1)
hold('right', 1)
addEventListener('pointerdown', sound.unlock)
addEventListener('keydown', sound.unlock)

const KEYS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }
addEventListener('click', (e) => { if (e.detail) e.target.closest('button')?.blur() })
addEventListener('keydown', (e) => {
  const focus = document.activeElement?.tagName
  const { primary, show = [] } = SCENES[ch.scene]
  if (e.code in KEYS && focus !== 'INPUT') held.add(KEYS[e.code])
  else if (e.code === 'Space' && focus !== 'BUTTON') { if (!e.repeat && primary) $(primary).click() }
  else if ((e.code === 'ArrowUp' || e.code === 'KeyW') && focus !== 'INPUT' && show.includes('jump')) { if (!e.repeat) $('jump').click() }
  else return
  e.preventDefault()
})
addEventListener('pointerup', (e) => { if (e.target.tagName === 'INPUT') e.target.blur() })
addEventListener('keyup', (e) => { if (e.code in KEYS) held.delete(KEYS[e.code]) })
addEventListener('blur', () => held.clear())

function resize() {
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.fov = innerWidth < 700 ? 58 : 38
  camera.updateProjectionMatrix()
}
addEventListener('resize', resize)

const point = new THREE.Vector3()
function label(el, visible, x, y, text) {
  el.hidden = !visible
  if (!visible) return
  stage.land.localToWorld(point.set(x, y, 0.8)).project(camera)
  const left = Math.min(innerWidth - 60, Math.max(60, ((point.x + 1) / 2) * innerWidth))
  el.style.transform = `translate(${left}px, ${((1 - point.y) / 2) * innerHeight}px) translate(-50%, -50%)`
  el.textContent = text
}
const near = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt))

function follow(dt) {
  const { hero: h, angle } = ch.world
  const view = SCENES[ch.scene]
  const lead = innerWidth < 700 ? Math.min(1, view.lead) : view.lead
  const rise = h.y * (h.y < 0 ? 0.4 : view.rise)
  const x = near(controls.target.x, h.x * Math.cos(angle) + lead, 4, dt)
  const y = near(controls.target.y, view.height + h.x * Math.sin(angle) + rise, 4, dt)
  camera.position.x += x - controls.target.x
  camera.position.y += y - controls.target.y
  controls.target.set(x, y, 0)
  if (zoomLeft > 0) {
    zoomLeft -= dt
    const offset = camera.position.clone().sub(controls.target)
    camera.position.copy(controls.target).add(offset.setLength(near(offset.length(), view.distance, 5, dt)))
  }
  controls.update()
}
function drawHero(dt) {
  const { hero: h, ball: b, frozen, angle } = ch.world
  const foot = frozen || h.y > 0 ? 0 : h.foot
  if (before.heroY > 0 && h.y === 0) sound.footstep()
  before.heroY = h.y
  const slipping = foot !== 0 && Math.abs(foot - h.v) > 1
  const sliding = ch.scene === 'slope' && !frozen && h.v !== 0
  moving = near(moving, foot ? 1 : 0, 12, dt)
  slip = near(slip, slipping || sliding || h.y < 0 ? 1 : 0, 8, dt)
  const stride = Math.floor(phase / Math.PI)
  phase += phaseSpeed(rig, foot) * dt
  if (Math.floor(phase / Math.PI) !== stride && h.y >= 0) (slipping ? sound.slide : sound.footstep)()
  turn = near(turn, h.face < 0 ? YAW - Math.PI : -YAW, 12, dt)
  stand.position.set(h.x, h.y, 0)
  stand.rotation.z = -angle * 0.75
  rig.root.rotation.y = turn
  animate(rig, { phase, moving, slip, holding: b.held, time })
}
function drawBall(dt) {
  const { hero: h, ball: b, frozen, hasBall, planet, result } = ch.world
  if (planet && !b.held && !frozen && !result) stage.trail.userData.push(b.x, b.y)
  if (!frozen) spin -= (b.v / 0.28) * dt
  if (b.held) {
    const { reach, drop } = rig.hold
    stage.ball.position.set(h.x + reach * Math.cos(turn), b.y - drop, -reach * Math.sin(turn))
  } else stage.ball.position.set(b.x, b.y, 0)
  stage.ball.visible = hasBall
  stage.ball.rotation.z = spin
  if (before.held && !b.held && !planet) sound.whoosh()
  if (!planet && !b.held && before.vy < -0.6 && b.vy > 0) sound.bounce(b.vy)
  before.held = b.held
  before.vy = b.vy
}
function drawDrops() {
  const { drops, g } = ch.world
  stage.hoop.visible = ['jump', 'predictG', 'findG', 'gLaw'].includes(ch.scene)
  stage.drops.forEach((ball, i) => {
    const d = drops[i]
    const arrow = stage.weightArrows[i]
    ball.visible = arrow.visible = !!d
    label($(`drop${i}`), !!d, d?.x, d && d.y + d.radius + 0.45, d && `${String(d.mass).replace('.', ',')} кг`)
    if (!d) return
    if (d.y === d.radius && ball.position.y > d.radius) sound.bounce(4)
    ball.position.set(d.x, d.y, 0)
    ball.scale.setScalar(d.radius)
    arrow.userData.set(d.x, d.y, d.radius + 0.1, d.y > d.radius ? d.mass * g * FORCE_SCALE * 2.5 : 0)
  })
}
function drawForces() {
  const { hero: h, mu, angle, g, hasBall } = ch.world
  const onGround = h.y >= 0
  const onSlope = ch.scene === 'slope' || ch.scene === 'slopeLaw'
  const push = h.friction * FORCE_SCALE
  const pull = -HERO_MASS * g * Math.sin(angle) * FORCE_SCALE
  stage.roughness.scale.y = Math.max(0.0001, mu * 0.08)
  stage.goal.visible = chapter === 'friction' && hasBall
  stage.goal.scale.setScalar(ch.world.reached ? 1.08 + Math.sin(time * 6) * 0.05 : 1)
  stage.speedArrow.userData.set(h.x, 2.45, 0, onGround ? h.v * 0.5 : 0)
  stage.frictionArrow.userData.set(h.x, 0.1, 0.8, onGround ? push : 0)
  stage.pullArrow.userData.set(h.x, 0.1, 0.8, onSlope && onGround ? pull : 0)
  label($('speed'), stage.speedArrow.visible, h.x + h.v * 0.25, 2.8, `${Math.abs(h.v).toFixed(1).replace('.', ',')} м/с`)
  label($('friction'), stage.frictionArrow.visible, h.x + push + Math.sign(push) * 0.8, 0.12, 'трение')
  label($('pull'), stage.pullArrow.visible, h.x + pull - 1.1, 0.12, 'тянет вниз')
}
function drawText() {
  const { ball: b, hasBall } = ch.world
  $('act').textContent = b.held || !hasBall ? 'Бросить мяч' : 'Поднять мяч'
  $('act').disabled = !b.held && !canPickUp(ch.world)
  const text = taskText(ch)
  if ($('task').textContent !== text) $('task').textContent = text
}

let last = performance.now(), rest = 0
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  time += dt
  rest += dt * (SCENES[ch.scene].slow ?? 1)
  const canWalk = SCENES[ch.scene].show?.includes('arrows')
  const input = canWalk ? Math.sign([...held].reduce((a, d) => a + d, 0)) : 0
  for (; rest >= STEP; rest -= STEP) {
    const next = tick(ch, input, STEP)
    if (next !== ch) go(next)
  }
  stage.dim(Math.min(1, time / FADE_IN))
  drawHero(dt)
  drawBall(dt)
  follow(dt)
  drawDrops()
  drawForces()
  drawText()
  renderer.render(stage.scene, camera)
})
resize()
go(enter((CHAPTERS[location.hash.slice(1)] ?? CHAPTERS.friction).first))
