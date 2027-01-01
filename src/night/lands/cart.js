import { AT, endOf } from '../way.js'
import { CART } from '../cart.js'

export const land = {
  start: { x: AT.cart + 2, y: 0 },
  ground: [{ x0: AT.cart, x1: endOf('cart'), top: 0 }],
  low: [[CART.x - 1.2, endOf('cart')]],
  things: [{ id: 'shoe', shape: 'box', size: 0.5, mass: 20, guided: true, x: CART.x, y: 0.25 }],
}
