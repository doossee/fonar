import { DROP } from '../drop.js'
import { REACH } from '../tasks/drop.js'
import { UPPER } from '../world.js'
import { smooth } from './ease.js'
import { random } from './parts.js'
import { drawPiece, join, piece, placed, strap, timber } from './joinery.js'
import { arc, mirror, rect, ring } from './shapes.js'
import { part, stamp } from './tackle.js'

// The narrow track behind the hero and the little wagon on it. All places are metres from the mast and from the ground.
const FROM = DROP.from - 0.75, TO = DROP.end + 0.66, RAIL = 0.15, R = 0.1
const TRACK = part(({ shape, line, rivets }) => {
  const next = random(41)
  for (let x = FROM + 0.12; x < TO; x += 0.5) {
    // Sleepers seen on their ends: the rings of the wood, and an iron chair with its spikes.
    const w = 0.085 + next() * 0.02, top = 0.082 + next() * 0.008, heart = [x + (next() - 0.5) * 0.06, -0.01 + next() * 0.05]
    shape([[x - w, -0.06], [x + w, -0.06], [x + w - 0.004, top - 0.01], [x + w - 0.02, top], [x - w + 0.014, top], [x - w, top - 0.014]])
    for (const r of [0.028, 0.05]) line(arc(...heart, r, 0.3, 2.9, 7))
    shape([[x - 0.062, top - 0.006], [x + 0.062, top - 0.006], [x + 0.03, 0.118], [x - 0.03, 0.118]])
    rivets([[x - 0.045, top + 0.004], [x + 0.045, top + 0.004]], 0.006)
  }
  shape(rect(FROM, 0.104, TO, 0.114))
  shape(rect(FROM, 0.112, TO, 0.128))
  shape(rect(FROM, 0.126, TO, RAIL))
  for (const x of [-6.2, -1.9, 2.6]) {
    shape(rect(x - 0.13, 0.108, x + 0.13, 0.142))
    rivets([-0.1, -0.035, 0.035, 0.1].map((d) => [x + d, 0.125]), 0.006)
  }
})
// A stop of crossed timbers at the far end of the way.
const STOP = piece(join(
  timber([-0.3, -0.05], [0.02, 0.52], 0.08, { seed: 31 }), timber([0, -0.12], [0, 0.5], 0.1, { seed: 32 }),
  strap(-0.06, 0.34, 0.075, 0.42, [[0, 0.38]]), { solids: [rect(0.05, 0.33, 0.09, 0.43)] },
))
// At the near end the loaded wagon tips an iron arm; its lower end draws the wire of the gate.
const TREADLE = { x: DROP.end + DROP.half + 0.07, pivot: 0.25 }
const ARM = part(({ shape, ring: round, line }) => {
  shape([[-0.02, -0.17], [0.02, -0.17], [0.026, 0.15], [-0.026, 0.15]])
  shape(rect(-0.045, 0.09, -0.012, 0.225))
  shape(ring(0, 0, 0.034))
  round(0, 0, 0.016)
  line([[0.008, 0.04], [0.008, 0.14]])
})
const BEARING = piece({ solids: [[[-0.09, -0.1], [0.09, -0.1], [0.03, TREADLE.pivot + 0.03], [-0.03, TREADLE.pivot + 0.03]]], lines: [[[-0.05, 0.05], [0.05, 0.05]]] })
export function drawDropTrack(pen, sim, wagon) {
  const presses = Math.max(0, wagon + DROP.half + 0.045 - TREADLE.x + 0.03), tilt = Math.min(0.42, presses * 4 + smooth(sim.gateDrop * 6) * 0.42)
  pen.frame(DROP.x, UPPER, 0, () => {
    stamp(pen, TRACK, 0.007)
    pen.edge([[FROM, RAIL - 0.003], [TO, RAIL - 0.003]], 0.009)
    pen.frame(FROM + 0.28, 0, 0, () => drawPiece(pen, STOP))
    pen.frame(TREADLE.x, 0, 0, () => drawPiece(pen, BEARING))
    pen.frame(TREADLE.x, TREADLE.pivot, -tilt, () => stamp(pen, ARM))
  })
}

// Four small wheels, a frame of two beams, and in its middle a narrow box, open at the top: the weight has to fall into it.
// Half of the box holds half of the weight, the room that is left beside it, and the board.
const { half: HALF, hopper: HOPPER } = DROP, BOX = 0.075 + REACH + 0.03
const side = join(
  { solids: [[[BOX - 0.034, 0.42], [BOX, 0.42], [BOX, HOPPER], [BOX - 0.03, HOPPER]]] },
  { solids: [[[BOX - 0.01, 0.42], [BOX + 0.05, 0.42], [BOX - 0.002, 0.5]]] },
)
const mirrored = ({ solids }) => ({ solids: solids.map(mirror) })
const WAGON = piece(join(
  // The front wall of the box is a little lower, so that one sees what lies in it.
  { solids: [rect(-BOX + 0.01, 0.42, BOX - 0.01, HOPPER - 0.065)], lines: [[[0.035 - BOX, 0.495], [BOX - 0.035, 0.497]]] },
  side, mirrored(side),
  timber([-HALF + 0.02, 0.385], [HALF - 0.02, 0.385], 0.085, { seed: 17, wear: 0.04, count: 2 }),
  strap(-HALF, 0.335, -HALF + 0.05, 0.435, [[-HALF + 0.025, 0.385]]), strap(HALF - 0.05, 0.335, HALF, 0.435, [[HALF - 0.025, 0.385]]),
  strap(-BOX - 0.012, 0.44, BOX + 0.012, 0.462, [[-BOX + 0.01, 0.451], [BOX - 0.01, 0.451]]),
  ...[-0.28, 0.28].map((x) => ({ solids: [[[x - 0.05, 0.345], [x + 0.05, 0.345], [x + 0.022, 0.23], [x - 0.022, 0.23]]], bolts: [[x, 0.252, 0.02]] })),
  // The iron nose that touches the peg's finger and the treadle.
  ...[-1, 1].map((way) => placed({ solids: [rect(HALF - 0.01, 0.368, HALF + 0.045, 0.402)] }, 0, way)),
))
export function drawDropWagon(pen, x) {
  pen.frame(DROP.x + x, UPPER, 0, () => {
    for (const at of [-0.28, 0.28]) pen.wheel(at, RAIL + R, R, -x / R, { spokes: 5, rim: 0.2 })
    drawPiece(pen, WAGON)
    pen.edge([[-HALF, 0.43], [-BOX - 0.02, 0.43]], 0.009)
    pen.edge([[BOX + 0.02, 0.43], [HALF, 0.43]], 0.009)
  })
}
