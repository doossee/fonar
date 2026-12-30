// Small tools for movement that never jumps.
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x, from = 0, to = 1) => Math.max(from, Math.min(to, x))
export const smooth = (x) => {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
export const fraction = (x) => x - Math.floor(x)
// The rest of x after whole steps of n, never negative.
export const mod = (x, n) => ((x % n) + n) % n
// Goes towards `goal`, faster the bigger the `rate` (1/s).
export const near = (value, goal, rate, dt) => mix(value, goal, 1 - Math.exp(-rate * dt))
// 0 before `from`, 1 between, 0 after `to`, with soft slopes `fade` seconds long.
export const during = (time, from, to, fade = 0.4) => smooth((time - from) / fade) * smooth((to - time) / fade)
// Blends two poses key by key.
export const mixPose = (a, b, t) => (t <= 0 ? a : Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], b[key], t)])))
