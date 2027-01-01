import { AT, endOf } from '../way.js'
import { LEDGE } from './weight.js'

const at = AT.crate
export const CRATE_BANK = { x0: at + 1.2, x1: endOf('crate'), top: 0, turf: ['left', 'right'] }
export const land = {
  start: { x: at + 2.2, y: 0 },
  ground: [CRATE_BANK],
  low: [[CRATE_BANK.x0 + 1, CRATE_BANK.x1]],
  things: [{ id: 'crate', shape: 'box', size: 1.1, mass: 120, x: at + 6.6, y: 0.55, gift: { kind: 'grip' }, until: LEDGE.x0 }],
}
