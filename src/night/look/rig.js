import { STAR } from '../star.js'
import { star as TASK } from '../tasks/star.js'
import { UPPER } from '../world.js'

// The measures of what stands round the star: two masts, on the arm of each an iron pole, and the wire from arm to arm.
// All is built for the right bank and seen from the star: x goes away from it, y up from it.
// The step goes up to here.
const MARKED = TASK.dial.to()
export const GROUND = UPPER - STAR.y
export const POLE = { x: STAR.far - 0.16, top: MARKED + 0.85, half: 0.023 }
export const ARM = { y: MARKED + 1.16, from: 6.2, to: 3.58 }
// The pin on the arm to which the wire is tied.
export const PIN = { x: 3.7, y: ARM.y + 0.235 }

// The marks are rings cut into the iron, one every tenth of a metre from the lowest place of the step to the highest. At a half metre
// there are two, at a whole one a collar lies between them.
export const MARKS = Array.from({ length: Math.round((MARKED - TASK.dial.from) * 10) + 1 }, (_, i) => {
  const tenth = Math.round(TASK.dial.from * 10) + i
  return { y: tenth / 10, whole: tenth % 10 === 0, half: tenth % 5 === 0 }
})
export const COLLAR = { half: 0.048, high: 0.035 }
export const CUTS = MARKS.flatMap(({ y, whole, half }) => (whole ? [y - 0.03, y + 0.03] : half ? [y - 0.012, y + 0.012] : [y]).map((at) => ({ y: at, high: half ? 0.017 : 0.012 })))
// The ring round the lower end of each pole, seen a little from above, and the height at which its rods are fixed to the pole.
export const HOOP = { x: 3.92, a: 0.475, b: 0.09, tube: 0.021, holder: 0.37 }
