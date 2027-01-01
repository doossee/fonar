import { CLOCK, PEBBLE, TRIALS, pebbleLean } from '../clock.js'
import { drawDial } from './clockdial.js'
import { clamp, mix, smooth } from './ease.js'
import { drawPiece, join, piece, strap, timber } from './joinery.js'
import { stone } from './tackle.js'

// The experiment: a low bar with a string on which a pebble or a heavy stone swings, and a dial that shows how long one swing takes.
// Places are metres from the point under the nail.
const { nail: NAIL } = PEBBLE, POST = 0.72, DIAL = { x: POST, y: 2.42, r: 0.36, turn: 4 }, UP = 0.16
const STAND = piece(join(
  timber([POST, -0.3], [POST, DIAL.y], 0.11, { seed: 61, end: 0.085, knots: 2, wear: 0.05 }),
  timber([-0.34, NAIL + 0.07], [POST + 0.1, NAIL + 0.07], 0.085, { seed: 62, end: 0.09, knots: 1 }),
  timber([POST - 0.04, NAIL - 0.36], [POST - 0.42, NAIL + 0.05], 0.05, { seed: 63 }),
  strap(POST - 0.066, NAIL + 0.01, POST + 0.066, NAIL + 0.13, [[POST - 0.03, NAIL + 0.07], [POST + 0.03, NAIL + 0.07]]), strap(POST - 0.066, 0.02, POST + 0.066, 0.11, [[POST, 0.065]]),
  { solids: [stone(POST - 0.14, 0.01, 0.17, 0.12, 18), stone(POST + 0.14, 0.01, 0.15, 0.1, 19)] },
))
const LOADS = {
  pebble: { r: 0.06, build: piece({ solids: [stone(0, 0, 0.13, 0.12, 9)] }) },
  stone: { r: 0.15, build: piece({ solids: [stone(0, 0, 0.32, 0.31, 7)], lines: [[[-0.09, 0.08], [-0.02, 0.02], [0.07, 0.05]], [[-0.02, 0.02], [-0.04, -0.07]], [[0.05, -0.06], [0.1, -0.02]]] }) },
}
// The string is drawn up to the bar, the load is changed, and the string runs down again.
export function hangs({ trial, state, time }) {
  const now = TRIALS[Math.max(0, trial)], before = TRIALS[Math.max(0, (trial + TRIALS.length - 1) % TRIALS.length)]
  const u = state === 'takes' ? clamp(time / PEBBLE.takes) : 1
  if (trial <= 0 && u < 1 && before !== now) return trial < 0 ? now : u < 0.5 ? { ...before, l: mix(before.l, UP, smooth(u * 2)) } : { ...now, l: mix(UP, now.l, smooth(u * 2 - 1)) }
  return u < 0.5 ? { ...before, l: mix(before.l, UP, smooth(u * 2)) } : { ...now, l: mix(UP, now.l, smooth(u * 2 - 1)) }
}
const loadAt = (pebble) => { const { l } = hangs(pebble), a = pebbleLean(pebble); return { l, a, x: Math.sin(a) * l, y: NAIL - Math.cos(a) * l } }
export function pebbleGrip({ clock: { pebble } }) {
  const { x, y } = loadAt(pebble)
  return { x: PEBBLE.x + x - 0.05, y: CLOCK.deck + y }
}
export function drawPebble(pen, { pebble }) {
  if (!pen.sees(PEBBLE.x - 1, PEBBLE.x + 1.6)) return
  const { l, a } = loadAt(pebble), { r, build } = LOADS[hangs(pebble).load]
  pen.frame(PEBBLE.x, CLOCK.deck, 0, () => {
    drawPiece(pen, STAND)
    // A line of chalk shows where the string hangs at rest.
    pen.line([[0, NAIL + 0.02], [0, NAIL + 0.11]], 0.018, 'rgba(222,224,212,0.7)')
    pen.frame(0, NAIL, a, () => {
      pen.line([[0, 0], [0, -l + r * 0.8]], 0.014)
      pen.trace([[[0, 0], [0, -l + r * 0.8]]], 0.005)
      pen.frame(0, -l, 0, () => drawPiece(pen, build))
    })
    pen.disc(0, NAIL, 0.022)
    const { state, time, shown } = pebble
    drawDial(pen, DIAL.x, DIAL.y, DIAL.r, { time: shown ?? (state === 'swings' ? time : 0), turn: DIAL.turn, long: 1 })
  })
}
