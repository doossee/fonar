// The small iron lever that starts an experiment, `reach` is where the hand holds it.
import { piece } from './joinery.js'
import { ring } from './shapes.js'

export const REACH = 0.45
export const LEVER = piece({ solids: [[[-0.016, 0], [0.016, 0], [0.013, 0.42], [-0.013, 0.42]], ring(0, REACH, 0.034)], bolts: [[0, 0, 0.02], [0, REACH, 0.014]] })
