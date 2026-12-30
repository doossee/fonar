import { steps } from './lines.js'

// A cushion of moss on a line: tufts [place on the line, height, how far it leans], the highest in the middle.
export const cushion = (middle, half, count, next) => steps(-1, 1, count).map((u) =>
  [middle + u * half, (0.01 + 0.024 * Math.sqrt(1 - u * u)) * (0.7 + next() * 0.5), (next() - 0.5) * 0.7 - u * 0.5])
// `put` tells where a place on the line is.
export const tufts = (list, put) => list.map(([at, long, lean]) => {
  const [x, y] = put(at)
  return [[x, y], [x + lean * long, y + long]]
})
