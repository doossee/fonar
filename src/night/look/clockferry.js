import { CLOCK, loopOf } from '../clock.js'
import { drawPiece, join, piece, plankEnds, strap, timber } from './joinery.js'
import { rgba, wind } from './parts.js'
import { rect } from './shapes.js'
import { part, stamp } from './tackle.js'
import { TAU } from '../units.js'

// The ferry: a flat dark scow with a post that carries a lantern and, on top, the cradle for the hook. Places are metres from its
// middle and from the deck of the jetty.
const { half, freeboard, hull } = CLOCK, TOP = -freeboard, LOW = TOP - hull
export const CRADLE = 1.76, HORN = 0.2
const POST = 0.1
const HULL = piece(join(
  { solids: [[[-half, TOP - 0.05], [-half + 0.05, TOP - 0.16], [-half + 0.42, LOW - 0.12], [half - 0.42, LOW - 0.12], [half - 0.05, TOP - 0.16], [half, TOP - 0.05]]],
    lines: [[[-half + 0.12, TOP - 0.2], [half - 0.12, TOP - 0.21]], [[-half + 0.24, TOP - 0.32], [half - 0.24, TOP - 0.31]]] },
  plankEnds(-half, half, TOP, 0.09, 13, 71),
  ...[-0.95, 0.95].map((x) => strap(x - 0.03, TOP - 0.4, x + 0.03, TOP - 0.08, [[x, TOP - 0.15], [x, TOP - 0.28]])),
))
const MAST = piece(join(
  timber([POST, TOP - 0.1], [POST, CRADLE - 0.02], 0.1, { seed: 73, end: 0.08, knots: 2, wear: 0.06 }),
  timber([POST - 0.5, TOP], [POST - 0.02, 0.55], 0.06, { seed: 74 }), timber([POST + 0.5, TOP], [POST + 0.02, 0.55], 0.06, { seed: 75 }),
  strap(POST - 0.06, 0.5, POST + 0.06, 0.6, [[POST, 0.55]]), { solids: [rect(POST - 0.42, 1.36, POST, 1.395), [[POST - 0.03, 1.12], [POST, 1.12], [POST - 0.24, 1.37], [POST - 0.28, 1.37]]] },
))
const LAMP = part(({ shape, hole, rod, line }) => {
  rod([[0, 0], [0, -0.06]], 0.012)
  shape([[-0.075, -0.1], [0.075, -0.1], [0.03, -0.05], [-0.03, -0.05]])
  shape(rect(-0.062, -0.27, 0.062, -0.1))
  hole(rect(-0.044, -0.245, 0.044, -0.115))
  shape(rect(-0.07, -0.29, 0.07, -0.262))
  line([[-0.05, -0.095], [0.05, -0.095]])
})
const FLAME = [255, 196, 120]
function drawLamp(pen, x, y, sway, time) {
  const { g } = pen, flicker = 0.92 + 0.05 * Math.sin(time * 7.3) + 0.03 * Math.sin(time * 17.1)
  pen.frame(x, y, sway, () => {
    const glow = g.createRadialGradient(0, -0.18, 0, 0, -0.18, 0.95)
    for (const [stop, alpha] of [[0, 0.42], [0.12, 0.2], [0.4, 0.07], [1, 0]]) glow.addColorStop(stop, rgba(FLAME, alpha * flicker))
    g.fillStyle = glow
    g.fillRect(-1, -1.18, 2, 2)
    stamp(pen, LAMP)
    g.fillStyle = rgba(FLAME, 0.9 * flicker)
    g.beginPath()
    g.ellipse(0, -0.195, 0.014, 0.034, 0, 0, TAU)
    g.fill()
  })
}
// The cradle is as long as the hook may be late or early: it moves on while the hook could still fall into it.
function drawCradle(pen, loop) {
  const reach = loop + 0.05
  pen.frame(0, CRADLE, 0, () => {
    pen.shape(rect(-reach, -0.03, reach, 0.02))
    pen.shape([[POST - 0.09, -0.03], [POST + 0.09, -0.03], [POST + 0.045, -0.13], [POST - 0.045, -0.13]])
    for (const side of [-1, 1]) {
      pen.shape([[side * loop, -0.02], [side * reach, -0.02], [side * (reach + 0.035), HORN + 0.03], [side * (reach + 0.01), HORN + 0.045], [side * loop, HORN - 0.03]])
      pen.trace([[[side * (loop + 0.02), 0.02], [side * (reach + 0.005), HORN]]], 0.009)
    }
    pen.trace([[[-reach + 0.02, 0.006], [reach - 0.02, 0.006]]], 0.009)
  })
}
export function drawFerry(pen, clock, x, { time, lean = 0 }) {
  if (!pen.sees(x - 2, x + 2)) return
  const heave = Math.sin(time * 1.25) * 0.008
  // It rocks on the water; a blow or a jerk of the chain leans it, and the lamp swings on.
  pen.frame(x, CLOCK.deck + heave, Math.sin(time * 0.9 + 1) * 0.003 + lean * 0.02, () => {
    drawPiece(pen, MAST)
    drawCradle(pen, loopOf(clock))
    drawLamp(pen, POST - 0.38, 1.36, lean * 0.5 + wind(time, x) * 0.03, time)
    drawPiece(pen, HULL)
  })
}
// The chain that draws the ferry comes out of the water at the banks and goes along under the jetty.
export function drawChain(pen, x, s) {
  const y = CLOCK.deck - 0.4, from = CLOCK.water + 0.1, to = CLOCK.bank - 0.1, points = [], sag = (a, b, u) => y - 0.32 * u * (1 - u) * (b - a) * 0.22
  for (const [a, b] of [[from, x - half + 0.12], [x + half - 0.12, to]]) for (let i = 0; i <= 12; i++) points.push([a + ((b - a) * i) / 12, sag(a, b, i / 12)])
  pen.chain(points, s, 0.075)
}
const BOARD = piece(join(
  timber([-CLOCK.gangway.long / 2, 0], [CLOCK.gangway.long / 2, 0], CLOCK.gangway.thick, { seed: 81, count: 1, wear: 0.03 }),
  ...[-0.6, -0.3, 0, 0.3, 0.6].map((x) => ({ solids: [rect(x - 0.025, 0.02, x + 0.025, 0.052)] })),
  strap(-CLOCK.gangway.long / 2, -0.042, -CLOCK.gangway.long / 2 + 0.16, 0.042, [[-CLOCK.gangway.long / 2 + 0.05, 0], [-CLOCK.gangway.long / 2 + 0.12, 0]]),
  strap(CLOCK.gangway.long / 2 - 0.08, -0.042, CLOCK.gangway.long / 2, 0.042, [[CLOCK.gangway.long / 2 - 0.04, 0]]),
))
// The gangway hangs on a line over a small wheel on the post of the clock until it is let down.
export function drawGangway(pen, { x, y, angle }, post) {
  const { long } = CLOCK.gangway, c = Math.cos(angle), s = Math.sin(angle), tip = [x + c * (long / 2 - 0.05), y + s * (long / 2 - 0.05)]
  pen.rope([post, tip], 0.02)
  pen.wheel(post[0] - 0.03, post[1], 0.055, -Math.hypot(tip[0] - post[0], tip[1] - post[1]) / 0.055, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.frame(x, y, angle, () => drawPiece(pen, BOARD))
  pen.disc(CLOCK.end, CLOCK.deck - 0.02, 0.05)
  pen.bolts([[CLOCK.end, CLOCK.deck - 0.02]], 0.014)
}
