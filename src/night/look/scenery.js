import { GATES } from '../places/index.js'
import { drawBelts } from './belts.js'
import { drawGates, drawPlates, gateFoot } from './gates.js'
import { drawFrontGrass, drawLand, drawPlants } from './ground.js'
import { outlineOfThing } from './light.js'
import { LOOKS } from './places/index.js'
import { rect } from './shapes.js'
import { drawThings } from './things.js'
import { drawDepth, drawWater } from './water.js'

const drawPlaces = (layer, pen, stage) => { for (const look of LOOKS) look[layer]?.(pen, stage) }

// `stage` is one moment of the world: { sim, poses, near, time, walker }.
export function drawScenery(pen, stage) {
  drawDepth(pen)
  drawGates(pen, stage)
  drawPlates(pen, stage)
  drawBelts(pen, stage)
  drawPlaces('back', pen, stage)
  drawPlants(pen, stage.time, stage.walker)
  drawPlaces('over', pen, stage)
  drawThings(pen, stage)
  drawPlaces('plates', pen, stage)
}
// The water, the land and some grass come in front of the hero, so that feet and boxes stand in the world.
export function drawForeground(pen, stage) {
  drawPlaces('front', pen, stage)
  drawWater(pen, stage.time)
  drawLand(pen, stage.time)
  drawFrontGrass(pen, stage.time, stage.walker)
}
// Outlines that stop the light of the lantern.
export function casters(stage) {
  const { sim, poses } = stage
  const gates = GATES.map((gate) => {
    const y = gateFoot(gate, sim[gate.name])
    return rect(gate.x - gate.w / 2, y, gate.x + gate.w / 2, y + gate.h)
  })
  return [...sim.things.map((t) => outlineOfThing(t, poses.get(t.body))), ...gates, ...LOOKS.flatMap(({ casters }) => casters?.(stage) ?? [])]
}
