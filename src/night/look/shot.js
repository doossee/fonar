// The pebble that is thrown in the experiments.
import { piece } from './joinery.js'
import { stone } from './tackle.js'

export const PEBBLE = piece({ solids: [stone(0, 0, 0.095, 0.085, 9)], lines: [[[-0.02, 0.02], [0.02, 0.012]]] })
