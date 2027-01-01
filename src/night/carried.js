import { DRUM, stepDrum } from './drum.js'
import { STAR, pullOf, stepStar } from './star.js'
import { smooth } from './look/ease.js'
import { DT, G } from './units.js'
import { PLAYER } from './world.js'

// How a hero who is carried by a machine is shown. Null means that the child walks or jumps as on the ground, `walks` that they
// do so while their hands are `busy`. Otherwise `act` names what the child does, see `look/polework.js` and `look/drumwork.js`:
// `v` is the speed, `pull` what draws at everything, `air` the wind of the flight, `angle` the turn of the body.
// All places are seen from the middle of the body.

// The pole is so much nearer to the star than the middle of the child, and the hands at the bough are so high above it.
const BAR = 0.16, GRIP = 0.56
// The middle of the child above the feet, and how high above the middle raised hands take the pole.
const TALL = PLAYER.half + PLAYER.radius, RAISED = 0.47
// The air takes less hold of the clothes than it would in the open: the flight has to look calm.
const WIND = { slide: 0.75, star: 0.32, fall: 1.3, drum: 0.6 }

// Lets a copy of a machine run on until it does something else: `what` that is, in how many seconds, and the machine `then`.
// Null when nothing comes so soon.
function foresee(copy, step, within) {
  const { state } = copy
  for (let left = DT; left < within; left += DT) {
    const event = step(copy, 0, DT)
    if (event || copy.state !== state) return { what: event ?? copy.state, left, then: copy }
  }
  return null
}
const windOf = ({ x, y }, share) => ({ x: -x * share, y: -y * share })
// The same arrow in the frame of a body that is turned.
export const turned = ({ x, y }, angle) => {
  const c = Math.cos(angle), s = Math.sin(angle)
  return { x: x * c + y * s, y: y * c - x * s }
}

// Whoever flies leans back to see the star, and is upright again when a pole comes. Whoever has lost it turns over slowly on
// the way down.
function turnByStar({ x, y, flight }) {
  const r = Math.hypot(x, y), lost = Math.max(0, r - STAR.far - 0.45), upright = y > 0 ? smooth((Math.abs(x) - 2.7) / 0.9) : 0
  return (0.5 * Math.min(1, r / 3) * x * y * (1 - upright)) / r ** 2 - flight.side * 0.3 * lost ** 1.2
}
export function frameByStar(star) {
  if (star.state === 'free') return null
  const { state, side, x, y, vx, vy, last, from } = star, flies = state === 'flight' || (state === 'gone' && last.why !== 'burns')
  const angle = flies ? turnByStar(star) : 0, v = { x: vx, y: vy }, pull = pullOf(x, y, star.gm), light = state === 'flight' || state === 'gone'
  const place = (px, py) => Object.values(turned({ x: px - x, y: py - y }, angle)), own = Math.sign(x || side)
  // The body can be turned a little, so the pole is not where its end is.
  const [end, low] = place(own * (STAR.far - BAR), 0), bar = end + (RAISED - low) * Math.tan(angle)
  const comes = state === 'hold' || state === 'gone' || state === 'tug' ? null : foresee({ ...star, way: [], glow: null, flight: { ...star.flight } }, stepStar, 0.7)
  return {
    act: state, angle, side, comes, why: last?.why,
    v: turned(v, angle), pull: turned({ x: pull.x, y: light ? pull.y : pull.y - G }, angle), air: turned(windOf(v, WIND[state] ?? WIND.star), angle),
    // The nearest pole at the height of raised hands and its lower end, the star, where one stands on the nearest bank, and
    // the cord of the step.
    pole: [bar, low], star: place(0, 0), bank: place(own * STAR.bank, STAR.step - TALL),
    cord: place(own * (STAR.far - BAR - STAR.cord.x), star.seat + STAR.cord.y),
    // How many places of the hands the child is above the lowest one, `base`, and at which the way has begun.
    up: (y - star.base) / STAR.step, start: ((from?.y ?? 0) - star.base) / STAR.step, base: star.base,
  }
}

// Neither a hop of the drum nor the top of the flight changes what the child does.
const nextOnDrum = (...step) => stepDrum(...step).find((event) => event !== 'thud' && event !== 'tops')
const BUSY = ['stamp', 'fall', 'blow', 'fly', 'hang']
export function frameOnDrum(drum) {
  const { state, x, vx, vy, feet, slipped, bend } = drum
  if (state === 'step') return { walks: true, busy: true }
  if (!BUSY.includes(state)) return null
  const comes = state === 'fly' ? foresee({ ...drum }, nextOnDrum, 0.7) : null, v = { x: vx, y: vy }
  return {
    act: state, angle: 0, busy: true, comes, v, pull: { x: 0, y: -G }, air: windOf(v, WIND[state] ?? WIND.drum),
    // The bough above the middle of the body, and how far along it the child is.
    bough: DRUM.bough + bend - feet + GRIP, along: x, slipped,
  }
}
