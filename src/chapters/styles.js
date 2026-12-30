import * as THREE from 'three'

export const STYLES = {
  void: {
    name: 'Пустота', bg: '#050507', ground: '#d9d9de', prop: '#26262c', line: '#ffffff',
    ink: '#ffffff', ball: '#ffffff', goal: '#ffffff', glow: 0.6, outline: 0.018, sky: 0.45, sun: 0.4, heroLight: 16,
  },
  blueprint: {
    name: 'Чертёж', bg: '#123a86', ground: '#1a4a9f', prop: '#1a4a9f', line: '#dbe8ff',
    ink: '#ffffff', ball: '#1a4a9f', goal: '#ffffff', glow: 0.45, outline: 0.022, sky: 1.2, sun: 1.3, heroLight: 0, grid: true,
  },
  clay: {
    name: 'Макет', bg: '#bcd9dd', ground: '#f3f1ea', prop: '#7fae8c', line: '#24383c',
    ink: '#1d3135', ball: '#fdfdfb', goal: '#e2574c', glow: 0, outline: 0, sky: 1.9, sun: 2.4, heroLight: 0, shadows: true,
  },
}

export function makeKit(style) {
  const outline = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { c: { value: new THREE.Color(style.line) }, w: { value: style.outline } },
    vertexShader: 'uniform float w; void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * w, 1.0); }',
    fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor = vec4(c, 1.0);\n#include <colorspace_fragment>\n}',
  })
  const solid = (color, glow = style.glow) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive: color, emissiveIntensity: glow })

  function mesh(geometry, color, { line = style.outline > 0, glow } = {}) {
    const m = new THREE.Mesh(geometry, solid(color, glow))
    m.castShadow = m.receiveShadow = !!style.shadows
    if (line) m.add(new THREE.Mesh(geometry, outline))
    return m
  }
  function edges(geometry, m) {
    if (style.outline > 0)
      m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: style.line })))
    return m
  }
  return { mesh, edges, style }
}
