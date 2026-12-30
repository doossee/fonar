import { BRIDGE, BUTTON, GATE, GATE0, GATE1, GATE2, LEVER, LOG, PLATE, TERRACE } from '../world.js'
import { CART } from '../cart.js'
import { SLOPE } from '../slope.js'
import { SWING } from '../swing.js'
import { WAGONS } from '../wagons.js'
import { rect } from './shapes.js'
import { drawBelts } from './belts.js'
import { drawGates, drawPlates, gateFoot } from './gates.js'
import { drawLog } from './log.js'
import { drawRopeBridge } from './ropebridge.js'
import { drawFrontGrass, drawLand, drawPlants } from './ground.js'
import { drawLever } from './lever.js'
import { outlineOfThing } from './light.js'
import { drawThrower } from './machines.js'
import { drawSlope } from './slope.js'
import { drawGondola } from './rails.js'
import { drawSwing } from './swing.js'
import { drawThings } from './things.js'
import { drawTrack, drawWagons } from './wagons.js'
import { drawLeaves, drawWheel, drawWheelFront } from './wheel.js'
import { drawStar, drawStarFront } from './star.js'
import { drawDrum, drawDrumFront } from './drum.js'
import { drawDepth, drawWater } from './water.js'

// `stage` is one moment of the world: { sim, poses, near, time, walker }.
export function drawScenery(pen, stage) {
  drawDepth(pen)
  drawGates(pen, stage)
  drawPlates(pen, stage)
  drawBelts(pen, stage)
  drawGondola(pen, stage)
  drawTrack(pen, stage)
  drawThrower(pen, stage)
  drawSlope(pen, stage)
  drawSwing(pen, stage)
  drawWheel(pen, stage)
  drawStar(pen, stage)
  drawDrum(pen, stage)
  drawRopeBridge(pen, stage)
  drawWagons(pen, stage)
  drawPlants(pen, stage.time, stage.walker)
  drawLog(pen)
  drawLever(pen, stage)
  drawThings(pen, stage)
}
// The water, the land and some grass come in front of the hero, so that feet and boxes stand in the world.
export function drawForeground(pen, stage) {
  drawWheelFront(pen, stage)
  drawStarFront(pen, stage)
  drawDrumFront(pen, stage)
  drawLeaves(pen)
  drawWater(pen, stage.time)
  drawLand(pen, stage.time)
  drawFrontGrass(pen, stage.time, stage.walker)
}

const bar = ({ x, y, angle }, half, h) => outlineOfThing({ shape: 'box', size: 1 }, { x: 0, y: 0, angle: 0 }).map(([px, py]) => {
  const [a, b] = [px * 2 * half, py * h], [c, s] = [Math.cos(angle), Math.sin(angle)]
  return [x + a * c - b * s, y + a * s + b * c]
})
// Outlines that stop the light of the lantern.
export function casters({ sim, poses }) {
  const list = sim.things.map((t) => outlineOfThing(t, poses.get(t.body)))
  for (const [gate, level] of [[GATE0, sim.gate0], [GATE, sim.gate], [GATE1, sim.gate1], [GATE2, sim.gate2]]) {
    const y = gateFoot(gate, level)
    list.push(rect(gate.x - gate.w / 2, y, gate.x + gate.w / 2, y + gate.h))
  }
  const beam = poses.get(sim.lever), c = Math.cos(beam.angle), s = Math.sin(beam.angle), up = (LEVER.h + LEVER.stoneSize) / 2
  const stone = { x: beam.x + c * LEVER.stoneAt - s * up, y: beam.y + s * LEVER.stoneAt + c * up, angle: beam.angle }
  list.push(bar(beam, LEVER.half, LEVER.h), bar(stone, LEVER.stoneSize / 2, LEVER.stoneSize))
  list.push(bar(poses.get(sim.seatBody), SWING.half, SWING.thickness), bar(poses.get(sim.liftBody), SLOPE.half, SLOPE.h))
  for (const body of [sim.ownBody, sim.otherBody]) list.push(bar(poses.get(body), WAGONS.half, WAGONS.h))
  list.push(bar(poses.get(sim.cartBody), CART.half, CART.h), rect(TERRACE.x0, TERRACE.top - TERRACE.h, TERRACE.x1, TERRACE.top))
  list.push(rect(LOG.x - LOG.w / 2, 0, LOG.x + LOG.w / 2, LOG.h), rect(PLATE.x - PLATE.w / 2, PLATE.top - 0.1, PLATE.x + PLATE.w / 2, PLATE.top))
  list.push(rect(BUTTON.x - BUTTON.w / 2, 0, BUTTON.x + BUTTON.w / 2, 0.06))
  if (sim.bridge) list.push(rect(BRIDGE.x0, BRIDGE.top - 0.1, BRIDGE.x1, BRIDGE.top))
  return list
}
