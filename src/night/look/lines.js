// Values at even distances, both ends included.
export const steps = (from, to, count) => Array.from({ length: count + 1 }, (_, i) => from + ((to - from) * i) / count)
// Smooth values between the points of a list [at, value, value …].
export function along(list, at) {
  const found = list.findIndex(([a]) => a >= at), i = Math.max(1, found < 0 ? list.length - 1 : found)
  const a = list[i - 1], b = list[i], before = list[Math.max(0, i - 2)], after = list[Math.min(list.length - 1, i + 1)], d = b[0] - a[0], t = (at - a[0]) / d
  return a.slice(1).map((p, k) => {
    const q = b[k + 1], from = ((q - before[k + 1]) / (b[0] - before[0])) * d, to = ((after[k + 1] - p) / (after[0] - a[0])) * d
    return p + t * (from + t * (3 * (q - p) - 2 * from - to + t * (2 * (p - q) + from + to)))
  })
}
// Cuts a line into pieces of uneven length, with gaps between them.
export function broken(line, long, gap, next) {
  const pieces = []
  for (let i = 0; i < line.length;) {
    const piece = line.slice(i, i + 3 + Math.floor(next() * long))
    if (piece.length > 2) pieces.push(piece)
    i += piece.length + Math.floor(next() * gap)
  }
  return pieces
}
// The stretches of a line whose points pass a test.
export function passing(line, test) {
  const pieces = [[]]
  for (const point of line) {
    if (test(point)) pieces.at(-1).push(point)
    else if (pieces.at(-1).length) pieces.push([])
  }
  return pieces.filter((piece) => piece.length > 2)
}
// A smooth curve from `a` to `b` that sets off towards `p` and comes from `q`.
export const curve = ([a, p, q, b], count) => steps(0, 1, count).map((t) => {
  const u = 1 - t
  return [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * p[k] + 3 * u * t * t * q[k] + t ** 3 * b[k])
})
