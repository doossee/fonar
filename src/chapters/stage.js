import * as THREE from 'three'
import { WORLD_HALF, GOAL_X, BALL_RADIUS } from './physics.js'
import { PLANET_RADIUS } from './planet.js'
import { HOOP_HEIGHT } from './chapter.js'

const DEPTH = 5
const TRAIL_POINTS = 4000

function tree(kit) {
  const g = new THREE.Group()
  const trunk = kit.mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.5, 12), kit.style.shadows ? '#8a6a52' : kit.style.prop)
  trunk.position.y = 0.75
  g.add(trunk)
  for (const [x, y, z, r] of [[0, 2, 0, 0.75], [0.55, 1.65, 0.15, 0.48], [-0.5, 1.7, -0.1, 0.5]]) {
    const crown = kit.mesh(new THREE.SphereGeometry(r, 24, 18), kit.style.prop)
    crown.position.set(x, y, z)
    g.add(crown)
  }
  return g
}
function crate(kit, size) {
  const geometry = new THREE.BoxGeometry(size, size, size)
  const m = kit.edges(geometry, kit.mesh(geometry, kit.style.shadows ? '#d9a877' : kit.style.prop, { line: false }))
  m.position.y = size / 2
  return m
}
function stars() {
  const p = []
  for (let i = 0; i < 700; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(45 + Math.random() * 30)
    p.push(v.x, v.y, v.z)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  return new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 1.6, sizeAttenuation: false }))
}
// The bumps are the roughness of the ground: their height follows the friction slider.
function bumps(kit) {
  const count = 1500
  const bump = new THREE.SphereGeometry(0.07, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1 / 0.07, 1)
  const m = new THREE.InstancedMesh(bump, new THREE.MeshStandardMaterial({
    color: kit.style.shadows ? '#cfc8b6' : kit.style.grid ? '#7fa6e8' : '#8d8d96', roughness: 1,
  }), count)
  const t = new THREE.Matrix4()
  for (let i = 0; i < count; i++) {
    t.makeScale(1, 0.6 + Math.random() * 0.8, 1)
    t.setPosition((Math.random() * 2 - 1) * (WORLD_HALF - 0.1), 0, (Math.random() - 0.5) * (DEPTH - 0.2))
    m.setMatrixAt(i, t)
  }
  return m
}
export function arrow(color) {
  const g = new THREE.Group()
  const material = new THREE.MeshBasicMaterial({ color })
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 10).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), material)
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.24, 16).rotateZ(-Math.PI / 2), material)
  g.add(shaft, tip)
  g.userData.set = (x, y, z, length) => {
    g.visible = Math.abs(length) > 0.06
    g.position.set(x, y, z)
    g.rotation.y = length < 0 ? Math.PI : 0
    shaft.scale.x = Math.abs(length)
    tip.position.x = Math.abs(length)
  }
  return g
}

function buildPlanet(kit) {
  const planet = new THREE.Group()
  planet.position.y = -PLANET_RADIUS
  planet.add(kit.mesh(new THREE.SphereGeometry(PLANET_RADIUS, 72, 48), kit.style.ground, { glow: 0.05 }))
  for (const [turn, lean] of [[0.9, -0.5], [2.3, 0.35], [3.5, -0.3], [5.1, 0.45]]) {
    const arm = new THREE.Group()
    const grown = tree(kit)
    grown.position.y = PLANET_RADIUS - 0.05
    grown.scale.setScalar(0.7)
    arm.rotation.set(lean, 0, turn)
    arm.add(grown)
    planet.add(arm)
  }
  return planet
}
function buildTrail(color) {
  const geometry = new THREE.BufferGeometry()
  const positions = new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 3), 3)
  geometry.setAttribute('position', positions)
  geometry.setDrawRange(0, 0)
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color }))
  line.frustumCulled = false
  let count = 0
  line.userData.clear = () => geometry.setDrawRange(0, (count = 0))
  line.userData.push = (x, y) => {
    if (count === TRAIL_POINTS) return
    positions.setXYZ(count++, x, y, 0)
    positions.needsUpdate = true
    geometry.setDrawRange(0, count)
  }
  return line
}

export function buildStage(kit) {
  const { style } = kit
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(style.bg)
  const sky = new THREE.HemisphereLight('#ffffff', style.shadows ? '#a9c4c2' : '#555566', style.sky)
  const sun = new THREE.DirectionalLight('#fff4e0', style.sun)
  sun.position.set(-6, 11, 8)
  sun.castShadow = !!style.shadows
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 10, bottom: -10 })
  sun.shadow.normalBias = 0.03
  const heroLight = new THREE.PointLight('#ffcf5a', style.heroLight, 14)
  const lights = [sky, sun, heroLight].map((light) => ({ light, full: light.intensity }))
  const land = new THREE.Group()
  const flat = new THREE.Group()
  const planet = buildPlanet(kit)
  land.add(flat, planet)
  scene.add(sky, sun, land)

  const slab = new THREE.BoxGeometry(WORLD_HALF * 2, 0.7, DEPTH)
  const ground = kit.edges(slab, kit.mesh(slab, style.ground, { line: false, glow: style.grid ? 0.4 : 0.05 }))
  ground.position.y = -0.35
  const roughness = bumps(kit)
  flat.add(ground, roughness)

  const upright = []
  const put = (o, x, z) => {
    const stand = new THREE.Group()
    stand.position.set(x, 0, z)
    stand.add(o)
    flat.add(stand)
    upright.push(stand)
  }
  put(tree(kit), -5.5, -1.7)
  put(crate(kit, 0.9), 4, -1.7)
  put(crate(kit, 0.55), 5, -1.5)

  const ball = kit.mesh(new THREE.SphereGeometry(BALL_RADIUS, 28, 20), style.ball)
  const goal = kit.mesh(new THREE.TorusGeometry(1.25, 0.05, 12, 64).rotateY(Math.PI / 2), style.goal)
  goal.position.set(GOAL_X, 1.25, 0)
  const hoop = kit.mesh(new THREE.TorusGeometry(1.1, 0.05, 12, 64).rotateX(Math.PI / 2), style.goal)
  hoop.position.y = HOOP_HEIGHT + 0.8
  const drops = ['#77777f', style.ball].map((color) => kit.mesh(new THREE.SphereGeometry(1, 32, 24), color))
  const trail = buildTrail('#ffc93c')
  land.add(ball, trail)
  flat.add(goal, hoop, ...drops)

  if (style.grid) {
    const grid = new THREE.GridHelper(120, 120, '#4f7fd0', '#2b5cb0')
    grid.rotation.x = Math.PI / 2
    grid.position.z = -8
    scene.add(grid)
  } else if (!style.shadows) scene.add(stars())

  const speedArrow = arrow(style.ink)
  const frictionArrow = arrow(style.shadows ? '#c8371f' : '#ff7ab8')
  const pullArrow = arrow(style.ink)
  land.add(speedArrow, frictionArrow, pullArrow)
  const weightArrows = drops.map(() => arrow('#ffc93c'))
  for (const a of weightArrows) a.rotation.z = -Math.PI / 2
  flat.add(...weightArrows)

  const tilt = (angle) => {
    land.rotation.z = angle
    for (const stand of upright) stand.rotation.z = -angle
  }
  const dim = (level) => lights.forEach(({ light, full }) => { light.intensity = full * level })
  return { scene, land, ball, goal, roughness, speedArrow, frictionArrow, pullArrow, heroLight, flat, planet, hoop, drops, weightArrows, trail, tilt, dim }
}
