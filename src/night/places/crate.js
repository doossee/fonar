import { findPushed } from '../touch.js'

export const place = {
  // The hands are off the crate while it brakes, or its way would be longer than its speed makes it.
  steer: (sim, input) => (sim.brake?.distance === null && findPushed(sim, input.dir)?.id === 'crate' ? { ...input, dir: 0 } : input),
}
