import { TASKS } from './tasks/index.js'
import { AT } from './way.js'

// A long beam hangs by its middle from a post, like a merchant's scales. Two loads hang on its left side, a third one on a runner on
// the right. A wedge holds its tongue in a fork; once it is out, the beam turns to the heavier side, and only from a level beam the
// tongue slides into the slot under it and draws the bolt of the gate. All places are metres from the middle, heights from the floor.
export const BEAM = {
  x: AT.beam + 7.9, y: 3.15, half: 3.95,
  // Where the cord hangs, the middle of the small beam of the experiment, and the gate.
  cord: 0, trial: -6, gate: 5.6,
}
// So many degrees the beam turns for every kg·m that one side has more, and how far the fork lets it go: a miss of one notch is seen.
const TURN = 1.4, MOST = 11, RAD = Math.PI / 180
const BOUNCE = 2.4
// After so many seconds the beam has come to the end of its turn, and the tongue of a level one has slid home.
const TURNED = 1, HOME = 1.3

// `tilt` is above 0 when the right side is down, in radians. `tongue` goes from 0 to 1 while it slides into the slot.
export function createBeam({ q, set, outcome }) {
  const beam = { q, shoe: set, set: null, state: 'wedged', time: 0, tilt: 0, tongue: 0, trial: createTrial() }
  return outcome ? Object.assign(beam, { set, state: 'latched', time: 9, tongue: 1 }) : beam
}
export function knockOut(beam, set) {
  if (beam.state !== 'wedged') return false
  Object.assign(beam, { set, shoe: set, state: 'turns', time: 0 })
  return true
}
const goalOf = (more) => Math.max(-MOST, Math.min(MOST, more * TURN)) * RAD
// It sets off slowly, is there after a second, and swings once a little beyond and back.
const swung = (t) => 1 - Math.exp(-BOUNCE * t) * (Math.cos(Math.PI * t) + (BOUNCE / Math.PI) * Math.sin(Math.PI * t))
// Returns 'latched' or 'tipped' at the moment that decides.
export function stepBeam(beam, dt) {
  if (beam.state === 'wedged' || beam.state === 'latched') return
  beam.time += dt
  const { q, set, time } = beam, outcome = TASKS.beam.outcome(q, set), wins = TASKS.beam.wins(q, outcome)
  beam.tilt = goalOf(outcome.more) * swung(time)
  if (!wins) {
    if (beam.state === 'tipped' || time < TURNED) return
    beam.state = 'tipped'
    return 'tipped'
  }
  beam.tongue = Math.max(0, Math.min(1, (time - TURNED) / (HOME - TURNED))) ** 2
  beam.tilt *= 1 - beam.tongue
  if (time < HOME) return
  Object.assign(beam, { state: 'latched', tilt: 0, tongue: 1 })
  return 'latched'
}

// The experiment: 6 kg hang 20 cm to the left of the middle. E moves the 2 kg on the right from peg to peg, hangs 1 kg more on the left
// and begins again. Arms in cm.
export const TRIAL = {
  left: { kg: 6, at: 20 }, more: { kg: 1, at: 40 }, right: { kg: 2 },
  steps: [{ at: 20, more: 0 }, { at: 40, more: 0 }, { at: 60, more: 0 }, { at: 60, more: 1 }, { at: 80, more: 1 }],
}
const MOVES = 0.4, SPRING = 70, DAMP = 7, SMALL = 0.14 * RAD
// How strongly the right side turns the small beam more than the left one, in kg·cm.
const excess = ({ at, more }) => TRIAL.right.kg * at - TRIAL.left.kg * TRIAL.left.at - TRIAL.more.kg * TRIAL.more.at * more
// `at` and `more` are on their way from one step to the next.
const createTrial = () => ({ step: 0, time: MOVES, ...TRIAL.steps[0], tilt: excess(TRIAL.steps[0]) * SMALL, v: 0 })
export const rests = ({ time }) => time >= MOVES
export const isLevel = (trial) => rests(trial) && excess(trial) === 0
export function moveOn(trial) {
  if (!rests(trial)) return false
  Object.assign(trial, { step: (trial.step + 1) % TRIAL.steps.length, time: 0 })
  return true
}
export function stepTrial(trial, dt) {
  const { steps } = TRIAL, moving = !rests(trial), to = steps[trial.step], from = steps[(trial.step + steps.length - 1) % steps.length]
  trial.time += dt
  if (moving) {
    const t = Math.min(1, trial.time / MOVES), k = t * t * (3 - 2 * t)
    for (const key of ['at', 'more']) trial[key] = t < 1 ? from[key] + (to[key] - from[key]) * k : to[key]
  }
  trial.v += (SPRING * (excess(trial) * SMALL - trial.tilt) - DAMP * trial.v) * dt
  trial.tilt += trial.v * dt
  return moving && rests(trial) ? 'perched' : undefined
}
