import { BEAM, TRIAL, isLevel } from '../../beam.js'
import { number } from '../../lessons.js'
import { UPPER } from '../../world.js'
import { PLATES, beamCordGrip, drawBeam, drawBeamBolt, leadGrip, onBeam } from '../beam.js'
import { SMALL, drawBeamTrial, trialGrip } from '../beamtrial.js'
import { CHALK } from '../chalk.js'
import { FRICTION, PUSH, WEIGHT } from '../lensparts.js'

const X = BEAM.x, SMALL_X = BEAM.x + BEAM.trial
// The arms and masses of the experiment are written only beside it.
const BESIDE = 2.6
function lensTrial({ row, text, strokes }, trial) {
  const top = UPPER + SMALL.y + 0.46, { left, more, right } = TRIAL, arm = (at, up, size) => {
    const x = SMALL_X + at / 100, y = top + up * 0.36 * row, way = Math.sign(at)
    strokes([[[SMALL_X, y], [x, y]], [[SMALL_X, y - 0.05], [SMALL_X, y + 0.05]], [[x, y - 0.05], [x, y + 0.05]]], CHALK, 0.014)
    text(x + way * 0.09, y, `${size} см`, { size: 0.24, align: way < 0 ? 'right' : 'left' })
  }
  arm(-left.at, 0, left.at)
  arm(trial.at, 0, Math.round(trial.at / 20) * 20)
  if (trial.more === 1) arm(-more.at, 1, more.at)
  // What hangs on either side stands under the board, clear of the child.
  const masses = trial.more === 1 ? `${more.kg} кг + ${left.kg} кг` : `${left.kg} кг`, low = UPPER - 0.34
  text(SMALL_X - 0.35, low, masses, { size: 0.24, align: 'right', color: WEIGHT })
  text(SMALL_X + 0.35, low, `${right.kg} кг`, { size: 0.24, align: 'left', color: WEIGHT })
  if (isLevel(trial)) text(SMALL_X, top + (trial.more ? 0.74 : 0.38) * row, 'ровно', { size: 0.24 })
}
function lens(o) {
  const { sim, p, text, strokes } = o, { beam, tasks: { beam: { set, outcome } } } = sim, { q } = beam
  if (Math.abs(p.x - SMALL_X) < BESIDE) lensTrial(o, beam.trial)
  if (outcome) return
  // The arms are counted from the middle of the post to the ropes.
  for (const [arm, plate] of [[q.l1, PLATES[0]], [q.l2, PLATES[1]]]) {
    const y = UPPER + plate, x = X - arm + 0.32
    if (x < X - 0.06) strokes([[[X, y], [x, y]], [[X, y - 0.07], [X, y + 0.07]]], CHALK, 0.014)
  }
  const y = UPPER + BEAM.y + 0.46, end = X + beam.shoe
  strokes([[[X, y], [end, y]], [[X, y - 0.08], [X, y + 0.08]], [[end, y - 0.08], [end, y + 0.08]]], FRICTION)
  if (!sim.hold) text((X + end) / 2, y + 0.26, `${number(set, 2)} м`, { size: 0.28, color: FRICTION })
}
// How strongly each side has turned the beam. Whoever has missed sees how far its end has left the level.
function outcome({ sim, text, strokes, row, wide, view, thumbs }) {
  const { beam, tasks: { beam: { outcome, state } } } = sim
  if (!outcome) return
  const { left, right } = outcome, low = UPPER - 0.36
  // Where there is no room for one line, the two sides stand one under the other.
  const sides = [`слева ${number(left, 2)} кг·м`, `справа ${number(right, 2)} кг·м`], line = `масса × плечо: ${sides.join(', ')}`
  const fits = wide(line, 0.3) < view.right - view.left - 2 * thumbs(low) - 0.3
  ;(fits ? [line] : ['масса × плечо', sides.join(', ')]).forEach((words, i) => text(X, low + (fits ? 0 : 0.14) - i * 0.36 * row, words, { size: 0.3, color: PUSH }))
  if (state === 'won') return
  const level = UPPER + BEAM.y, far = onBeam(beam, BEAM.half), end = X + far.x + 0.16, dashes = Array.from({ length: 12 }, (_, i) => X + 0.5 + i * 0.32)
  strokes(dashes.map((x) => [[x, level], [x + 0.16, level]]), PUSH, 0.014)
  strokes([[[end, level], [end, UPPER + far.y]], [[end - 0.08, level], [end + 0.08, level]], [[end - 0.08, UPPER + far.y], [end + 0.08, UPPER + far.y]]], PUSH)
  text(X + BEAM.half / 2, level + 1.2, `правая сторона пошла ${outcome.more > 0 ? 'вниз' : 'вверх'}`, { size: 0.26, color: PUSH })
}

export const look = {
  back(pen, stage) {
    drawBeamTrial(pen, stage.sim)
    drawBeam(pen, stage)
  },
  over: (pen, { sim }) => drawBeamBolt(pen, sim),
  lens,
  outcome,
  leads: leadGrip,
  // Over the head it would cover the plates with the arms on the left.
  heldAt: ({ beam }) => ({ x: X + Math.max(beam.shoe, 0.9), y: UPPER + BEAM.y + 0.86 }),
  grips: { weigh: trialGrip, lead: leadGrip, notch: leadGrip, pulled: beamCordGrip },
  answers: { latched: (sim, p, fx) => fx.crumbs(X, UPPER + 2.3, 5, 0.04) },
}
