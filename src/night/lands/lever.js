import { AT, UPPER, endOf } from '../way.js'

const at = AT.lever
// `stakes` tells where two stakes stand on the plank: they keep the load as the posts keep the box.
export const LEVER = { x: at + 12.35, y: 2.5, half: 4.3, h: 0.16, stone: 130, stoneAt: -1, stoneSize: 0.6, tilt: 0.12, stakes: -0.16 }
export const GATE2 = { x: at + 19.35, w: 0.35, h: 3.4, bottom: UPPER }
export const land = {
  start: { x: at + 6.35, y: UPPER },
  // One piece with the end of the way.
  ground: [{ x0: at, x1: endOf('end'), top: UPPER }],
  bare: [[LEVER.x - 0.5, LEVER.x + 0.5]],
  things: [{ id: 'load', shape: 'box', size: 0.6, mass: 40, mu: 0.5, onLever: 0.75, until: GATE2.x }],
}
