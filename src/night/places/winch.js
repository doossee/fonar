import { judge, pullCord } from '../attempt.js'
import { FEET, letDown, rides } from '../carry.js'
import { takeHold } from '../dial.js'
import { clamp } from '../look/ease.js'
import { SCALES, createScales, scalesSeat, startScales, stepScales } from '../scales.js'
import { DT } from '../units.js'
import { UPPER } from '../way.js'
import { WINCH, cabinSeat, createWinch, startWinch, stepWinch } from '../winch.js'

const ridesCabin = (sim) => rides(sim, sim.cabinBody)
const ridesScales = (sim) => rides(sim, sim.scalesBody)
const offMiddle = (sim, x) => sim.player.translation().x - x
const holdOn = (sim, x, aside, { s, v }) => { sim.carried = { p: { x: x + aside, y: UPPER + s + FEET }, v: { x: 0, y: v }, frame: null } }

function runScales(sim) {
  const { scales } = sim, event = stepScales(scales, ridesScales(sim) || sim.weighed !== null, DT)
  sim.scalesBody.setNextKinematicTranslation(scalesSeat(scales, UPPER))
  if (event) sim.events.push(event)
  if (sim.weighed === null) return
  holdOn(sim, SCALES.x, sim.weighed, scales)
  if (event !== 'back') return
  sim.weighed = null
  letDown(sim)
}
// Where the open cabin has to be. It comes to the hero, and takes up whoever stands in it; then they have to step out first.
function callOf({ player, winch, aboard }, inside) {
  const { x, y } = player.translation(), aside = Math.abs(x - WINCH.x)
  if (aboard !== null) return winch.goes
  if (inside) return null
  // Nobody is let down on.
  if (aside < WINCH.half + 0.32 && y < UPPER + winch.s + FEET - 0.1) return null
  return x > WINCH.x ? WINCH.bank : 0
}
function board(sim, inside) {
  const { winch } = sim, aside = offMiddle(sim, WINCH.x)
  if (winch.state !== 'open') return
  if (!inside) winch.tired = false
  const stands = winch.s === 0 || winch.s === WINCH.bank
  if (!inside || winch.tired || sim.aboard !== null || !stands || Math.abs(aside) > WINCH.room) return
  winch.goes = winch.s ? 0 : WINCH.bank
  sim.aboard = aside
}
function runCabin(sim) {
  const { winch } = sim, inside = ridesCabin(sim)
  board(sim, inside)
  const events = stepWinch(winch, { wanted: callOf(sim, inside) }, DT)
  sim.events.push(...events)
  if (events.includes('stroke') && judge(sim, 'winch') === 'missed') sim.events.push('snaps')
  sim.cabinBody.setNextKinematicTranslation(cabinSeat(winch, UPPER))
  sim.barrier.setEnabled(winch.s !== WINCH.bank)
  if (sim.aboard === null) return
  // After a miss the hero holds on until it is dark.
  holdOn(sim, WINCH.x, sim.aboard, winch)
  if (winch.state !== 'open' || !events.includes('docks')) return
  winch.tired = true
  sim.aboard = null
  letDown(sim)
}

export const place = {
  bodies: ['cabinBody', 'scalesBody'],
  camera: {
    whole: [
      { x: SCALES.x + 0.6, from: SCALES.x - 1.4, to: SCALES.x + 0.9 },
      { x: WINCH.x - 1.6, from: WINCH.x + WINCH.crank - 0.4, to: WINCH.x + 3 },
    ],
    far: [-Infinity, Infinity], across: [15, 0.6, 0.86], level: [WINCH.x - 10.8, WINCH.x + 2.4, () => UPPER + 1.3],
  },
  create({ slab, moving, tasks }) {
    const winch = createWinch(tasks.winch), scales = createScales(), cabin = cabinSeat(winch, UPPER), floor = scalesSeat(scales, UPPER)
    const { x0, x1, h } = WINCH.sill
    slab(WINCH.x + (x0 + x1) / 2, UPPER + WINCH.bank - h / 2, x1 - x0, h)
    // The bar at the edge of the bank keeps everybody from the empty shaft.
    const barrier = slab(WINCH.x + WINCH.half + 0.25, UPPER + WINCH.bank + 1.3, 0.1, 2.6)
    return {
      winch, scales, barrier, cabinBody: moving(cabin.x, cabin.y, WINCH.half * 2, WINCH.h), scalesBody: moving(floor.x, floor.y, SCALES.half * 2, SCALES.h),
      // How far from the middle of the cabin or of the scales the hero holds on.
      aboard: null, weighed: null,
    }
  },
  risers: ({ cabinBody, winch, scalesBody, scales }) => [[cabinBody, winch], [scalesBody, scales]],
  handles(sim, reaches) {
    const { scales, tasks } = sim
    if (ridesScales(sim)) return scales.state === 'ready' && Math.abs(offMiddle(sim, SCALES.x)) < SCALES.room ? 'platform' : null
    if (tasks.winch.state !== 'set') return null
    if (ridesCabin(sim)) return 'cord'
    return reaches(WINCH.x + WINCH.crank) ? 'winch' : null
  },
  work: {
    platform(sim) {
      sim.weighed = offMiddle(sim, SCALES.x)
      startScales(sim.scales)
    },
    winch: (sim) => takeHold(sim, 'winch'),
    cord(sim) {
      sim.aboard = clamp(offMiddle(sim, WINCH.x), -WINCH.stand, WINCH.stand)
      startWinch(sim.winch, sim.tasks.winch.set)
      pullCord(sim, 'winch')
    },
  },
  run(sim) {
    runScales(sim)
    runCabin(sim)
  },
}
