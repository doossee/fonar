// What the drawings of the notebook are made of.
export const INK = '#0c0e0e', PAPER = '#e9ece8', SPEED = '#23764a', FORCE = '#9a5a00', WEIGHT = '#24648c', LIT = '#fdf3cf'
export const RAD = Math.PI / 180

export const short = (v) => Math.round(v * 10) / 10
export const list = (points) => points.map(([x, y]) => `${short(x)},${short(y)}`).join(' ')
export const line = (points, { color = INK, width = 1.3, dash = 'none' } = {}) =>
  `<polyline points="${list(points)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash}"/>`
export const cut = (...points) => line(points, { color: PAPER, width: 0.9 })
export const shape = (points, fill = INK) => `<polygon points="${list(points)}" fill="${fill}"/>`
export const box = (x, y, w, h, fill) => shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill)
export const disc = (x, y, r, fill = INK) => `<circle cx="${short(x)}" cy="${short(y)}" r="${r}" fill="${fill}"/>`
export const say = (x, y, text, { color = INK, anchor = 'middle', angle = 0 } = {}) =>
  `<text transform="translate(${short(x)} ${short(y)}) rotate(${angle})" fill="${color}" text-anchor="${anchor}">${text}</text>`
// Words on a piece of paper, so that nothing runs through them.
export const plate = (x, y, text) => box(x - text.length * 3.3, y - 13, text.length * 6.6, 17, PAPER) + say(x, y, text)
export const at = (x, y, content, { angle = 0, flip = 1, faint = 1 } = {}) =>
  `<g transform="translate(${short(x)} ${short(y)}) rotate(${short(angle)}) scale(${flip} 1)" opacity="${faint}">${content}</g>`
export function arrow([x0, y0], [x1, y1], color, width = 2.4) {
  const d = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / d, uy = (y1 - y0) / d, head = Math.min(9, d * 0.6)
  const on = (s, side) => [x0 + ux * s - uy * side, y0 + uy * s + ux * side]
  return line([[x0, y0], on(d - head + 1, 0)], { color, width }) + shape([on(d, 0), on(d - head, 4), on(d - head, -4)], color)
}
export const span = (x0, x1, y) => line([[x0, y], [x1, y]]) + line([[x0, y - 4], [x0, y + 4]]) + line([[x1, y - 4], [x1, y + 4]])
// Rough ground is hatched, smooth ground is a bare line.
export function ground(x0, x1, y, rough = true) {
  const strokes = []
  if (rough) for (let x = x0 + 5; x < x1; x += 7) strokes.push(line([[x, y + 1], [x - 5, y + 6 + ((x * 7) % 3)]], { width: 0.9 }))
  return line([[x0, y], [x1, y]], { width: 2 }) + strokes.join('')
}

export function crate(size) {
  const h = size / 2, i = h * 0.66
  return box(-h, -size, size, size) + cut([-i, -h - i], [i, -h - i], [i, -h + i], [-i, -h + i], [-i, -h - i], [i, -h + i])
}
// Cast iron: the ring stands in a notch.
export function ironWeight(size, kg = '50') {
  const h = size / 2, n = h * 0.5, low = -size * 0.72
  const ring = `<circle cx="0" cy="${short(-size * 0.86)}" r="${short(size * 0.1)}" fill="none" stroke="${INK}" stroke-width="1.6"/>`
  return shape([[-h, 0], [-h, -size], [-n, -size], [-n, low], [n, low], [n, -size], [h, -size], [h, 0]]) + ring + (kg && say(0, -size * 0.2, kg, { color: PAPER }))
}
export const spokes = (x, y, r) => cut([x - r, y], [x + r, y]) + cut([x, y - r], [x, y + r])
export const wheel = (x, y, r) => disc(x, y, r) + disc(x, y, r * 0.68, PAPER) + disc(x, y, r * 0.5) + spokes(x, y, r * 0.5)
export const wagon = (w) => box(-w / 2, -14, w, 6) + cut([-w / 2 + 3, -11], [w / 2 - 3, -11]) + wheel(-w / 2 + 11, -5, 5) + wheel(w / 2 - 11, -5, 5)
// The hero stands on the point 0, 0 and looks to the right.
export const child = ({ hands = [[1, -20], [9, -16]], legs = [-4, 4], lantern = true } = {}) => [
  ...legs.map((x) => line([[0, -11], [x * 0.7, -5], [x, -1]], { width: 3.6 }) + line([[x - 1.5, -1.1], [x + 3, -1.1]], { width: 2.4 })),
  shape([[-3.6, -23.5], [3.4, -23.5], [5, -16], [6, -8.6], [-6.2, -8.6], [-5, -17]]),
  line([[-3, -22.5], [-7.5, -18], [-8.6, -11.5]], { width: 2.4 }), line(hands, { width: 3 }), disc(0.4, -27, 4.6),
  `<path d="M-4.9 -27.4C-5.4 -34 6 -34.6 5.9 -27.8Z" fill="${INK}"/>`, cut([-5, -27.6], [6, -28]), disc(-1.4, -33.6, 1.9),
  lantern && line([[9, -16], [9, -13]], { width: 1 }) + box(5.8, -13.6, 6.4, 8.2) + box(7, -12.4, 4, 5.8, PAPER) + line([[9, -11], [9, -8]]),
].filter(Boolean).join('')
export const rock = [
  shape([[-21, -3], [-25, -14], [-22, -28], [-13, -40], [1, -44], [15, -40], [24, -28], [25, -13], [20, -2], [8, 1], [-10, 1]]),
  cut([-15, -36], [-8, -31], [-10, -25]), cut([17, -34], [12, -30], [14, -25]), cut([-17, -8], [-10, -5]),
].join('')
export const boulder = rock + say(0, -13, '300 кг', { color: PAPER })
