import { area } from '../world.js'
import { lookOf } from './places/index.js'
import { createSlate } from './slate.js'

// Numbers and forces written over the world.
export function drawLens(chalk, sim, poses, p, view) {
  lookOf(area(sim)).lens?.({ sim, poses, p, view, ...createSlate(chalk, view) })
}
// How the machine has ended, whether the lens is on or not.
export function drawOutcome(chalk, sim, view) {
  lookOf(area(sim)).outcome?.({ sim, view, ...createSlate(chalk, view) })
}
