import { judge, pullCord } from '../attempt.js'
import { CLOCK, PEBBLE, createClock, ferryX, pushPebble, ringBell, startClock, stepClock } from '../clock.js'
import { takeHold } from '../dial.js'
import { DT, towards } from '../units.js'
import { AT, endOf } from '../way.js'

const { deck, water, end, over, bank, half, freeboard, hull, gangway: { long, thick } } = CLOCK
// So fast, in m/s, the rope follows the notches.
const ROPE_SPEED = 3
const JETTY = 0.16
const ferrySeat = (clock) => ({ x: ferryX(clock), y: deck - freeboard - hull / 2 })
// The gangway turns on its lower edge; at last its other end lies on the ferry.
const LIES = Math.asin((thick - freeboard) / long)
const gangwaySeat = ({ gangway }) => {
  const angle = LIES + (gangway * (Math.PI / 2 - LIES)) / (Math.PI / 2), c = Math.cos(angle), s = Math.sin(angle)
  return { x: end + (c * long) / 2 + (s * thick) / 2, y: deck + (s * long) / 2 - (c * thick) / 2, angle }
}

function run(sim) {
  const { clock, tasks: { clock: task } } = sim, { x } = sim.player.translation()
  clock.length = towards(clock.length, task.set, ROPE_SPEED * DT)
  const events = stepClock(clock, x > AT.clock && x < endOf('clock'), DT), { x: gx, y: gy, angle } = gangwaySeat(clock)
  sim.events.push(...events)
  sim.ferryBody.setNextKinematicTranslation(ferrySeat(clock))
  sim.gangwayBody.setNextKinematicTranslation({ x: gx, y: gy })
  sim.gangwayBody.setNextKinematicRotation(angle)
  // A hook that has come too early waits for the ferry, so that one sees by how much.
  if (task.state === 'runs' && ['hooked', 'struck', 'passed'].includes(clock.state)) judge(sim, 'clock')
}

export const place = {
  bodies: ['ferryBody', 'gangwayBody'],
  camera: {
    whole: [
      { x: PEBBLE.x + 1.6, from: PEBBLE.x - 1.5, to: PEBBLE.x + 0.4, fits: 13 },
      { x: CLOCK.x + 14.75, from: CLOCK.x + 9.5, to: CLOCK.x + 20.5, fits: 15 },
    ],
    far: [AT.clock + 6, endOf('clock')], level: [AT.clock + 5, endOf('clock'), (y) => Math.min(y, deck + 0.6) + 0.5], across: [17.6, 0.6, 0.72],
  },
  create({ slab, moving, tasks }) {
    const clock = createClock(tasks.clock), ferry = ferrySeat(clock), { x, y, angle } = gangwaySeat(clock)
    for (const [x0, x1] of [[water, end], [over, bank]]) slab((x0 + x1) / 2, deck - JETTY / 2, x1 - x0, JETTY)
    const gangwayBody = moving(x, y, long, thick)
    gangwayBody.setRotation(angle, true)
    return { clock, ferryBody: moving(ferry.x, ferry.y, half * 2, hull), gangwayBody }
  },
  handles({ clock, tasks }, reaches) {
    if (reaches(PEBBLE.hand) && (clock.pebble.state === 'rests' || clock.pebble.shown !== null)) return 'pebble'
    if (tasks.clock.state !== 'set') return null
    if (reaches(CLOCK.crank)) return 'length'
    // The cord does not give until the ferry is at its start again.
    if (clock.state !== 'home') return null
    return reaches(CLOCK.bell) ? 'ferrybell' : reaches(CLOCK.cord) ? 'cord' : null
  },
  work: {
    pebble: ({ clock }) => { pushPebble(clock) },
    ferrybell: ({ clock }) => { ringBell(clock) },
    length: (sim) => takeHold(sim, 'clock'),
    cord(sim) {
      startClock(sim.clock, sim.tasks.clock.set)
      pullCord(sim, 'clock')
    },
  },
  run,
}
