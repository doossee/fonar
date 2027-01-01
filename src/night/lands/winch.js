import { SCALES } from '../scales.js'
import { AT, UPPER, endOf } from '../way.js'
import { WINCH } from '../winch.js'

// The rock over the shaft, and the steps by which the way comes down again to the level of the neighbours.
const EDGE = WINCH.x + WINCH.half + 0.26, STEPS = [[2.35, 2.4], [3.5, 1.6], [4.65, 0.8], [5.8, 0]]
const from = [EDGE, ...STEPS.map(([x]) => EDGE + x)], tops = [WINCH.bank, ...STEPS.map(([, up]) => up)]
export const SHAFT = { x0: WINCH.x - WINCH.half - 0.07, x1: EDGE, deep: WINCH.h + 0.03 }
const pit = (x, half, h) => ({ x0: x - half - 0.05, x1: x + half + 0.05, top: UPPER - h - 0.02 })
const under = pit(SCALES.x, SCALES.half, SCALES.h)

export const land = {
  start: { x: AT.winch + 1.6, y: UPPER },
  ground: [
    { x0: AT.winch, x1: under.x0, top: UPPER }, under, { x0: under.x1, x1: SHAFT.x0, top: UPPER },
    { x0: SHAFT.x0, x1: SHAFT.x1, top: UPPER - SHAFT.deep },
    ...from.map((x0, i) => ({ x0, x1: from[i + 1] ?? endOf('winch'), top: UPPER + tops[i], ...(i ? {} : { tight: true }) })),
  ],
  bare: [[under.x0 - 0.1, under.x1 + 0.1], [SHAFT.x0 - 0.05, SHAFT.x1 + 0.05]],
  low: [[WINCH.x + WINCH.crank - 0.5, SHAFT.x0]],
}
