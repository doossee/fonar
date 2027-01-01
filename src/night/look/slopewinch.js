import { SLOPE } from '../slope.js'
import { TAU } from '../units.js'
import { mix } from './ease.js'
import { drawMotor, hanger } from './haul.js'
import { arc, polar, rect } from './shapes.js'
import { grain, hewn, part, stamp, tangent } from './tackle.js'

// The windlass under an arm of the mast winds the loaded cart up again; the empty cabin is far too light for it and only keeps its
// own rope tight. It stands still while a night is played: there the cart draws and the drum turns freely.
const { topX, floor } = SLOPE
const JIB = floor + 6.35
const WINCH = { x: topX - 0.39, y: JIB - 0.352, r: 0.15, rim: 0.185, tooth: 0.032, teeth: 14 }
// A roller on the bracket of the slope leads the rope down along it: straight from the drum it would lift the cart off its rails.
const roller = (head) => ({ x: topX - 0.235, y: head + 0.6, r: 0.05 })
// The rope passes both on the right and leaves the one and meets the other at the angle `at`; `long` is the way between them.
function led(lead) {
  const dx = WINCH.x - lead.x, dy = WINCH.y - lead.y, d = Math.hypot(dx, dy), wider = WINCH.r - lead.r
  return { at: Math.atan2(dy, dx) - Math.acos(-wider / d), long: Math.sqrt(d ** 2 - wider ** 2) }
}
// The pawl touches the rim at the angle `at` and stands square to the spoke there, so that `at` is also how far it leans.
// Out of the teeth it hangs on a cord that comes through an eye in the beam.
const PAWL = { x: WINCH.x + 0.045, y: WINCH.y + 0.285, at: 0.766, long: 0.174, clear: 0.42, eye: [WINCH.x + 0.2, JIB - 0.052] }
// While the cart runs down the motor is drawn up from the rim, so that the drum turns freely.
const DRIVE = { at: 2.23, up: 0.02 }
const ARM = part(({ shape, rod, disc, line, rivets }) => {
  const end = WINCH.x - 0.27, from = [topX - 0.12, JIB], to = [end, JIB]
  shape(hewn(from, to, 0.086, 0.08, 14))
  line(...grain(from, to, 0.06, 15))
  shape(rect(end + 0.02, JIB - 0.05, end + 0.08, JIB + 0.052))
  for (const x of [-0.206, -0.076]) rod([[WINCH.x + x, JIB], [WINCH.x + x, WINCH.y + 0.29]], 0.014)
  shape([[PAWL.x - 0.026, JIB], [PAWL.x + 0.032, JIB], [PAWL.x + 0.014, PAWL.y - 0.014], [PAWL.x - 0.014, PAWL.y - 0.014]])
  rivets([[end + 0.05, JIB], [topX - 0.22, JIB]])
  disc(...PAWL.eye, 0.014)
})
// The arm of the roller goes up and down with the bracket.
const REST = part(({ shape, rod, rivets }) => {
  rod([[-0.11, 0], [-0.235, 0]], 0.026)
  shape(rect(-0.15, -0.05, -0.06, 0.05))
  rivets([[-0.105, 0.03], [-0.105, -0.03]], 0.008)
})
const HANGER = hanger(WINCH.x, WINCH.y, JIB)
const RATCHET = part(({ shape, rod, disc, bore, ring }) => {
  const { r, rim, tooth, teeth } = WINCH
  shape(Array.from({ length: teeth }, (_, i) => (i / teeth) * TAU).flatMap((a) => [polar(rim, a), polar(rim + tooth, a)]))
  bore(0, 0, r - 0.014)
  for (let i = 0; i < 4; i++) rod([[0, 0], polar(r, (i / 4) * TAU)], 0.026)
  disc(0, 0, 0.042)
  ring(0, 0, 0.026)
  ring(0, 0, rim - 0.012)
})
const CATCH = part(({ shape, disc, ring }) => {
  const tip = -PAWL.long
  const claw = [[0.012, tip - 0.014], [-0.045, tip - 0.004], [-0.045, tip + 0.01], [-0.012, tip + 0.02]]
  shape([[-0.013, 0], [0.013, 0], [0.018, tip * 0.8], ...claw])
  disc(0, 0, 0.022)
  ring(0, 0, 0.009)
})
// `hitch` is where the rope holds the cart, `head` how high the slope hangs. `hold` 0..1 tells how far the windlass has taken hold: at 1 the pawl
// lies in the teeth, the motor presses on the rim and the rope is taut. `memo` keeps how far the motor has driven the drum.
export function drawWinch(pen, memo, { hitch, head, hold, hauls }) {
  const { x, y, r, rim, tooth, teeth } = WINCH, lead = roller(head), { at, long } = led(lead)
  const { free, contact } = tangent(hitch, lead, -1), touch = [lead.x + Math.cos(contact) * lead.r, lead.y + Math.sin(contact) * lead.r]
  // The rope that has left the drum tells how far the drum has turned.
  const out = free + lead.r * (at - contact) + long, angle = -out / r, pitch = TAU / teeth, hop = 1 - ((((PAWL.at - angle) % pitch) + pitch) % pitch) / pitch
  if (hauls) memo.driven += angle - memo.angle
  memo.angle = angle
  stamp(pen, ARM)
  pen.frame(topX, lead.y, 0, () => stamp(pen, REST))
  drawMotor(pen, { x, y, rim: rim + (1 - hold) * DRIVE.up }, DRIVE.at, memo.driven * rim)
  const slack = (1 - hold) * (0.03 + free * 0.02), sag = Array.from({ length: 9 }, (_, i) => {
    const t = i / 8
    return [mix(hitch[0], touch[0], t), mix(hitch[1], touch[1], t) - Math.sin(t * Math.PI) * slack]
  })
  pen.rope([...sag, ...arc(lead.x, lead.y, lead.r, contact, at, 5), ...arc(x, y, r, at, at + TAU * 0.8, 18)], 0.026, out)
  pen.wheel(lead.x, lead.y, lead.r - 0.012, -out / lead.r, { spokes: 3, rim: 0.3, hub: 0.4 })
  pen.frame(x, y, angle, () => stamp(pen, RATCHET))
  stamp(pen, HANGER)
  const lean = PAWL.at + mix(PAWL.clear, (hop * tooth) / PAWL.long, hold), tip = PAWL.long - 0.02
  pen.line([[PAWL.x + Math.sin(lean) * tip, PAWL.y - Math.cos(lean) * tip], PAWL.eye], 0.01)
  pen.frame(PAWL.x, PAWL.y, lean, () => stamp(pen, CATCH))
}
