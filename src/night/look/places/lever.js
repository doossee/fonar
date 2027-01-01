import { number } from '../../lessons.js'
import { leverArm } from '../../sim.js'
import { LEVER, PLAYER, UPPER } from '../../world.js'
import { CHALK } from '../chalk.js'
import { PUSH, at, thing } from '../lensparts.js'
import { drawLever } from '../lever.js'
import { bar } from '../light.js'

function lens(o) {
  const { sim, poses, p, view, row, text } = o, a = poses.get(sim.lever).angle, c = Math.cos(a), s = Math.sin(a)
  const on = (along, up) => [LEVER.x + along * c - up * s, LEVER.y + along * s + up * c], metres = [-4, -3, -2, -1, 1, 2, 3, 4]
  o.strokes(metres.map((m) => [on(m, 0.08), on(m, -0.08)]))
  for (const m of metres) text(...on(m, -0.24 * row), `${Math.abs(m)}`, { size: 0.17 })
  const box = thing(sim, 'load'), b = at(o, box), sides = { left: [[LEVER.stone, 1]], right: [] }
  const add = (mass, arm) => sides[arm < 0 ? 'left' : 'right'].push([mass, Math.abs(arm)])
  text(...on(LEVER.stoneAt, 0.95), `${LEVER.stone} кг`)
  text(b.x, b.y + 0.5, `${box.mass} кг`)
  add(box.weight, leverArm(sim, b))
  if (sim.groundBody?.handle === sim.lever.handle || sim.groundThing === box) {
    add(PLAYER.mass, leverArm(sim, p))
    text(p.x, p.y + 0.95, `${PLAYER.mass} кг`, { size: 0.18 })
  }
  const sum = (side) => side.reduce((total, [m, d]) => total + m * d, 0)
  const write = (side, arm = (d) => number(d, 2)) => `${side.map(([m, d]) => `${number(m, 0)} × ${arm(d)}`).join(' + ') || '0'} = ${number(sum(side), 0)}`
  const heavier = sum(sides.right) > sum(sides.left), y = UPPER - 0.16 - 0.29 * row
  // Both sums stay in view whole and do not tremble when the last digit comes and goes.
  const room = (side) => o.wide(write(side, () => '0,00'), 0.23) + 0.35 + Math.max(0.15, o.thumbs(y - 0.12 * row))
  const x = Math.max(view.left + room(sides.left), Math.min(view.right - room(sides.right), LEVER.x))
  text(x - 0.35, y, write(sides.left), { align: 'right', color: heavier ? CHALK : PUSH, size: 0.23 })
  text(x, y, heavier ? '<' : '>', { size: 0.26 })
  text(x + 0.35, y, write(sides.right), { align: 'left', color: heavier ? PUSH : CHALK, size: 0.23 })
  text(x, y - 0.32 * row, 'масса × расстояние до опоры', { size: 0.18 })
}
// The plank and the stone on it.
function leverCasters({ sim, poses }) {
  const beam = poses.get(sim.lever), c = Math.cos(beam.angle), s = Math.sin(beam.angle), up = (LEVER.h + LEVER.stoneSize) / 2
  const stone = { x: beam.x + c * LEVER.stoneAt - s * up, y: beam.y + s * LEVER.stoneAt + c * up, angle: beam.angle }
  return [bar(beam, LEVER.half, LEVER.h), bar(stone, LEVER.stoneSize / 2, LEVER.stoneSize)]
}

export const look = {
  over: drawLever,
  casters: leverCasters,
  lens,
}
