import { clamp, mix, smooth } from './ease.js'
import { random, rough } from './parts.js'

// The rock at the left end of the way: near the ground it is the wall that stops the hero, higher up it steps back in ledges.
// Over the heads it goes out of the picture, so that the task in the corner stands on the mist. From the top down.
export function rockEdge(wall, pick) {
  const ledges = []
  for (let y = 20; y > 0.1; y -= pick(0.05, 0.2)) {
    const high = clamp((y - 1.2) / 2.5), back = Math.abs(rough(y * 0.45, 5)) * (0.2 + high * 1.5) + smooth((y - 3.9) / 1.1) * 1.7
    ledges.push([wall - 0.02 - back - Math.abs(rough(y * 1.7, 2)) * (0.12 + high * 0.3) - Math.abs(rough(y * 4.3, 2)) * 0.09, y])
  }
  // Small pieces have broken off the long edges.
  return ledges.flatMap(([x, y], i) => {
    const [toX, toY] = ledges[i + 1] ?? [x, y], count = Math.max(1, Math.round(Math.hypot(toX - x, toY - y) / 0.11))
    return Array.from({ length: count }, (_, k) => {
      const chip = k && Math.abs(rough(y * 9 + k * 2.3, 4)) * 0.06
      return [mix(x, toX, k / count) - chip, mix(y, toY, k / count) - chip * 0.5]
    })
  })
}
// Cracks begin at the edge and run down into the rock.
export function rockCracks(edge) {
  const next = random(58), pick = (a, b) => a + next() * (b - a), cracks = []
  const inside = (x, y) => [Math.min(x, (edge.find(([, high]) => high <= y) ?? edge.at(-1))[0] - 0.05), y]
  function run(x, y, a, long, forks) {
    const crack = [inside(x, y)]
    for (let i = 0; i < 6; i++) {
      const turn = a + pick(-0.55, 0.55), step = (long / 6) * pick(0.5, 1.5)
      x -= Math.cos(turn) * step
      y -= Math.sin(turn) * step
      if (y < 0.08) break
      crack.push(inside(x, y))
      if (forks && next() < 0.25) run(x, y, a + pick(-1, 1), long * 0.45, forks - 1)
    }
    cracks.push(crack)
  }
  for (let y = 0.35; y < 5; y += pick(0.16, 0.4)) run(inside(Infinity, y)[0], y, pick(0.1, 1.2), pick(0.35, 1.3), 2)
  return cracks
}
