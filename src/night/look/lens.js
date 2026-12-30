import { G } from '../units.js'
import {
  CRATE_BANK, LEDGE, UPPER, BRIDGE, PLATE, LEVER, PLAYER, BRIDGE_LIMIT, PLATE_LIMIT, GATE0, GATE1, BUTTON, CORRIDOR, OPEN_TIME, area,
} from '../world.js'
import { leverArm } from '../sim.js'
import { drumView } from '../camera.js'
import { inCabin } from '../machines.js'
import { CART, cartSeat } from '../cart.js'
import { WAGONS } from '../wagons.js'
import { THROW, FALL_TIME, bucketFloor } from '../throw.js'
import { SLOPE, slopeLength, pullAlong } from '../slope.js'
import { SWING, seat, ownPeriod, beamShift } from '../swing.js'
import { STAR, pullOf, roundSpeed } from '../star.js'
import { DRUM, blowOf, massOf } from '../drum.js'
import { WHEEL, floorForce, hookAngle, riderOf } from '../wheel.js'
import { number, newtons } from '../lessons.js'
import { CHALK } from './chalk.js'
import { clamp, during, mix } from './ease.js'
import { DRIVE_FROM } from './haul.js'
import { createSlate } from './slate.js'
import { upperRun } from './wheel.js'

const PUSH = '#ffd27a', FRICTION = '#ff9f6b', WEIGHT = '#8cc6ff', SPEED = '#9ff0b4'
// Metres of an arrow for one newton, and for one metre per second in a flight.
const FORCE_SCALE = 0.6 / 300, FLIGHT_SCALE = 0.17
const signed = (v) => `${v > 0 ? '+' : ''}${number(v)}`
const thing = (sim, id) => sim.things.find((t) => t.id === id)
const at = ({ poses }, { body }) => poses.get(body)

function beltSpeeds({ p, view, row, seen, wide, thumbs, text, arrow }, list) {
  for (const b of list) {
    const x = Math.max(b.x0 + 1.4, Math.min(b.x1 - 1.4, p.x)), v = b.speed, moving = Math.abs(v) > 0.05
    const words = moving ? `лента ${signed(v)} м/с` : 'лента стоит', aside = thumbs(b.top - 0.93)
    // The words of a belt that leaves the view must not run into the words of the next one.
    const room = Math.min(b.x1, view.right - aside) - Math.max(b.x0, view.left + aside)
    if (room >= Math.min(wide(words, 0.26), b.x1 - b.x0)) text(x, b.top - 0.8, words, { color: moving ? SPEED : CHALK, size: 0.26 })
    if (moving && seen(x)) arrow(x - v * 0.25, b.top - 0.8 - 0.32 * row, v * 0.5, 0, SPEED)
  }
}
const inLantern = ({ sim, p, text }, y) =>
  sim.lantern?.kind === 'speed' && text(p.x, y, `в фонаре ${signed(sim.lantern.amount)} м/с`, { color: SPEED, size: 0.26 })
// One mark per second and the metres between them.
function secondMarks({ sim, row, text, strokes, dots }, y) {
  const { of, marks } = sim.trail ?? { marks: [] }, places = of === 'cart' ? marks.map((s) => CART.x + s) : marks
  if (!places.length) return
  const gaps = places.slice(1).map((x, i) => [places[i], x])
  strokes(gaps.filter(([a, b]) => Math.abs(b - a) > 0.25).map(([a, b]) => [[a + 0.1, y], [b - 0.1, y]]), PUSH, 0.016)
  dots(places.map((x) => [x, y]), 0.06, PUSH)
  for (const [a, b] of gaps) if (b - a > 0.6) text((a + b) / 2, y - 0.24 * row, `${number(b - a)} м`, { color: PUSH, size: 0.21 })
}

function belts(o) {
  const { sim, p, view, row, text } = o, from = BUTTON.x + BUTTON.w / 2, above = (i) => p.y + 1.02 + 0.38 * i * row
  beltSpeeds(o, sim.belts.filter((b) => !b.top))
  if (p.x > -67) {
    o.strokes([[[from, -1.5], [GATE0.x, -1.5]], ...[from, GATE0.x].map((x) => [[x, -1.4], [x, -1.6]])])
    text(Math.max(from + 2, Math.min(GATE0.x - 2, view.left + (view.right - view.left) * 0.55)), -1.8, `до ворот ${number(CORRIDOR)} м`, { size: 0.26 })
  }
  secondMarks(o, -2.2)
  const over = sim.belt?.speed ?? 0, own = sim.player.linvel().x - over
  const total = Math.abs(own) > 0.3 && Math.abs(over) > 0.05
    ? `${number(own)} ${over > 0 ? '+' : '−'} ${number(Math.abs(over))} = ${number(own + over)} м/с`
    : `${number(Math.abs(own + over))} м/с`
  if (Math.abs(own + over) > 0.05) text(p.x, above(0), total, { size: 0.26 })
  if (sim.onButton) text(p.x, above(1), `ворота ждут ${OPEN_TIME} с`, { color: PUSH, size: 0.26 })
  else if (sim.timer) text(p.x, above(1), `ворота закроются через ${number(sim.timer)} с`, { color: PUSH, size: 0.26 })
  inLantern(o, above(2))
}

function cart(o) {
  const { sim, row, text, strokes, arrow } = o, { state, v, s, last, brakeFrom } = sim.cart, { x } = cartSeat(sim.cart)
  const metres = Array.from({ length: CART.goal + 1 }, (_, m) => m), shoe = at(o, thing(sim, 'shoe'))
  strokes(metres.map((m) => [[CART.x + m, -0.06], [CART.x + m, m % 3 ? -0.16 : -0.26]]))
  for (const m of metres) if (m % 3 === 0) text(CART.x + m, -0.46, `${m}`, { size: 0.24, color: m === CART.goal ? PUSH : CHALK, still: true })
  arrow(CART.x + CART.goal, 2.6, 0, -0.6, PUSH)
  text(CART.x + CART.goal, 2.8, 'остановка здесь', { color: PUSH, size: 0.24 })
  // Above the head of whoever pushes the brake, but never over the rider who passes it.
  const share = clamp((Math.abs(x - shoe.x) - 1.3) / 0.6)
  text(shoe.x, shoe.y + 1.2, `тормоз на ${number(shoe.x - CART.x)} м`, { color: FRICTION, size: 0.24, share })
  secondMarks(o, -1)
  const top = CART.railY - 0.62, braking = brakeFrom !== null
  if (state === 'run') {
    const a = braking ? -CART.brake : CART.boost, color = braking ? FRICTION : SPEED
    text(x, top, `${number(v)} м/с`, { size: 0.3 })
    text(x, top - 0.36 * row, `${signed(a)} м/с за секунду`, { color, size: 0.24 })
    arrow(x, CART.top + 1.47, a * 0.35, 0, color)
  } else if (state === 'stopped') {
    text(x, top, `встала на ${number(s)} м`, { size: 0.26 })
    if (last?.hit > CART.softHit) text(x, top - 0.36 * row, blow(last.hit, CART.softHit), { color: FRICTION, size: 0.26 })
  } else if (state === 'ready') {
    text(x, -1.2, `разгон +${number(CART.boost)} м/с за секунду`, { color: SPEED, size: 0.24, align: 'left' })
    text(x, -1.2 - 0.35 * row, `после тормоза −${CART.brake} м/с за секунду`, { color: FRICTION, size: 0.24, align: 'left' })
    if (last) text(x, top, `в прошлый раз: ${last.hit > CART.softHit ? blow(last.hit, CART.softHit) : `встала на ${number(last.at)} м`}`, { size: 0.24 })
  }
}
const blow = (hit, limit) => `удар ${number(hit, 2)} м/с, можно до ${number(limit)}`

function crate(o) {
  const { sim, row, text, strokes, arrow } = o, { face } = sim, box = thing(sim, 'crate'), c = at(o, box)
  const v = box.body.linvel().x, moves = Math.abs(v) > 0.06, edge = CRATE_BANK.x1, low = { color: FRICTION, size: 0.17 }
  strokes([0.5, 1, 1.5, 2].map((d) => [[edge - d, -0.06], [edge - d, d % 1 ? -0.14 : -0.2]]))
  for (const d of [1, 2]) text(edge - d, -0.34, `${d} м`, { size: 0.17, still: true })
  strokes([[[LEDGE.x0 + 0.14, 0], [LEDGE.x0 + 0.14, LEDGE.top - 0.05]]])
  text(LEDGE.x0 + 0.24, 0.95, 'уступ 1,9 м', { align: 'left', size: 0.17 })
  text(c.x, c.y + 0.76, `${box.mass} кг`)
  if (moves) text(c.x, c.y + 0.76 + 0.26 * row, `${number(Math.abs(v))} м/с`)
  const limit = box.grip * box.weight * G, push = sim.pushed === box ? Math.round(sim.push / 10) * 10 : 0
  const side = c.x - face * box.size / 2, behind = { size: 0.17, align: face > 0 ? 'right' : 'left' }
  if (push > 15) {
    arrow(side - face * push * FORCE_SCALE, c.y - 0.05, face * push * FORCE_SCALE, 0, PUSH)
    text(side - face * 0.75, c.y + 0.16, `толчок ${newtons(push)}`, { ...behind, color: PUSH })
  } else if (moves && sim.pushed === box) text(side - face * 0.75, c.y + 0.16, 'едет сам, толкать не нужно', behind)
  const friction = moves ? limit : Math.min(limit, push)
  if (friction > 15) {
    arrow(c.x, c.y - 0.62, -(moves ? Math.sign(v) : face) * friction * FORCE_SCALE, 0, FRICTION)
    text(c.x, c.y - 1.15, moves ? `трение ${newtons(limit)}` : `трение держит, предел ${newtons(limit)}`, low)
  } else if (!box.grip) text(c.x, c.y - 1.15, 'трения нет', low)
}

function weight(o) {
  // The words of the bridge are already there when its first boards come into view.
  const { sim, view, row, text, arrow } = o, middle = Math.min((BRIDGE.x0 + BRIDGE.x1) / 2, Math.max(BRIDGE.x0 + 0.4, view.right - 1))
  for (const t of [thing(sim, 'boulder'), thing(sim, 'box')]) {
    const c = at(o, t), force = t.weight * G
    text(c.x, c.y + t.size / 2 + 0.2, `масса ${t.mass} кг`, { size: 0.18 })
    arrow(c.x, c.y - t.size / 2, 0, -Math.min(1.5, force * FORCE_SCALE * 0.25), WEIGHT)
    text(c.x + 0.16, c.y - t.size / 2 - 0.35, `вес ${newtons(force)}`, { color: WEIGHT, size: 0.18, align: 'left' })
  }
  const limit = newtons(BRIDGE_LIMIT * G), gave = sim.broken && `мост не выдержал: ${newtons(sim.broken.load * G)} при пределе ${limit}`
  if (sim.bridge) text(middle, BRIDGE.top - 0.5, `мост держит ${limit}, сейчас ${newtons(sim.bridgeLoad * G)}`)
  else if (gave) text(middle, BRIDGE.top + 0.5, gave, { color: FRICTION, size: 0.24 })
  text(PLATE.x, PLATE.top - 0.5 - 0.45 * row, `плите нужно ${newtons(PLATE_LIMIT * G)}, сейчас ${newtons(sim.plateLoad * G)}`, { color: sim.pressed ? PUSH : CHALK })
}

function lever(o) {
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

const weightsOn = (mass, base) => (mass > base ? ` + гири ${mass - base} = ${mass}` : '')
function wagonForces({ sim, row, text, arrow }, a, b) {
  const { own, other, state, time, pushTime } = sim.wagons, top = WAGONS.top
  if (state === 'push') {
    const length = WAGONS.force * FORCE_SCALE * 1.4
    arrow(a - length / 2, top - 0.42, length, 0, PUSH)
    arrow(b + length / 2, top - 0.42, -length, 0, PUSH)
  }
  if (state === 'push' || (state === 'run' && time < pushTime + 1.4)) {
    const blow = `${WAGONS.force} Н${state === 'run' ? ` × ${number(pushTime)} с` : ''}`
    for (const x of [a, b]) text(x, top + 1.72, blow, { color: PUSH, size: 0.3 })
  }
  const below = top - 0.75 - 0.37 * row
  for (const [x, { s, v }, side] of [[a, own, 1], [b, other, -1]]) {
    if (state === 'back' && s) text(x, below, 'канат тянет обратно', { size: 0.24 })
    if (state !== 'run' || Math.abs(v) < 0.03) continue
    text(x, below, `${number(Math.abs(v), 2)} м/с`, { color: SPEED, size: 0.28 })
    arrow(x - side * v * 0.3, below - 0.3 * row, side * v * 0.6, 0, SPEED)
  }
}
function push(o) {
  const { sim, poses, p, text, span } = o, { wagons } = sim, { own, other } = wagons, top = WAGONS.top
  const a = poses.get(sim.ownBody).x, b = poses.get(sim.otherBody).x, rides = sim.groundBody?.handle === sim.ownBody.handle
  const waits = wagons.state === 'ready' || wagons.state === 'back'
  for (const t of sim.things) if (waits && t.ballast && at(o, t).y > top + 1) text(at(o, t).x, at(o, t).y + 0.42, `${t.mass} кг`, { size: 0.24 })
  const under = { size: 0.24, still: true }, wagon = `вагонетка ${WAGONS.mass.own}`
  const mine = rides ? `ты ${PLAYER.mass} + ${wagon} = ${own.mass} кг` : `${wagon} кг`
  const empty = own.mass - (rides ? PLAYER.mass : 0) === WAGONS.mass.own
  text(a - WAGONS.half + 0.2, top - 0.75, empty ? mine : `вместе ${own.mass} кг`, { ...under, align: 'left', before: DRIVE_FROM })
  // In big letters the whole sum does not fit under the wagon.
  const load = o.row > 1 ? other.mass : `вагонетка ${WAGONS.mass.other}${weightsOn(other.mass, WAGONS.mass.other)}`
  text(b + WAGONS.half - 0.2, top - 0.75, `${load} кг`, { ...under, align: 'right' })
  wagonForces(o, a, b)
  const step = sim.player.linvel().x - own.v
  if (wagons.state === 'run' && !wagons.docked && rides && Math.abs(step) > 0.5) text(p.x, p.y + 1.1, 'шаг толкает вагонетку назад', { color: PUSH, size: 0.24 })
  const right = WAGONS.ownX + WAGONS.half, left = WAGONS.otherX - WAGONS.half, y = top - 1.95
  span(right, right + WAGONS.toGate, y, `до ворот ${WAGONS.toGate} м`)
  span(left, left - WAGONS.toBell, y, `до колокола ${WAGONS.toBell} м`)
  // A mark for every second on both lines: the same time, different metres.
  if (wagons.marks.length) o.dots(wagons.marks.flatMap(([s, r]) => [[right + s, y], [left - r, y]]), 0.07, PUSH)
  if (wagons.timer) text(GATE1.x - 1, top + 3.1, `ворота закроются через ${number(wagons.timer)} с`, { color: PUSH, size: 0.28, align: 'right' })
}

// The box fits into the bucket with this much to spare on each side.
const SPARE = (THROW.bucket.to - THROW.bucket.from - THROW.size) / 2
function flightResult({ v }) {
  const far = v * FALL_TIME, miss = far - THROW.reach
  const end = Math.abs(miss) <= SPARE ? '' : miss < 0 ? `, недолёт ${number(-miss)} м` : `, перелёт ${number(miss)} м`
  return `${number(v)} м/с × ${number(FALL_TIME)} с = ${number(far)} м${end}`
}
function thrower(o) {
  const { sim, p, text, arrow } = o, { flight, last } = sim.thrower, cargo = thing(sim, 'cargo'), box = at(o, cargo), v = cargo.body.linvel()
  const start = THROW.edge + THROW.size / 2, half = THROW.size / 2, fast = { color: SPEED, size: 0.26, align: 'left' }
  beltSpeeds(o, sim.belts.filter((b) => b.top && (b.id !== 'thrower' || p.x > 70)))
  inLantern(o, p.y + 1.1)
  o.height(THROW.edge + 0.5, THROW.top, bucketFloor, `${number(THROW.drop, 2)} м`)
  o.span(start, start + THROW.reach, bucketFloor - 0.8, `до ковша ${number(THROW.reach)} м`)
  if (!flight) return
  // A dot every tenth of a second: even steps forward, growing steps down.
  o.dots(flight.dots.map(([x, y], i) => [x, y, i % 2 ? 0.6 : 1]), 0.06, PUSH)
  if (flight.done) return last && text(THROW.edge + 3, THROW.top + 1.7, flightResult(last), { color: PUSH, size: 0.28 })
  arrow(box.x + half, box.y, v.x * FLIGHT_SCALE, 0, SPEED)
  arrow(box.x, box.y - half, 0, v.y * FLIGHT_SCALE, SPEED)
  text(box.x + half + v.x * 0.07, box.y + 0.36, `${number(v.x)} м/с`, fast)
  if (v.y < -0.8) text(box.x + 0.15, box.y - half + v.y * FLIGHT_SCALE + 0.05, `${number(-v.y)} м/с`, fast)
}

function slope(o) {
  const { sim, view, row, text, arrow } = o, { lift } = sim, { topX, floor, height: rise } = SLOPE, length = slopeLength(lift), pull = pullAlong(lift)
  o.span(topX - lift.foot, topX, floor - 0.35, `${number(lift.foot, 2)} м`)
  o.height(topX, floor, floor + rise, `${number(rise)} м`, { align: 'right', at: 0.13 })
  // The cart comes down to where this word stands.
  if (lift.s < 0.4) text(topX - lift.foot * 0.62 - 0.4 * row, floor + rise * 0.38 + 0.35, `склон ${number(length, 2)} м`, { size: 0.26, align: 'right' })
  const ux = -lift.foot / length, uy = -rise / length, along = SLOPE.cartAt + lift.s, above = 0.35
  const cx = topX + ux * along + uy * above, cy = floor + rise + uy * along - ux * above, heavy = SLOPE.cart * G, scale = 0.9 / heavy
  arrow(cx, cy, 0, -heavy * scale, WEIGHT)
  // The word stands under its arrow, but not on the post, and at the foot of the slope beside the arrow, not on the measure.
  const under = cy - heavy * scale - 0.2, low = under < floor + 0.2, weight = { color: WEIGHT, size: 0.24 }
  if (low) text(cx + 0.2, floor + 0.28, `вес ${newtons(heavy)}`, { ...weight, align: 'left' })
  else text(Math.min(cx + 0.65, topX - 0.15), under, `вес ${newtons(heavy)}`, { ...weight, align: 'right' })
  arrow(cx, cy, ux * pull * scale, uy * pull * scale, PUSH)
  text(cx - 0.75, cy + 0.65, `вдоль склона ${newtons(pull)}`, { color: PUSH, size: 0.26, align: 'right' })
  cabin(o)
  const x = view.wide ? BESIDE : topX - 0.75, side = { align: view.wide ? 'left' : 'right', still: view.wide }, limitY = floor + rise + 2.1
  const over = (value, line = 1) => text(x, limitY - 0.36 * row * line, value, { color: FRICTION, size: 0.26, ...side })
  text(x, limitY, `${row > 1 ? '' : 'верх выдержит '}удар до ${number(SLOPE.softHit)} м/с`, { size: 0.24, ...side })
  if (lift.hit > SLOPE.softHit) over(`удар ${number(lift.hit, 2)} м/с`)
  else if (lift.last && lift.state === 'ready') {
    over(`прошлый удар ${number(lift.last.hit, 2)} м/с`)
    over(`колодка была в ${number(lift.last.foot, 2)} м`, 2)
  }
}
// Where the words right of the shaft begin.
const BESIDE = SLOPE.liftX + SLOPE.half + 0.65
// The words go up beside the cabin; where there is no room for them, they stand on the dark ground under the lift.
function cabin({ sim, view, row, seen, text }) {
  const { lift } = sim, both = PLAYER.mass + SLOPE.cabin, rides = inCabin(sim), { wide } = view
  if (!wide && !seen(SLOPE.liftX)) return
  const place = wide ? { x: BESIDE, y: SLOPE.floor + lift.s + 0.75, step: 0.4 * row, align: 'left' }
    : { x: view.right - 0.35, y: Math.max(SLOPE.floor - 1.35, Math.max(view.bottom, view.low) + 0.4 * row + 0.2), step: -0.4 * row, align: 'right' }
  const how = { align: place.align, still: wide && !rides }
  const write = (line, value, color, size = 0.24) => text(place.x, place.y + place.step * line, value, { color, size, ...how })
  if (rides) write(0, `${wide && row > 1 ? 'вместе' : `ты ${PLAYER.mass} + кабина ${SLOPE.cabin} =`} ${both} кг: ${newtons(both * G)}`, WEIGHT)
  else if (lift.state !== 'back') write(0, `кабина ${SLOPE.cabin} кг: ${newtons(SLOPE.cabin * G)}`, WEIGHT)
  else write(0, 'лебёдка тянет вагонетку обратно')
  if (lift.state === 'run') write(1, `${number(lift.v)} м/с`, SPEED, 0.3)
  if (lift.weak) write(1, 'не поднимает', FRICTION, 0.28)
}

function swing({ sim, row, text, strokes }) {
  const { length } = sim.swing, end = seat(sim.swing), own = ownPeriod(length), y = SWING.pivotY + 0.82
  const above = { size: 0.24, clear: y + 0.34 * row }
  // Measured beside the rope, so that the line does not go through the child, and written near the seat, where no hint covers it.
  const beside = SWING.half + 0.16, top = [SWING.x + beamShift(sim.swing) + beside, SWING.pivotY], foot = [end.x + beside, end.y]
  strokes([[top, foot], ...[top, foot].map(([x, at]) => [[x - 0.1, at], [x + 0.1, at]])])
  text(mix(top[0], foot[0], 0.8) + 0.18, mix(top[1], foot[1], 0.8), `${number(length)} м`, { align: 'left', size: 0.26 })
  text(SWING.x, y + 0.34 * row, `толчок раз в ${number(SWING.period)} с`, above)
  text(SWING.x, y, `свой период качелей ${number(own)} с`, { ...above, color: Math.abs(own - SWING.period) < 0.1 ? PUSH : CHALK })
}

// How the last flight from the wheel ended, for whoever stands before it again.
function flightFrom({ wheel, path }) {
  const { why, v } = wheel.last, slow = Math.sqrt(G * WHEEL.r)
  if (why === 'slips') return `вверху ${number(v)} м/с мало: нужно не меньше ${number(slow)} м/с`
  if (why === 'floor') return `пол не выдержал: при ${number(v)} м/с нужно ${newtons(PLAYER.mass * (v ** 2 / WHEEL.r + G))}`
  if (!path?.done) return null
  if (Math.abs(path.v.x) > v * 0.3) return `${number(v)} м/с, но касательная смотрит ${path.v.x < 0 ? 'влево' : 'в стену'}`
  return `${number(v)} м/с: взлёт на ${number(path.top - path.from.y)} м`
}
function wheel(o) {
  const { sim, p, view, row, text, strokes, arrow } = o, { wheel } = sim, { x, y, r, wall, ledge, pulleys } = WHEEL
  // The speed of a flight stands on the side of the axle: beside the wall is its measure.
  const flown = sim.player.linvel(), fast = `${number(Math.hypot(flown.x, flown.y))} м/с`, half = o.wide(fast, 0.26) / 2, beside = p.x > x ? -1 : 1
  const speedAt = [p.x + beside * (0.75 + half), p.y + 0.5]
  // The hours of the hand stand round the wheel, the chosen one in the colour of the hook. Whoever flies past and the word
  // with their speed are not written over.
  WHEEL.hours.forEach((hour, i) => {
    const a = hookAngle(hour), far = WHEEL.r + 0.92, at = [x + Math.sin(a) * far, y - Math.cos(a) * far], own = o.wide(`${hour}`, 0.26) / 2
    const meets = Math.abs(at[0] - speedAt[0]) < half + own + 0.08 && Math.abs(at[1] - speedAt[1]) < 0.5 * row
    if (sim.thrown && (meets || o.covered(p, at[0] - own, at[1], `${hour}`, 0.26))) return
    text(...at, `${hour}`, { size: 0.26, color: i === wheel.set ? PUSH : CHALK })
  })
  o.height(x + wall + 0.3, y - PLAYER.half - PLAYER.radius, y + ledge, `${number(ledge + PLAYER.half + PLAYER.radius)} м`, { at: 0.8, under: true })
  // Over the belt, and lower where the plate with the task reaches down to there. They are gone while the child flies past, and
  // while a hint takes their place.
  const belt = clamp(view.hud.y - 0.2 * row, y + 0.55 + 0.36 * row, y + 1.62 + 0.36 * row), hidden = belt + 0.13 * row > view.hud.y && view.hud.x > x - 5
  const about = [[`ремень ${number(WHEEL.belt)} м/с`, SPEED], [`шкив ${number(pulleys[wheel.choice], 2)} м`, CHALK]].map(([value, color], i) => [value, belt - 0.36 * row * i, color])
  const passed = sim.thrown && about.some(([value, at]) => o.covered(p, x - 4.05 - o.wide(value, 0.26) / 2, at, value, 0.26))
  if (!hidden && !passed) for (const [value, at, color] of about) text(x - 4.05, at, value, { color, size: 0.26 })
  const run = upperRun(wheel), long = WHEEL.belt * FLIGHT_SCALE
  arrow(run.x - (run.ux * long) / 2, run.y - (run.uy * long) / 2, run.ux * long, run.uy * long, SPEED)
  const rides = wheel.state === 'ride', { p: seat, v, frame } = riderOf(wheel), low = UPPER - 0.18 - 0.32 * row
  if (wheel.state === 'ready' || rides) {
    strokes([[[x, y], [seat.x, seat.y]]], CHALK, 0.018)
    const side = rides ? 0.25 : 0.2, part = rides ? 0.62 : 0.72
    text(mix(x, seat.x, part) + Math.cos(frame.angle) * side, mix(y, seat.y, part) + Math.sin(frame.angle) * side, `${number(r)} м`, { size: 0.26, align: rides ? 'center' : 'left' })
  }
  const force = Math.max(0, floorForce(wheel, PLAYER.mass)), now = rides ? `, сейчас ${newtons(force)}` : ''
  text(x, low, `ты ${PLAYER.mass} кг, пол ковша держит ${newtons(WHEEL.floor)}${now}`, { size: 0.26, color: rides && force > WHEEL.floor * 0.9 ? FRICTION : CHALK })
  if (rides) {
    text(x, low - 0.4 * row, `ковш ${number(wheel.speed * r)} м/с`, { color: SPEED, size: 0.28 })
    arrow(seat.x, seat.y, v.x * FLIGHT_SCALE, v.y * FLIGHT_SCALE, SPEED)
    const k = (force * FORCE_SCALE * 0.75) / r
    arrow(seat.x, seat.y, (x - seat.x) * k, (y - seat.y) * k, PUSH)
  } else if (wheel.last) {
    // For whoever has come up on the wall it stands in the dark of the wall.
    const words = flightFrom(sim), up = p.x > x + wall && p.y > y + ledge
    if (words && up) text(x + wall + 0.5, Math.max(y + 0.1, view.bottom + 0.3 * row), words, { size: 0.26, color: PUSH, align: 'left', still: true })
    else if (words) text(x, low - 0.4 * row, words, { size: 0.26, color: PUSH })
  }
  if (!sim.path) return
  // The straight way that begins where the floor has opened, and the flight that gravity bends away from it.
  const { from, v: off, dots } = sim.path, speed = Math.hypot(off.x, off.y)
  strokes([[[from.x, from.y], [from.x + (off.x / speed) * 2.3, from.y + (off.y / speed) * 2.3]]], SPEED, 0.016)
  o.dots(dots.map(([px, py], i) => [px, py, i % 2 ? 0.6 : 1]), 0.055, PUSH)
  if (sim.thrown) text(...speedAt, fast, { color: SPEED, size: 0.26 })
}

// How the last flight round the star went on.
const ENDS = { burns: 'звезда притянула', back: 'звезда вернула назад', caught: 'ровно полкруга', hits: 'унесло в стену', deep: 'унесло в глубину' }
function star(o) {
  const { sim, p, view, row, text, strokes, arrow } = o, { star } = sim, { x, y, far, pebble } = STAR, { state, side, last, way } = star
  // How strong the pull is on the way of the pebble can be read, on the way of the child it has to be found.
  const near = [x + pebble * 0.82, y - pebble * 0.57], known = star.known ? `${number(-pullOf(far, 0).x)} м/с²` : '?'
  const words = [
    [near[0] + 0.15, near[1] - 0.1, `2 м: ${number(-pullOf(pebble, 0).x)} м/с²`, CHALK],
    [near[0] + 0.15, near[1] - 0.1 - 0.34 * row, `камешек ${number(roundSpeed(pebble))} м/с`, SPEED],
    [x + 0.15, y - far * 0.8, `4 м: ${known}`, CHALK],
  ]
  strokes([[[x, y], near], [[x, y], [x, y - far]]], CHALK, 0.014)
  // A word is gone while the child flies past it.
  for (const [left, middle, value, color] of words)
    if (state !== 'flight' || !o.covered(p, left, middle, value, 0.25)) text(left, middle, value, { size: 0.25, align: 'left', color })
  // Beside whoever waits at the edge there is room for these. They are gone while the child hangs in front of them.
  for (const pole of [-1, 1]) for (const h of [1, 2]) {
    const mark = `${h} м`, from = x + pole * (far + 0.5) - o.wide(mark, 0.22) / 2
    if (state === 'free' || !o.covered(p, from, y + h, mark, 0.22)) text(from, y + h, mark, { size: 0.22, align: 'left' })
  }
  if (state === 'hold' || state === 'slide') {
    const from = x + side * (far - 0.6)
    o.height(from, y, y + star.y, `${number(star.y, 2)} м`, { align: side < 0 ? 'left' : 'right' })
  }
  const v = Math.hypot(star.vx, star.vy), flies = state === 'flight', a = pullOf(star.x, star.y), pull = Math.hypot(a.x, a.y)
  if (flies || state === 'slide') {
    const beside = Math.sign(star.x) || 1
    arrow(p.x, p.y, star.vx * FLIGHT_SCALE, star.vy * FLIGHT_SCALE, SPEED)
    const under = Math.max(p.y - 0.75, view.bottom + 0.2 + 0.54 * row)
    text(p.x + beside * 0.45, under, `${number(v)} м/с`, { color: SPEED, size: 0.28, align: beside < 0 ? 'right' : 'left' })
    if (flies) {
      arrow(p.x, p.y, (a.x / pull) * Math.min(1.4, pull * 0.11), (a.y / pull) * Math.min(1.4, pull * 0.11), PUSH)
      text(p.x + beside * 0.45, under - 0.36 * row, `${number(pull)} м/с²`, { color: PUSH, size: 0.26, align: beside < 0 ? 'right' : 'left' })
    }
  }
  const told = last?.v && !flies && state !== 'slide' ? `с ${number(last.h, 2)} м: ${number(last.v, 2)} м/с, ${ENDS[last.why]}` : '', under = y - far - 0.32 - 0.24 * row
  if (told) text(x, under, told, { size: 0.28, color: PUSH })
  // A dot every tenth of a second: close together where the flight is slow. None lies on a word.
  const onWord = ([dx, dy]) => (told && Math.abs(dy - under) < 0.22 * row && Math.abs(dx - x) < o.wide(told, 0.28) / 2 + 0.12) ||
    words.some(([left, middle, value]) => dx > left - 0.12 && dx < left + o.wide(value, 0.25) + 0.12 && Math.abs(dy - middle) < 0.2 * row)
  o.dots(way.map(([dx, dy], i) => [x + dx, y + dy, i % 2 ? 0.6 : 1]).filter((dot) => !onWord(dot)), 0.055, PUSH)
}

function drum(o) {
  const { sim, p, view, row, text, arrow } = o, { drum } = sim, { x, low, drop, shaft, bough, child, tall } = DRUM, { count, state, last, marks } = drum
  const mass = massOf(count), { v, child: up, drum: after } = blowOf(count), kept = (mass - child) * v
  // The way down and the way up from the same line, beside each other.
  o.height(x + shaft + 0.3, low, low + bough, `${bough} м`, { at: 0.62 })
  o.height(x + shaft + 0.75, low, low + drop, `${drop} м`, { at: 0.25 })
  // On dark ground: of the bank, if the longest row fits there beside the buttons, on an upright screen under the shaft,
  // and otherwise of the cliff, above the buttons. The place is chosen for the picture that stays on the drum, and the rows are
  // there as long as it does.
  const step = 0.36 * row, bank = x - shaft - 5.4, ground = low - tall - DRUM.under
  const half = (view.right - view.left) / 2, still = drumView(half), left = still.x - half, sinks = still.y - view.y, bottom = view.bottom + sinks
  const onBank = left + o.thumbs(UPPER - 0.7 - 3 * step - sinks) <= bank && o.wide('до удара: 105 × 4,43 − 35 × 4,43 = 310', 0.24) < 5.25
  const under = bottom < ground - 5 * step, onCliff = [x + shaft + 1.15 + o.wide(`${drop} м`, 0.26), Math.max(UPPER + 1, view.low + sinks + 3.5 * step)]
  const [at, first] = onBank ? [bank, UPPER - 0.55] : under ? [Math.max(bank, left + 0.3), ground - 0.45] : onCliff
  const share = during(p.x, DRUM.lever - 1.4, x + shaft + 2, 0.7)
  const write = (line, value, color, size = 0.24) => text(at, first - step * line, value, { align: 'left', color, size, share })
  write(0, `ты ${child} кг`, CHALK, 0.26)
  write(1, `барабан ${DRUM.mass}${count ? ` + гири ${count} × ${DRUM.weight} = ${mass}` : ''} кг`, CHALK, 0.26)
  if (last && last.count === count && state !== 'fall') {
    const rest = Math.abs(after) < 0.005 ? '' : ` ${after < 0 ? '−' : '+'} ${mass} × ${number(Math.abs(after), 2)}`
    write(2, `до удара: ${mass} × ${number(v, 2)} − ${child} × ${number(v, 2)} = ${number(kept, 0)}`)
    write(3, `после: ${child} × ${number(up, 2)}${rest} = ${number(kept, 0)}`)
  }
  // What the tries have shown: the heavier the drum, the higher the flight.
  const tries = marks.filter(Boolean).map(({ count: weights, height, past }) =>
    [`${massOf(weights)} кг: ${past ? `в ветку на ${number(past)} м/с` : `взлёт ${number(height)} м`}`, weights === 2 ? PUSH : CHALK])
  if (marks.some((mark) => mark?.past)) tries.push([`руки удержат до ${number(DRUM.grasp)} м/с`, FRICTION])
  // The rows grow upwards, on a low screen as far as the buttons. While a hint takes their place they are gone.
  const long = step * (tries.length - 1), beside = view.hud.x < x - 3.4 - Math.max(...tries.map(([words]) => o.wide(words, 0.26))) / 2
  const top = Math.min(UPPER + 2 + long, beside ? Infinity : view.hud.y - 0.2 * row)
  if (top - long > UPPER + 0.2) tries.forEach(([words, color], line) => text(x - 3.4, top - step * line, words, { size: 0.26, color }))
  const flies = state === 'fly'
  if (flies || state === 'fall') {
    arrow(p.x, p.y, 0, drum.vy * FLIGHT_SCALE, SPEED)
    text(p.x - 0.45, p.y + Math.sign(drum.vy) * 0.3, `${number(Math.abs(drum.vy))} м/с`, { size: 0.28, align: 'right', color: SPEED })
  }
  if (flies && Math.abs(drum.v) > 0.4) arrow(x - 0.55, low + drum.y - tall / 2, 0, drum.v * FLIGHT_SCALE, SPEED)
}

const AREAS = { belts, cart, crate, weight, push, throw: thrower, slope, swing, wheel, star, drum, lever }
// Numbers and forces written over the world.
export function drawLens(chalk, sim, poses, p, view) {
  AREAS[area(sim)]?.({ sim, poses, p, view, ...createSlate(chalk, view) })
}
