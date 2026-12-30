import { STAR } from '../star.js'
import { UPPER } from '../world.js'

// The measures of what stands round the star: two masts, on the arm of each an iron pole, and the wire from arm to arm.
// All is built for the right bank and seen from the star: x goes away from it, y up from it.
const MARKED = STAR.marks * STAR.step
export const GROUND = UPPER - STAR.y
export const POLE = { x: STAR.far - 0.16, top: MARKED + 1.12, half: 0.023 }
export const ARM = { y: MARKED + 1.43, from: 6.2, to: 3.58 }
// The pin on the arm to which the wire is tied.
export const PIN = { x: 3.7, y: ARM.y + 0.235 }

// The marks are rings cut into the iron. At every fourth, a whole metre, there are two with a collar between them.
export const MARKS = Array.from({ length: STAR.marks }, (_, i) => ({ y: (i + 1) * STAR.step, whole: i % 4 === 3 }))
export const COLLAR = { half: 0.048, high: 0.035 }
export const CUTS = MARKS.flatMap(({ y, whole }) => (whole ? [y - 0.03, y + 0.03] : [y]).map((at) => ({ y: at, high: whole ? 0.021 : 0.019 })))
// The ring round the lower end of each pole, seen a little from above, and the height at which its rods are fixed to the pole.
export const HOOP = { x: 3.92, a: 0.475, b: 0.09, tube: 0.021, holder: 0.37 }
