import { LAND } from '../world.js'

// Whoever turns in the air reaches further out than their body in the physics. Beside a rock the figure is drawn so much
// aside that nothing of it goes into the stone.

// What sticks out of the figure, each with half of its width.
const partsOf = ({ head, pom, pelvis, boots, legs, arms, flame }) => [
  [...head.at, 0.17], [...pom, 0.05], [...pelvis, 0.15], [...flame, 0.1],
  ...boots.map(({ at }) => [...at, 0.08]), ...legs.map(([, knee]) => [...knee, 0.06]), ...arms.map(([, , wrist]) => [...wrist, 0.07]),
]
// How far aside the figure goes that stands at x, y and is turned by an angle: to the right is positive.
export function asideFrom(figure, { x, y }, angle) {
  const c = Math.cos(angle), s = Math.sin(angle), parts = partsOf(figure).map(([ahead, up, r]) => [x + ahead * c - up * s, y + ahead * s + up * c, r])
  // A part that is only a little lower than the edge of the rock goes over it.
  const inside = (gap) => Math.max(0, ...LAND.flatMap((rock) => parts.map(([px, py, r]) => Math.min(gap(rock, px, r), rock.top - py))))
  return inside(({ x1 }, px, r) => (x1 <= x ? x1 - px + r : 0)) - inside(({ x0 }, px, r) => (x0 >= x ? px + r - x0 : 0))
}
