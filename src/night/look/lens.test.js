import test from 'node:test'
import assert from 'node:assert/strict'
import { play } from '../bot.js'
import { HANDS } from '../places/hands.js'
import { startNight } from '../solver.js'
import { TASKS } from '../tasks/index.js'
import { night } from '../tasks/draw.js'

await import('./stubs.js')
const { drawLens, drawOutcome } = await import('./lens.js')
const wait = (sim, seconds) => play(sim, () => ({}), () => false, seconds)
const nightsOf = (id, count) => Array.from({ length: count }, (_, n) => night(TASKS[id], 11, n))

// What the irons and pegs of an experiment say, which is the same every night.
const TRIED = { beam: [20, 40, 60, 80] }
test('before the cord the lens writes only what is given, measured or set', () => {
  const view = { x: 0, y: 0, scale: 80, wide: true, left: -1e3, right: 1e3, bottom: -1e3, low: -Infinity, hud: { x: -1e3, y: 1e3 } }
  for (const id of ['cart', 'drop', 'throw', 'sling', 'slope', 'clock', 'beam', 'star']) for (const q of nightsOf(id, 30)) {
    const sim = startNight(id, q), words = [], chalk = { width: (value) => value.length * 0.1, text: (x, y, value) => words.push(value), strokes() {}, arrow() {}, dots() {} }
    if (id === 'drop') wait(sim, 3)
    const poses = new Map(sim.things.map(({ body }) => [body, body.translation()]))
    drawLens(chalk, sim, poses, sim.player.translation(), view)
    const { given } = TASKS[id], known = new Set([...given.map(({ key, of = () => q[key] }) => of(q)), sim.tasks[id].set, ...Array.from({ length: 37 }, (_, m) => m / 2), ...(TRIED[id] ?? [])].map((v) => +v.toFixed(4)))
    const numbers = words.flatMap((word) => word.replace(/−/g, '-').match(/\d+(,\d+)?/g) ?? []).map((n) => +n.replace(',', '.'))
    assert.ok(numbers.length >= (['slope', 'clock'].includes(id) ? 1 : given.length))
    for (const n of numbers) assert.ok(known.has(n), `${id} ${JSON.stringify(q)}: ${n} in ${words.join(' | ')}`)
  }
})
test('at the crank of the wagons and at the irons of the drum the lens writes only what is given, measured or set', () => {
  for (const scale of [40, 80]) for (const id of ['couple', 'drum']) for (const q of nightsOf(id, 12)) {
    const sim = startNight(id, q), words = [], chalk = { width: (value) => value.length * 0.1, text: (x, y, value) => words.push(value), strokes() {}, arrow() {}, dots() {} }
    const view = { x: 0, y: 0, scale, wide: true, left: -1e3, right: 1e3, bottom: -1e3, low: -Infinity, hud: { x: -1e3, y: 1e3 } }
    if (id === 'couple') sim.couple.known = true
    HANDS[id].toTool(sim)
    drawLens(chalk, sim, new Map(), sim.player.translation(), view)
    drawOutcome(chalk, sim, view)
    const known = [...TASKS[id].given.map(({ key, of = () => q[key] }) => of(q)), sim.tasks[id].set].map((v) => +v.toFixed(4))
    const numbers = words.flatMap((word) => word.match(/\d+(,\d+)?/g) ?? []).map((n) => +n.replace(',', '.'))
    assert.ok(numbers.length > 2, words.join(' | '))
    for (const n of numbers) assert.ok(known.includes(n), `${id} ${JSON.stringify(q)}: ${n} in ${words.join(' | ')}`)
  }
})
