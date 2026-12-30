// Movement without a jerk: through a row of places, and from one movement over to the next.

// Each row is a time and the numbers that belong to it. Returns the numbers for the time `t`, on a smooth curve through all rows.
export function through(t, rows) {
  const i = rows.findIndex(([time]) => time > t), last = rows.length - 1
  if (i < 1) return rows[i ? last : 0].slice(1)
  const a = rows[i - 1], b = rows[i], T = b[0] - a[0], k = (t - a[0]) / T, k2 = k * k, k3 = k2 * k
  const slope = (n, j) => (n > 0 && n < last ? ((rows[n + 1][j] - rows[n - 1][j]) / (rows[n + 1][0] - rows[n - 1][0])) * T : 0)
  return a.slice(1).map((from, n) => {
    const j = n + 1
    return (2 * k3 - 3 * k2 + 1) * from + (k3 - 2 * k2 + k) * slope(i - 1, j) + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * slope(i, j)
  })
}

// A wake follows a row of numbers, and `of` is the movement they belong to. When that changes, the old movement runs on into the
// new one and dies away.
export const createWake = () => ({ of: null, last: null, speed: null, goal: null, off: null, left: 0 })
// What is left of a distance and of its speed after the time dt, when both have to be gone in `left` seconds.
function fade(x, v, left, dt) {
  const T = Math.max(left, dt), k = dt / T, k2 = k * k, k3 = k2 * k
  return [(2 * k3 - 3 * k2 + 1) * x + (k3 - 2 * k2 + k) * T * v, ((6 * k2 - 6 * k) * x) / T + (3 * k2 - 4 * k + 1) * v]
}
// Returns where the numbers are now. When `of` changes they come over to the new `at` within so many seconds.
export function goOver(wake, { of, at, within }, dt) {
  const { last, speed, goal } = wake
  if (last && of !== wake.of) {
    // For one step the old movement just goes on: how fast the new one goes can be seen only after it.
    Object.assign(wake, { off: at.map((v, i) => [last[i] + speed[i] * dt - v]), left: within })
  } else if (wake.off) {
    wake.off = wake.off.map(([x, v], i) => fade(x, v ?? speed[i] - (at[i] - goal[i]) / dt, wake.left, dt))
    wake.left -= dt
    if (wake.left < dt / 2) wake.off = null
  }
  const now = wake.off ? at.map((v, i) => v + wake.off[i][0]) : at
  return Object.assign(wake, { of, goal: at, speed: now.map((v, i) => (last ? (v - last[i]) / dt : 0)), last: now }).last
}
