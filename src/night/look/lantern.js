import { INK, rgba } from './parts.js'

// From the ring in the hand down to the middle of the flame, and the length of the pendulum it makes.
export const FLAME = 0.19
export const CORD = 0.17

export const path = (draw) => {
  const p = new Path2D()
  draw(p)
  return p
}
const mirrored = (draw) => path((p) => {
  draw(p, 1)
  draw(p, -1)
})
const BAIL = path((p) => {
  p.arc(0, 0, 0.016, 0, Math.PI * 2)
  p.moveTo(-0.063, -0.112)
  p.bezierCurveTo(-0.068, -0.05, -0.036, -0.016, 0, -0.016)
  p.bezierCurveTo(0.036, -0.016, 0.068, -0.05, 0.063, -0.112)
})
const TUBES = mirrored((p, k) => {
  p.moveTo(k * 0.02, -0.098)
  p.bezierCurveTo(k * 0.05, -0.094, k * 0.066, -0.104, k * 0.066, -0.13)
  p.lineTo(k * 0.066, -0.225)
  p.quadraticCurveTo(k * 0.066, -0.246, k * 0.05, -0.252)
})
const IRON = path((p) => {
  // The vented cap over the glass.
  p.moveTo(-0.012, -0.05)
  p.lineTo(0.012, -0.05)
  p.lineTo(0.014, -0.06)
  p.quadraticCurveTo(0.034, -0.064, 0.036, -0.078)
  p.lineTo(0.028, -0.08)
  p.lineTo(0.03, -0.098)
  p.lineTo(0.05, -0.112)
  p.lineTo(0.034, -0.12)
  p.lineTo(-0.034, -0.12)
  p.lineTo(-0.05, -0.112)
  p.lineTo(-0.03, -0.098)
  p.lineTo(-0.028, -0.08)
  p.lineTo(-0.036, -0.078)
  p.quadraticCurveTo(-0.034, -0.064, -0.014, -0.06)
  p.closePath()
  // The burner, the font and the foot.
  p.moveTo(-0.034, -0.238)
  p.lineTo(-0.02, -0.226)
  p.lineTo(-0.01, -0.216)
  p.lineTo(0.01, -0.216)
  p.lineTo(0.02, -0.226)
  p.lineTo(0.034, -0.238)
  p.lineTo(0.052, -0.246)
  p.quadraticCurveTo(0.07, -0.252, 0.07, -0.27)
  p.lineTo(0.066, -0.29)
  p.lineTo(0.072, -0.297)
  p.lineTo(-0.072, -0.297)
  p.lineTo(-0.066, -0.29)
  p.lineTo(-0.07, -0.27)
  p.quadraticCurveTo(-0.07, -0.252, -0.052, -0.246)
  p.closePath()
})
const GLASS = path((p) => {
  p.moveTo(-0.028, -0.118)
  p.bezierCurveTo(-0.05, -0.145, -0.056, -0.2, -0.032, -0.24)
  p.lineTo(0.032, -0.24)
  p.bezierCurveTo(0.056, -0.2, 0.05, -0.145, 0.028, -0.118)
})
const GUARDS = path((p) => {
  p.moveTo(-0.066, -0.158)
  p.quadraticCurveTo(0, -0.17, 0.066, -0.158)
  p.moveTo(-0.066, -0.208)
  p.quadraticCurveTo(0, -0.22, 0.066, -0.208)
})

// The flame stands still in the air while the lantern swings, so it leans inside of the glass.
function drawFlame(g, swing, time, color) {
  const tall = 0.05 + Math.sin(time * 11) * 0.004 + Math.sin(time * 27) * 0.003
  const lean = -Math.sin(swing) * tall * 0.8 + Math.sin(time * 7) * 0.0025, foot = -0.218, tip = foot + tall
  for (const [size, style] of [[1.7, rgba(color, 0.4)], [1, rgba(color, 0.95)], [0.55, '#fffef6']]) {
    const w = 0.0125 * size, top = foot + (tip - foot) * (0.55 + 0.45 * Math.min(1.25, size))
    g.fillStyle = style
    g.beginPath()
    g.moveTo(0, foot)
    g.bezierCurveTo(-w * 1.5, foot + 0.008, -w, foot + 0.022, lean, top)
    g.bezierCurveTo(w, foot + 0.022, w * 1.5, foot + 0.008, 0, foot)
    g.fill()
  }
}
export function drawLantern(pen, [x, y], swing, time) {
  const { g } = pen, { color } = pen.lamp()
  const pale = color.map((c) => Math.round(c + (255 - c) * 0.6)), tone = (k) => rgba(color.map((c) => Math.round(c * k)), 0.92)
  pen.frame(x, y, swing, () => {
    const glow = g.createRadialGradient(0, -FLAME, 0, 0, -FLAME, 0.07)
    for (const [at, k] of [[0, 0.8], [0.3, 0.66], [0.65, 0.48], [1, 0.3]]) glow.addColorStop(at, tone(k))
    g.fillStyle = glow
    g.fill(GLASS)
    drawFlame(g, swing, time, pale)
    g.strokeStyle = g.fillStyle = INK
    g.lineCap = g.lineJoin = 'round'
    g.lineWidth = 0.004
    g.stroke(GLASS)
    g.lineWidth = 0.007
    g.stroke(BAIL)
    g.lineWidth = 0.005
    g.stroke(GUARDS)
    g.lineWidth = 0.013
    g.stroke(TUBES)
    g.fill(IRON)
  })
}
