// A gondola on an overhead rail: it speeds up evenly until it passes the brake shoe, then slows down evenly.
// `s` is the distance from the start in metres.
export const CART = {
  x: -38.7, half: 0.9, top: 0.9, h: 0.12, railY: 4.3,
  boost: 1.5, brake: 3, back: 2.5, goal: 18, wall: 18.8, softHit: 1.5, wait: 2.5,
  // How far from its middle the rider goes while it runs, and where its lever stands.
  room: 0.25, lever: 0.42,
  // The groove of the brake shoe ends so far from the gondola and from the ledge that the hero can get behind the shoe.
  groove: { from: 2.6, to: 14.6 },
  // Where the rails are joined: the wheels knock there.
  joints: [2.5, 8.5, 14.5],
}
// `last` keeps where the brake stood, where the cart stopped and how hard it struck the wall.
export const createCart = () => ({ s: 0, v: 0, state: 'ready', brakeFrom: null, idle: 0, last: null })
export const cartSeat = (cart) => ({ x: CART.x + cart.s, y: CART.top - CART.h / 2 })

export function pullCart(cart) {
  if (cart.state !== 'ready' && cart.state !== 'stopped') return false
  cart.state = cart.state === 'ready' ? 'run' : 'back'
  cart.brakeFrom = null
  cart.idle = 0
  return true
}
// Returns 'stop' or 'crash' at the moment it happens.
export function stepCart(cart, shoe, hasRider, dt) {
  if (cart.state === 'run') {
    if (cart.brakeFrom === null && shoe > 0 && cart.s >= shoe) cart.brakeFrom = cart.s
    cart.v = Math.max(0, cart.v + (cart.brakeFrom === null ? CART.boost : -CART.brake) * dt)
    cart.s += cart.v * dt
    const hit = cart.s >= CART.wall
    if (!hit && cart.v > 0) return null
    const crash = hit && cart.v > CART.softHit
    if (hit) cart.s = CART.wall
    cart.last = { from: shoe, at: cart.s, hit: hit ? cart.v : 0 }
    cart.v = 0
    cart.state = 'stopped'
    return crash ? 'crash' : 'stop'
  }
  if (cart.state === 'stopped') {
    cart.idle = hasRider ? 0 : cart.idle + dt
    if (cart.idle > CART.wait) pullCart(cart)
  } else if (cart.state === 'back') {
    cart.v = -CART.back
    cart.s = Math.max(0, cart.s + cart.v * dt)
    if (cart.s === 0) Object.assign(cart, { v: 0, state: 'ready' })
  }
  return null
}
