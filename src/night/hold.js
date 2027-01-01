// The hands on a shoe or a crank: a tap of an arrow is one notch, a held arrow runs, slowly at first and then faster.
const WAIT = 0.35, WALK = 1.3, SLOW = 8
const FAST = { rail: 24, crank: 40 }

// An arrow that is still down from walking up does nothing until it is pressed anew.
export const createHold = (id, tool, dir) => ({ id, tool, dir, idle: true, time: 0, due: 0 })

// `press` is the number of fresh presses since the last step, to the right minus to the left. Whoever does not count them
// leaves it out, then every change of `dir` is one. Returns the notches to the right.
export function stepHold(hold, { dir = 0, press }, dt) {
  const fresh = press ?? (dir && dir !== hold.dir ? dir : 0)
  if (fresh || dir !== hold.dir) Object.assign(hold, { dir, idle: !fresh, time: 0, due: 0 })
  if (!dir || hold.idle) return fresh
  hold.time += dt
  if (hold.time > WAIT) hold.due += (hold.time < WALK ? SLOW : FAST[hold.tool]) * dt
  const run = Math.floor(hold.due)
  hold.due -= run
  return fresh + run * dir
}
