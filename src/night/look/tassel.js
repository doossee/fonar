// The cord with the red tassel starts the machine for good. It is the same at every place, and nothing else is red.
const RED = '#a93a2b', DEEP = 'rgba(66,14,10,0.75)', WARM = 'rgba(236,120,84,0.5)'
const CORD = 0.02, HEAD = 0.05, SKIRT = 0.2, HALF = 0.062

export const TUG = 0.16
// Where a hand holds it, under the point `y` from which it hangs.
export const tasselGrip = (y, long, pulled) => y - long - pulled - HEAD
// `long` is the length of the cord, `pulled` how far it is drawn down, `sway` how far the wind bends it.
export function drawTassel(pen, x, y, long, pulled, sway = 0) {
  const { g } = pen, end = y - long - pulled
  pen.rope([[x, y], [x + sway * 0.4, (y + end) / 2], [x + sway, end]], CORD)
  pen.frame(x + sway, end, -sway * 1.4, () => {
    // The head is a knot with the thread wound round its neck, below it the threads hang loose.
    const hem = Array.from({ length: 9 }, (_, i) => [HALF - (i * HALF) / 4, -HEAD - SKIRT + (i % 2 ? 0.014 : 0) - 0.012 * Math.cos((i / 8 - 0.5) * Math.PI)])
    g.fillStyle = RED
    g.beginPath()
    g.arc(0, -0.012, 0.036, 0, Math.PI * 2)
    g.moveTo(-0.027, -HEAD + 0.012)
    for (const [dx, dy] of [[0.027, -HEAD + 0.012], [0.036, -HEAD - 0.04], ...hem, [-0.036, -HEAD - 0.04]]) g.lineTo(dx, dy)
    g.fill()
    const threads = (list, paint, width) => {
      g.strokeStyle = paint
      g.lineWidth = width
      g.beginPath()
      for (const k of list) {
        g.moveTo(k * 0.026, -HEAD)
        g.quadraticCurveTo(k * 0.036, -HEAD - 0.06, k * HALF, -HEAD - SKIRT + 0.016)
      }
      g.stroke()
    }
    threads([-0.72, -0.3, 0.12, 0.55], DEEP, 0.009)
    if (pen.glow(0, -HEAD - 0.1) > 0.05) threads([-0.5, 0.33, 0.78], WARM, 0.007)
    pen.line([[-0.03, -HEAD + 0.008], [0.03, -HEAD + 0.004]], 0.012)
    pen.line([[-0.031, -HEAD - 0.012], [0.031, -HEAD - 0.016]], 0.012)
  })
}
