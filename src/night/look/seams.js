import { AT, WAY, endOf } from '../way.js'

// The near trees of the forest leave the middle of every machine free. When a new place is put in between two old ones, the trees
// behind both have to stay where they are, so the row is parted in the middle of the new place and grows on from there anew.
// A run is a part of the way whose places have always stood side by side: `shift` is how far it has come since then from where it STOOD.
const STOOD = {
  belts: -110, cart: -67.6, drop: -43, forest: -19, crate: -4, weight: 10, push: 33, throw: 63.4, slope: 86.4, swing: 105, wheel: 119.2, star: 138.3, drum: 153.2,
  lever: 167.5, end: 187.5,
}
const runs = []
for (const id of WAY.filter((place) => place in STOOD)) {
  const shift = AT[id] - STOOD[id], last = runs.at(-1)
  if (last && Math.abs(last.shift - shift) < 1e-6 && AT[id] - last.to < 1e-6) last.to = endOf(id)
  else runs.push({ from: AT[id], to: endOf(id), shift })
}
const home = runs.at(-1).shift
// `moved` is how far the trees of a run stand from where they would be if the row began at the house without a seam.
const RUNS = runs.map(({ from, to, shift }, i) => ({
  moved: shift - home,
  left: i ? (runs[i - 1].to + from) / 2 : -Infinity,
  right: i + 1 < runs.length ? (to + runs[i + 1].from) / 2 : Infinity,
}))

// At a seam both rows are thin over so many metres, in so many steps.
const SOFT = 1.6, STEPS = 14
// Calls `paint(moved, from, to, power)` for every part of the picture, from the left to the right; `put(x)` tells where on the screen
// a place x of the way lies in this row.
export function eachRun(put, wide, scale, paint) {
  const soft = (SOFT * scale) / 2
  for (const { moved, left, right } of RUNS) {
    const from = put(left), to = put(right)
    if (to + soft <= 0 || from - soft >= wide) continue
    for (const [edge, side] of [[from, 1], [to, -1]]) if (Number.isFinite(edge) && edge + soft > 0 && edge - soft < wide)
      for (let i = 0; i < STEPS; i++)
        paint(moved, edge + (i / STEPS * 2 - 1) * soft, edge + ((i + 1) / STEPS * 2 - 1) * soft, side > 0 ? (i + 0.5) / STEPS : 1 - (i + 0.5) / STEPS)
    paint(moved, Math.max(0, from + soft), Math.min(wide, to - soft), 1)
  }
}
