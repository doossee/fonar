// The one table of the way: how many metres every place takes, from the left to the right. Whatever stands in a place counts
// from its start, so a place that gets wider moves everything behind it and changes nothing else.
const WIDTHS = {
  belts: 44, meet: 27, cart: 24.6, drop: 24, forest: 15, crate: 14, weight: 33, haul: 32, winch: 19, push: 32, throw: 27, sling: 30,
  slope: 23.6, swing: 15.4, clock: 28, wheel: 20.3, beam: 16, star: 16.1, couple: 46, drum: 19.25, lever: 20, end: 38.35,
}
// Half of the way lies on either side of 0: the numbers of the physics are the finer the nearer they are to it.
const START = -282
// The heights of the two levels of the way, in metres.
export const LOWER = 0, UPPER = 1.9
// The tests stretch the way: metres to add to a place, and to `start`.
const { start = 0, ...longer } = globalThis.longerWay ?? {}
export const WAY = Object.keys(WIDTHS)
export const widthOf = (id) => WIDTHS[id] + (longer[id] ?? 0)
let reached = START + start
// Where every place starts.
export const AT = Object.fromEntries(WAY.map((id) => {
  const at = reached
  reached += widthOf(id)
  return [id, at]
}))
export const endOf = (id) => AT[id] + widthOf(id)
export const placeAt = (x) => WAY.findLast((id) => x >= AT[id]) ?? WAY[0]
