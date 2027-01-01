import { judge, pullCord } from '../attempt.js'
import { BALLS, createBalls, stepBalls, trySwing } from '../balls.js'
import { FEET, carryBy, letDown, rides } from '../carry.js'
import { frameOnDrum } from '../carried.js'
import { DRUM, createDrum, letGoBough, pullDrum, seatOnDrum, stepDrum } from '../drum.js'
import { createIrons, ironHandle, moveIron, stepIrons } from '../irons.js'
import { DT } from '../units.js'
import { UPPER } from '../world.js'

// How thick the part of the drum is that carries whoever stands on it. Nobody gets under it when it hangs above the bank.
export const HIDE = 0.5
const drumSeat = ({ y }) => ({ x: DRUM.x, y: DRUM.low + y - HIDE / 2 })
const ALOFT = ['pull', 'step', 'stamp', 'fall', 'blow', 'fly', 'hang']
// The hands are at the bough, on it for good or not, or the flight is over.
const DECIDES = ['bough', 'slipped', 'tops']
function run(sim) {
  const { drum, input, tasks } = sim, events = stepDrum(drum, input.dir, DT)
  sim.events.push(...events)
  if (tasks.drum.state === 'runs' && events.some((event) => DECIDES.includes(event))) judge(sim, 'drum')
  sim.drumBody.setNextKinematicTranslation(drumSeat(drum))
  if (ALOFT.includes(drum.state)) carryBy(sim, seatOnDrum(drum, FEET), frameOnDrum(drum))
  else if (events.includes('landed') || events.includes('over')) {
    sim.carried = seatOnDrum(drum, FEET)
    letDown(sim)
  }
  sim.events.push(...stepBalls(sim.balls, DT))
  stepIrons(sim, sim.drumIrons)
}

const LEVEL = 1.5
export const place = {
  bodies: ['drumBody'],
  camera: {
    // From the irons to the cliff.
    whole: { x: DRUM.x - 0.5, from: DRUM.x + DRUM.rack - 1.6, to: DRUM.x + 3.6 }, far: [-Infinity, DRUM.x + 6], level: [-Infinity, DRUM.x + 3.6, () => LEVEL],
    across: [14.4, 0.5, 0.86],
  },
  create({ moving, tasks }) {
    const drum = createDrum(tasks.drum), { x, y } = drumSeat(drum)
    return { drum, drumBody: moving(x, y, DRUM.half * 2, HIDE), balls: createBalls(), drumIrons: createIrons('drum', DRUM.x + DRUM.rack, UPPER, tasks.drum) }
  },
  // Whoever has solved the night can pull again and gets up in the same way.
  handles(sim, reaches) {
    const { drum, tasks, balls } = sim
    if (rides(sim, sim.drumBody)) return drum.state === 'ready' && ['set', 'won'].includes(tasks.drum.state) ? 'cord' : null
    return ironHandle(sim, sim.drumIrons) ?? (balls.state === 'held' && reaches(BALLS.x - BALLS.post) ? 'balls' : null)
  },
  work: {
    balls: ({ balls }) => { trySwing(balls) },
    iron: (sim) => moveIron(sim, sim.drumIrons),
    cord(sim) {
      const { drum, tasks, player } = sim
      pullDrum(drum, tasks.drum.set, player.translation().x - DRUM.x)
      if (tasks.drum.state === 'set') pullCord(sim, 'drum')
      else {
        sim.tried = 'drum'
        sim.events.push('pulled')
      }
    },
  },
  letGo({ drum, events }) {
    if (letGoBough(drum)) events.push('loose')
    return false
  },
  run,
}
