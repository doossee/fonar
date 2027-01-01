import { drawIrons } from '../irons.js'
import { ironAt, nearestIron } from '../../irons.js'
import { number } from '../../lessons.js'
import { SCALES } from '../../tasks/weight.js'
import { WEIGHT, isPressed } from '../../weight.js'
import { BRIDGE, GATE, PLAYER, UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { cordPost, drawCordPost, postGrip } from '../cordpost.js'
import { clamp, near } from '../ease.js'
import { gateFoot } from '../gates.js'
import { FRICTION, PUSH, WEIGHT as BLUE, at, thing } from '../lensparts.js'
import { drawRopeBridge } from '../ropebridge.js'
import { rect } from '../shapes.js'
import { drawSign } from '../sign.js'
import { drawDial, missArc } from '../weightdial.js'
import { barLevel, drawFootboard, drawPlateAndBar, drawStop, openOf, slotAt } from '../weightplate.js'
import { drawScales, followIrons, marksOf, scalesGrip } from '../weightscales.js'
import { drawShaft } from '../weightshaft.js'

const { x: X, shaft: SHAFT, rack: RACK_X, cord: CORD_X } = WEIGHT
// What the moving parts remember between two pictures. The tassel comes down when the boulder presses on the plate.
const records = new WeakMap()
function recall(sim, time) {
  const { weight, tasks } = sim, pulled = tasks.weight.state === 'set' ? 0 : 1, low = pulled || isPressed(weight) ? 1 : 0, bolt = weight.opened ? 1 : 0
  if (!records.has(sim)) records.set(sim, { time, cord: pulled, low, bolt, tens: SCALES.irons.map((_, i) => (weight.scales.count > i ? 1 : 0)) })
  const m = records.get(sim), dt = clamp(time - m.time, 0, 0.1)
  return Object.assign(m, { time, cord: near(m.cord, pulled, 14, dt), low: near(m.low, low, 5, dt), bolt: near(m.bolt, bolt, 16, dt), tens: followIrons(m.tens, weight.scales, dt) })
}

const CORD = { x: -0.15, y: 1.95 }
const longOf = (low) => 0.12 + 0.56 * low
const cordGrip = (sim) => {
  const m = records.get(sim)
  return postGrip(X + CORD_X, UPPER, m?.cord ?? 0, { ...CORD, long: longOf(m?.low ?? 1) })
}
const CORD_POST = cordPost({ seed: 36, ...CORD, top: 2.1 })
// The wire of the cord goes down behind the post and along the ground to the catches in the shaft; a branch goes up to the
// catch of the pointer.
const STAPLES = [2.7, 3.9, 5.15, 6.4, 7.4]
function drawWire(pen, pulled) {
  const y = 0.07 + pulled * 0.01
  pen.line([[CORD_X + CORD.x, CORD.y + 0.03], [CORD_X + 0.035, CORD.y + 0.09], [CORD_X + 0.035, y], [SHAFT + 0.06, y], [SHAFT - 0.03, -0.02], [SHAFT - 0.03, -WEIGHT.bar - 0.1]], 0.011)
  pen.line([[SHAFT - 0.03, -0.1], [-SHAFT + 0.03, -0.1], [-SHAFT + 0.03, -WEIGHT.bar - 0.1]], 0.011)
  pen.line([[WEIGHT.dial + 0.1, y], [WEIGHT.dial + 0.075, 0.16], [WEIGHT.dial + 0.075, 1.8]], 0.011)
  for (const x of STAPLES) pen.shape([[x - 0.016, -0.03], [x + 0.016, -0.03], [x + 0.01, y + 0.025], [x - 0.01, y + 0.025]])
  for (const x of [SHAFT + 0.06, CORD_X + 0.035]) pen.wheel(x, 0.06, 0.05, pulled * 2, { spokes: 3, rim: 0.3, hub: 0.4 })
}

function back(pen, stage) {
  const { sim, time } = stage
  drawRopeBridge(pen, stage)
  const m = recall(sim, time), { weight, weightIrons, player } = sim
  if (pen.sees(WEIGHT.scales - 1.5, WEIGHT.scales + 1)) drawScales(pen, weight, m.tens)
  if (!pen.sees(X - SHAFT - 1, GATE.x + 1)) return
  drawShaft(pen)
  const bar = barLevel(weight), { time: seconds, state } = weight
  pen.frame(X, UPPER, 0, () => {
    drawWire(pen, m.cord)
    drawPlateAndBar(pen, { weight, open: openOf(weight), swing: 0 })
    drawStop(pen)
  })
  drawDial(pen, weight, { bolt: m.bolt, level: sim.gate })
  const swing = state === 'sinks' ? 0.05 * Math.exp(-seconds) * Math.sin(seconds * 9) : 0
  const slot = (kg) => ({ x: X + slotAt(kg, bar).x, y: UPPER + slotAt(kg, bar).y })
  drawIrons(pen, weightIrons, slot, { chosen: sim.beside === 'weight' ? nearestIron(weightIrons, player.translation().x) : -1, swing })
  pen.frame(X + CORD_X, UPPER, 0, () => {
    drawCordPost(pen, CORD_POST, X + CORD_X, m.cord, time, { ...CORD, long: longOf(m.low) })
  })
  // The board with the needed force is nailed on the gate and goes up with it.
  drawSign(pen, GATE.x - 0.25, 0, [`${weight.q.F} Н`], { size: 0.26, seed: 41, middle: gateFoot(GATE, sim.gate) + 2.35 })
}
function front(pen) {
  if (pen.sees(X - SHAFT - 1, X + SHAFT + 1)) pen.frame(X, UPPER, 0, () => drawFootboard(pen))
}

function lens(o) {
  const { sim, p, view, row, text, arrow, height, seen } = o, { weight } = sim, { q, known } = weight
  // The words of the bridge are already there when its first boards come into view.
  const middle = Math.min((BRIDGE.x0 + BRIDGE.x1) / 2, Math.max(BRIDGE.x0 + 0.4, view.right - 1))
  const taught = (kg) => `${number(kg * 9.8, 0)} Н`, onBridge = sim.bridge && p.x > BRIDGE.x0 && p.x < BRIDGE.x1
  const atBridge = p.x < BRIDGE.x1 + 0.6
  if (atBridge && sim.bridge) text(middle, BRIDGE.top - 0.5, `мост держит 880 Н${onBridge ? `, ты давишь ${taught(PLAYER.mass)}` : ''}`, { size: 0.24 })
  else if (atBridge) text(middle, BRIDGE.top + 0.5, 'мост не выдержал', { color: FRICTION, size: 0.24 })
  const boulder = thing(sim, 'boulder'), c = at(o, boulder), heavy = boulder.weight > 0
  if (!sim.onPlate) {
    if (heavy && seen(c.x)) {
      arrow(c.x, c.y - boulder.size / 2, 0, -0.9, BLUE)
      text(c.x + 0.18, c.y - boulder.size / 2 - 0.5, 'сила тяжести', { color: BLUE, size: 0.24, align: 'left' })
    }
    if (!heavy) text(c.x, c.y + boulder.size / 2 + 0.24, 'масса осталась', { size: 0.24 })
  } else if (known && sim.tasks.weight.state === 'set') {
    const side = X + SHAFT + 0.35, line = UPPER - 0.36
    height(side, UPPER - q.x, UPPER, '')
    text(side + 0.25, line, `сжатие ${q.x.toFixed(2).replace('.', ',')} м`, { size: 0.3, align: 'left' })
  }
  const { count } = weight.scales, from = WEIGHT.scales
  if (count && seen(from)) marksOf(weight).forEach((y, i) => {
    const { mass, way } = SCALES.irons[i], line = UPPER + 2.2 - i * 0.62 * row
    text(from - 0.45, line, `${mass} кг · ${number(way)} м`, { size: 0.24, align: 'right', color: i === count - 1 ? PUSH : CHALK })
    text(from - 0.45, line - 0.28 * row, `сила тяжести ${taught(mass)}`, { size: 0.2, align: 'right', color: BLUE })
  })
}
// How the machine has ended, in words. It is seen without the lens too: whoever has missed has to see by how much.
function outcome({ sim, row, text, strokes }) {
  const { outcome: found, state } = sim.tasks.weight, x = X + SHAFT + 0.25, y = UPPER - 0.55
  if (!found || state === 'runs') return
  const presses = `давит ${number(found.force, 0)} Н`
  if (state === 'won') return text(x, y, `${presses}, замок открыт`, { size: 0.28, align: 'left' })
  strokes(missArc(sim.weight), PUSH, 0.036)
  text(x, y, `${presses}, нужно ${sim.weight.q.F} Н`, { size: 0.3, align: 'left', color: PUSH })
  text(x, y - 0.42 * row, found.force > sim.weight.q.F ? 'слишком много' : 'слишком мало', { size: 0.26, align: 'left', color: PUSH })
}

export const look = {
  back, front, lens, outcome,
  casters: ({ sim }) => [rect(X - SHAFT, UPPER - 0.07, X + SHAFT, UPPER), ...(sim.bridge ? [rect(BRIDGE.x0, BRIDGE.top - 0.1, BRIDGE.x1, BRIDGE.top)] : [])],
  grips: { scales: scalesGrip, iron: ({ weightIrons: row }) => ({ x: ironAt(row, row.last), y: UPPER + 1.15 }), pulled: cordGrip },
  answers: {
    taut: (sim, _, fx) => fx.crumbs(X, UPPER - 0.1, 8, 0.6),
    tries: ({ tasks }, _, fx) => tasks.weight.state !== 'won' && fx.glints(X + WEIGHT.dial + 0.5, UPPER + 2.45, 4, 0.3, 0.5),
  },
  loud: ['taut'],
}
