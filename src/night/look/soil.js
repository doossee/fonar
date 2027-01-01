import { SEEDS } from './soilseeds.js'

// Where the soil of a place begins. Its unevenness is a function of the place in the soil: that of the first places was made when
// each stood at this x, and it goes with them wherever they stand now.
const STARTS = {
  belts: -86, cart: -43.6, drop: -43, forest: -19, crate: -4, weight: 10, push: 33, throw: 63.4, slope: 86.4, swing: 105, wheel: 119.2, star: 138.3, drum: 153.2,
  lever: 167.5, end: 187.5,
}
// A number for a word, always the same one.
const numberOf = (word) => [...word].reduce((hash, letter) => Math.imul(hash ^ letter.codePointAt(0), 16777619) >>> 0, 2166136261)
export const soilStart = (place) => STARTS[place] ?? 200 + (numberOf(place) % 4000) / 10
// The seed for one kind of work on a piece of land. The table holds the seeds of what has been seen since long ago; any other
// piece, a new one too, has a seed that follows from its place and its number there.
export const seedOf = (work, { place, index }) => SEEDS[work]?.[place]?.[index] ?? numberOf(`${work} ${place} ${index}`)
