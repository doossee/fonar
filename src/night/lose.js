// When one has to begin again at the last fire: 'died', 'lost', or 'night' when a machine has been started with a wrong number.
export function lose(sim, reason) {
  if (sim.over) return
  sim.over = reason
  sim.events.push(reason)
}
