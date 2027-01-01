import { TAU } from '../units.js'
import { CRADLE, HORN } from './clockferry.js'
import { BEAM, HOOKS, LANDING, WHEEL } from './clockframe.js'
import { arc, polar, rect } from './shapes.js'
import { part, stamp } from './tackle.js'

// The counting wheel has one notch for every swing. A finger falls into them; when the last one has gone by, it lets the hook down.
const { x: X, y: Y, r: R } = WHEEL, DEEP = 0.12, FINGER = Math.PI / 2 + 0.62
export function ringOfNotches(pen, n, counted) {
  // The first notch stands under the finger; the rest of the rim is smooth.
  const step = TAU / (n + 1), turn = counted * step, wheel = []
  for (let i = 0; i <= n; i++) {
    const a = -i * step
    wheel.push(...arc(0, 0, R, a - 0.17, a - step + 0.17, 9).map((p) => p))
    if (i < n) wheel.push(polar(R - DEEP, a - step + 0.09), polar(R - DEEP, a - step - 0.09))
  }
  pen.frame(X, Y, FINGER + turn, () => {
    pen.shape(wheel)
    pen.rim(wheel, 0.013)
    pen.traceRing(0, 0, R - DEEP - 0.045, 0.011)
    pen.trace(Array.from({ length: 5 }, (_, i) => [polar(0.07, (i * TAU) / 5), polar(R - DEEP - 0.06, (i * TAU) / 5)]), 0.02)
    // Notches that have been counted are lighter.
    for (let i = 1; i <= n; i++) {
      const done = i <= Math.round(counted), [x, y] = polar(R - DEEP - 0.085, -i * step)
      if (done) pen.line([[x - 0.001, y], [x + 0.001, y]], 0.055, 'rgba(222,224,212,0.86)')
      else pen.traceRing(x, y, 0.02, 0.009)
    }
  })
  pen.disc(X, Y, 0.055)
  pen.bolts([[X, Y]], 0.016)
  const lift = Math.abs(counted - Math.round(counted)) > 0.04 ? 0.5 : 0
  const [fx, fy] = polar(R + 0.2, FINGER)
  pen.frame(X + fx, Y + fy, FINGER - Math.PI / 2 + lift * 0.4, () => {
    pen.shape([[-0.03, 0.02], [0.03, 0.02], [0.014, -0.27 + lift * 0.14], [-0.014, -0.27 + lift * 0.14]])
    pen.disc(0, 0, 0.038)
    pen.bolts([[0, 0]], 0.012)
  })
}

// The hook is a heavy iron tongue with two barbs. Its lower end hangs just over the horns of the cradle and falls a hand's breadth.
const HUNG = CRADLE + HORN + 0.1, FALLEN = CRADLE + 0.03
const TONGUE = part(({ shape, line, rivets, ring }) => {
  shape([[-0.015, 0], [0.015, 0], [0.04, 0.05], [0.04, 0.34], [-0.04, 0.34], [-0.04, 0.05]])
  for (const side of [-1, 1]) shape([[side * 0.03, 0.05], [side * 0.075, 0.13], [side * 0.03, 0.12]])
  shape([[-0.12, 0.34], [0.12, 0.34], [0.14, 0.4], [0.14, 0.62], [0.09, 0.68], [-0.09, 0.68], [-0.14, 0.62], [-0.14, 0.4]])
  shape(rect(-0.02, 0.67, 0.02, 0.76))
  line([[-0.13, 0.42], [0.13, 0.42]], [[-0.13, 0.6], [0.13, 0.6]], [[0, 0.08], [0, 0.32]])
  ring(0, 0.51, 0.045)
  rivets([[0, 0.735]], 0.013)
})
export function drawHook(pen, fallen, { hook, time }) {
  const since = hook === null ? 9 : time - hook, y = HUNG + (FALLEN - HUNG) * fallen + (since < 0.8 ? 0.035 * Math.exp(-since * 7) * Math.abs(Math.sin(since * 22)) : 0)
  const { from, y: top, r } = HOOKS, wheels = [[from, 1], [LANDING - r, 1]]
  pen.rope([[X + 0.055, Y], [from - r, top], ...arc(from, top, r, Math.PI, Math.PI / 2, 5), [LANDING - r, top + r], ...arc(LANDING - r, top, r, Math.PI / 2, 0, 5), [LANDING, y + 0.74]], 0.024, -fallen * (HUNG - FALLEN))
  for (const [x] of wheels) {
    pen.shape(rect(x - 0.035, BEAM + 0.05, x + 0.035, top))
    pen.wheel(x, top, r, fallen * -2.6, { spokes: 4, rim: 0.3, hub: 0.36 })
  }
  // Two irons keep the tongue upright.
  pen.frame(LANDING, y, 0, () => stamp(pen, TONGUE))
}
