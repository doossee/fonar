import { placeGates } from './gates.js'
import { PLACES } from './places/index.js'
import { stepTumble } from './tumble.js'
import { DT } from './units.js'

// Everything that moves by itself. What a machine does stands in the file of its place.
function runBelts({ belts }) {
  for (const belt of belts) {
    const goal = belt.gifts.reduce((sum, g) => sum + (g.kind === 'speed' ? g.amount : 0), 0)
    belt.speed += Math.max(-4 * DT, Math.min(4 * DT, goal - belt.speed))
    belt.offset += belt.speed * DT
  }
}
// How the hero is turned, for the picture: with the machine that carries them round, or by themselves in the flight after it.
function turnHero(sim) {
  sim.ownFrame = sim.carried?.frame ?? null
  if (sim.carried || !sim.tumble) return
  sim.ownFrame = stepTumble(sim.tumble, sim.player.linvel(), sim.grounded, DT)
  if (sim.tumble.done) sim.tumble = sim.ownFrame = null
}
// The step of the world takes a carried hero on by their speed, and brings them exactly to their place.
function carryHero({ player, carried }) {
  player.setGravityScale(carried ? 0 : 1, true)
  if (!carried) return
  const { p, v } = carried
  player.setTranslation({ x: p.x - v.x * DT, y: p.y - v.y * DT }, true)
  player.setLinvel(v, true)
}

export function runMachines(sim) {
  sim.beside = null
  sim.told = {}
  runBelts(sim)
  for (const { id, run } of PLACES) {
    const told = sim.events.length
    run?.(sim)
    for (const event of sim.events.slice(told)) sim.told[event] = id
  }
  placeGates(sim)
  turnHero(sim)
  carryHero(sim)
}
