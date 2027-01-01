import { WINCH } from '../winch.js'
import { drawPiece, join, piece, strap } from './joinery.js'
import { rect } from './shapes.js'
import { drawSign } from './sign.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'

// The cabin, from the middle of the upper side of its floor.
const { half: HALF, h: H, roof: ROOF } = WINCH
export const HOOK = ROOF + 0.3
const TEETH = 9, tooth = (side, i) => {
  const y = -0.17 + (i * 0.34) / TEETH
  return [[side * (HALF - 0.05), y], [side * (HALF + 0.012), y + 0.006], [side * (HALF - 0.012), y + 0.034], [side * (HALF - 0.05), y + 0.034]]
}
const planks = Array.from({ length: 7 }, (_, i) => rect(-HALF + 0.05 + i * 0.2415, 0.02, -HALF + 0.05 + i * 0.2415 + 0.232, 0.46 + (i % 3) * 0.012))
const CABIN = piece(join(
  // The planks of the back wall, waist-high, and the corner posts.
  { solids: planks, lines: planks.map(([[x]], i) => [[x + 0.09, 0.05], [x + 0.1 + (i % 2) * 0.02, 0.4]]) },
  { solids: [rect(-HALF + 0.03, 0.3, HALF - 0.03, 0.35)], bolts: planks.map(([[x]]) => [x + 0.115, 0.325]) },
  ...[-1, 1].map((side) => ({
    solids: [rect(side * HALF - (side > 0 ? 0.055 : 0), 0, side * HALF + (side > 0 ? 0 : 0.055), ROOF - 0.05), [[side * 0.82, 1.2], [side * 0.82, 1.27], [side * 0.55, ROOF - 0.03], [side * 0.48, ROOF - 0.03]]],
    lines: [[[side * (HALF - 0.028), 0.08], [side * (HALF - 0.026), 1.4]]],
  })),
  // The floor of planks on two beams, and the roof.
  { solids: Array.from({ length: 8 }, (_, i) => rect(-HALF + i * 0.2204, -0.05, -HALF + i * 0.2204 + 0.213, 0)) },
  { solids: [rect(-HALF, -H, HALF, -0.045)], lines: [[[-HALF + 0.03, -H + 0.022], [HALF - 0.03, -H + 0.018]]], bolts: [-0.7, -0.25, 0.25, 0.7].map((x) => [x, -0.075]) },
  { solids: [[[-HALF - 0.03, ROOF - 0.075], [HALF + 0.03, ROOF - 0.075], [HALF + 0.03, ROOF - 0.02], [0.2, ROOF + 0.03], [-0.2, ROOF + 0.03], [-HALF - 0.03, ROOF - 0.02]]], lines: [[[-HALF, ROOF - 0.045], [HALF, ROOF - 0.045]]] },
  strap(-0.09, ROOF - 0.085, 0.09, ROOF + 0.045, [[-0.05, ROOF - 0.02], [0.05, ROOF - 0.02]]),
  { solids: [[[-0.022, ROOF + 0.03], [0.022, ROOF + 0.03], [0.016, HOOK - 0.09], [-0.016, HOOK - 0.09]]] },
  // The toothed irons that the catches grip.
  ...[-1, 1].map((side) => ({ solids: [rect(Math.min(side * (HALF - 0.075), side * (HALF - 0.04)), -0.18, Math.max(side * (HALF - 0.075), side * (HALF - 0.04)), 0.18), ...Array.from({ length: TEETH }, (_, i) => tooth(side, i))], bolts: [[side * (HALF - 0.058), 0.14], [side * (HALF - 0.058), -0.14]] })),
))
const CORD = { x: WINCH.cord + 0.13, y: ROOF - 0.09, long: 0.2 }
export function drawCabin(pen, kilograms, pulled, sway) {
  drawPiece(pen, CABIN)
  pen.line([[0, HOOK - 0.045], [0, HOOK - 0.12]], 0.02)
  pen.disc(0, HOOK - 0.05, 0.045)
  pen.traceRing(0, HOOK - 0.05, 0.026, 0.012)
  for (const x of [-0.58, -0.2]) pen.line([[x, ROOF - 0.07], [x, ROOF - 0.2]], 0.012)
  drawSign(pen, -0.38, ROOF - 0.16, ['кабина', `${kilograms} кг`], { seed: 33, size: 0.19 })
  // The cord goes up through the roof to the wire of the winch.
  pen.line([[CORD.x, CORD.y], [CORD.x, ROOF + 0.02]], 0.014)
  drawTassel(pen, CORD.x, CORD.y, CORD.long, TUG * pulled, sway)
}
export const cordAt = (pulled) => [CORD.x, tasselGrip(CORD.y, CORD.long, TUG * pulled)]
