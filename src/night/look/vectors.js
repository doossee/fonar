// Places and directions in space, as lists [x, y, z].
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
// From a so many times b further.
export const plus = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const unit = ([x, y, z]) => {
  const d = Math.hypot(x, y, z) || 1
  return [x / d, y / d, z / d]
}
