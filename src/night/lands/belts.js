import { AT, endOf } from '../way.js'

const at = AT.belts
export const BUTTON = { x: at + 25.4, w: 1 }
export const GATE0 = { x: at + 42.9, w: 0.35, h: 3.4, bottom: 0 }
export const CORRIDOR = GATE0.x - (BUTTON.x + BUTTON.w / 2)
export const LOG = { x: at + 7, y: 0.2, w: 1.5, h: 0.4 }

export const land = {
  start: { x: at + 3, y: 0 },
  ground: [
    { x0: at, x1: at + 10, top: 0 }, { x0: at + 16, x1: at + 19.5, top: 0 }, { x0: at + 23.5, x1: at + 26.1, top: 0 },
    { x0: at + 42.4, x1: endOf('belts'), top: 0 },
  ],
  bare: [[LOG.x - 0.72, LOG.x + 0.72], [BUTTON.x - 0.7, BUTTON.x + 0.7]],
  belts: [
    { id: 'against', x0: at + 10, x1: at + 16, speed: -3 },
    { id: 'helper', x0: at + 19.5, x1: at + 23.5, speed: 1.5 },
    { id: 'corridor', x0: at + 26.1, x1: at + 42.4, speed: 0 },
  ],
}
