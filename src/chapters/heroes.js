import * as THREE from 'three'

export const HEROES = {
  spark: { name: 'Искра', build: buildSpark },
  apprentice: { name: 'Ученик', build: buildApprentice },
  puppet: { name: 'Шарнир', build: buildPuppet },
}
const DARK = '#15151a'

function at(m, x, y, z = 0) {
  m.position.set(x, y, z)
  return m
}
const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 14)
const sphere = (r) => new THREE.SphereGeometry(r, 28, 20)

// A limb hangs down from its pivot and bends once in the middle.
function limb(kit, { x = 0, y, z, r, len, color, tip }) {
  const top = at(new THREE.Group(), x, y, z)
  const mid = at(new THREE.Group(), 0, -len / 2)
  const seg = () => at(kit.mesh(capsule(r, len / 2 - r), color), 0, -len / 4)
  top.add(seg(), mid)
  mid.add(seg())
  if (tip) mid.add(at(tip, tip.position.x, -len / 2 + tip.position.y))
  return { top, mid }
}
function foot(kit, size, color) {
  const f = kit.mesh(sphere(size), color)
  f.scale.set(1.5, 0.75, 1)
  return at(f, size * 0.5, size * 0.4)
}
function eyes(kit, { x, y, gap, r, color, glow }) {
  return [-1, 1].map((s) => {
    const e = kit.mesh(sphere(r), color, { line: false, glow })
    e.scale.set(0.5, 1.5, 1)
    return at(e, x, y, s * gap)
  })
}
function pair(kit, options) {
  return [-1, 1].map((s) => limb(kit, { ...options(), z: s * options().z }))
}
function assemble(parts, legs, arms, legLength) {
  const root = new THREE.Group()
  const body = new THREE.Group()
  body.add(...parts, ...legs.map((l) => l.top), ...arms.map((a) => a.top))
  root.add(body)
  return { root, body, legs, arms, legLength, hold: arms.length ? { reach: 0.6, drop: 0 } : { reach: 0.74, drop: 0.38 } }
}

function buildSpark(kit) {
  const color = '#ffc93c'
  const profile = [[0, 0], [0.24, 0.03], [0.39, 0.18], [0.43, 0.38], [0.36, 0.6], [0.22, 0.8], [0.1, 0.98], [0, 1.16]]
  const curve = new THREE.SplineCurve(profile.map(([x, y]) => new THREE.Vector2(x, y)))
  const points = curve.getPoints(40).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y))
  const drop = at(kit.mesh(new THREE.LatheGeometry(points, 36), color), 0, 0.45)
  const legs = pair(kit, () => ({ y: 0.55, z: 0.17, r: 0.055, len: 0.5, color, tip: foot(kit, 0.1, color) }))
  const look = eyes(kit, { x: 0.385, y: 0.93, gap: 0.14, r: 0.06, color: DARK, glow: 0 })
  return { ...assemble([drop, ...look], legs, [], 0.5), eyes: look }
}

function buildApprentice(kit) {
  const color = '#e5484d'
  const profile = [[0.0, 0], [0.42, 0], [0.4, 0.12], [0.3, 0.45], [0.2, 0.75], [0, 0.85]]
  const cloak = at(kit.mesh(new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 36), color), 0, 0.35)
  const hood = at(kit.mesh(sphere(0.33), color), 0, 1.32)
  const peak = at(kit.mesh(new THREE.ConeGeometry(0.2, 0.42, 28), color), -0.17, 1.62)
  peak.rotation.z = 0.6
  const face = at(kit.mesh(sphere(0.25), DARK, { line: false, glow: 0 }), 0.12, 1.3)
  const look = eyes(kit, { x: 0.35, y: 1.32, gap: 0.09, r: 0.04, color: '#fff3c4', glow: 1 })
  const legs = pair(kit, () => ({ y: 0.5, z: 0.15, r: 0.07, len: 0.45, color: DARK, tip: foot(kit, 0.12, DARK) }))
  const arms = pair(kit, () => ({ y: 1.05, z: 0.26, r: 0.07, len: 0.5, color, tip: at(kit.mesh(sphere(0.085), '#ffe0c2'), 0, 0) }))
  return assemble([cloak, hood, peak, face, ...look], legs, arms, 0.45)
}

function buildPuppet(kit) {
  const color = '#3fcfc0'
  const chest = at(kit.mesh(capsule(0.2, 0.18), color), 0, 1.2)
  chest.scale.set(0.85, 1, 1.15)
  const belly = at(kit.mesh(sphere(0.13), color), 0, 0.93)
  const hips = at(kit.mesh(sphere(0.18), color), 0, 0.78)
  hips.scale.set(0.9, 0.75, 1.1)
  const neck = at(kit.mesh(capsule(0.05, 0.1), color), 0, 1.52)
  const head = at(kit.mesh(sphere(0.21), color), 0.02, 1.79)
  head.scale.set(0.95, 1.2, 0.9)
  const legs = pair(kit, () => ({ y: 0.74, z: 0.13, r: 0.07, len: 0.7, color, tip: foot(kit, 0.1, color) }))
  const arms = pair(kit, () => ({ y: 1.33, z: 0.3, r: 0.055, len: 0.6, color, tip: at(kit.mesh(sphere(0.08), color), 0, 0) }))
  return assemble([chest, belly, hips, neck, head], legs, arms, 0.7)
}

const SWING = 0.6

// `foot` is the speed of the legs, `slip` (0..1) how much of it the ground does not catch.
export function animate(rig, { phase, moving, slip, holding, time }) {
  const swing = Math.sin(phase) * SWING * moving
  rig.legs.forEach(({ top, mid }, i) => {
    const s = i ? -1 : 1
    top.rotation.z = swing * s
    mid.rotation.z = -Math.max(0, Math.cos(phase) * s) * 0.9 * moving
  })
  rig.arms.forEach(({ top, mid }, i) => {
    const s = i ? 1 : -1
    top.rotation.z = holding ? 0.75 : swing * s * 0.9 + slip * Math.sin(time * 14 + i * 2) * 0.9
    mid.rotation.z = holding ? 0.8 : 0.25 + slip * 0.8
  })
  const blink = time % 3.7 < 0.12 ? 0.1 : 1
  rig.eyes?.forEach((e) => e.scale.set(0.5, 1.5 * blink * (1 + slip * 0.35), 1 + slip * 0.35))
  rig.body.position.y = -rig.legLength * (1 - Math.cos(swing)) * 0.8 + Math.sin(time * 2.4) * 0.008
  rig.body.rotation.z = -0.07 * moving - slip * (0.16 + Math.sin(time * 9) * 0.07)
}

export const phaseSpeed = (rig, footSpeed) => Math.abs(footSpeed) / (rig.legLength * SWING)
