// Metres, kilograms, seconds; y points up. The world moves in steps of DT.
export const DT = 1 / 60
export const G = 9.81
// A full turn.
export const TAU = Math.PI * 2
// Goes from one value to another by at most `step`.
export const towards = (from, to, step) => from + Math.max(-step, Math.min(step, to - from))
