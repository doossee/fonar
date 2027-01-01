import { number } from '../lessons.js'
import { SLOPE, liftSeat } from '../slope.js'
import { drawSign } from './sign.js'
import { arc, rect } from './shapes.js'
import { grain, part, stamp } from './tackle.js'
import { TUG, drawTassel, tasselGrip } from './tassel.js'

// The cabin that the rope draws up. Its frame is measured from the middle of its floor.
const { half: HALF, h } = SLOPE
export const ROOF = 1.79
export const HOOK = 0.38
// Thin laths, light as a basket: crossed cords keep the frame square.
const CABIN = part(({ shape, rod, disc, bore, line, rivets }) => {
  const x = HALF - 0.018, ring = ROOF + HOOK - 0.11
  for (let i = 0; i < 8; i++) shape(rect(-HALF + i * 0.2204, h / 2 - 0.03, -HALF + i * 0.2204 + 0.212, h / 2))
  shape(rect(-HALF, -h / 2, HALF, -h / 2 + 0.026))
  for (const at of [-0.84, -0.42, 0, 0.42, 0.84]) shape(rect(at - 0.03, -h / 2, at + 0.03, h / 2 - 0.02))
  for (const side of [-1, 1]) {
    shape(rect(side * x - 0.017, 0, side * x + 0.017, ROOF - 0.01))
    rod([[side * 0.82, ROOF], [0, ring - 0.03]], 0.014)
    rod([[-side * (x - 0.01), h / 2 + 0.01], [side * (x - 0.01), ROOF - 0.05]], 0.011)
    for (const y of [0.16, 1.62]) shape(rect(Math.min(side * x, side * (HALF + 0.07)), y - 0.02, Math.max(side * x, side * (HALF + 0.07)), y + 0.02))
  }
  shape(rect(-HALF - 0.02, ROOF - 0.036, HALF + 0.02, ROOF))
  disc(0, ring, 0.036)
  bore(0, ring, 0.02)
  // The hook at the end of the rope.
  rod([[0, ring + 0.11], [0, ring + 0.07], ...arc(-0.006, ring + 0.024, 0.042, 1.3, -2.9, 12)], 0.015)
  disc(0, ring + 0.11, 0.024)
  line([[-HALF, ROOF - 0.018], [HALF, ROOF - 0.018]])
  rivets([-0.84, -0.42, 0, 0.42, 0.84].map((at) => [at, 0]), 0.007)
})
// The crate with the load, one metre wide in its own frame. The heavier the cabin of the night, the bigger it is.
const CRATE = part(({ shape, line, rivets }) => {
  shape(rect(-0.5, 0, 0.5, 0.86))
  for (const y of [0.29, 0.57]) line([[-0.48, y], [0.48, y + 0.006]])
  line(...grain([-0.48, 0.14], [0.48, 0.14], 0.2, 31), ...grain([-0.48, 0.43], [0.48, 0.43], 0.2, 32), ...grain([-0.48, 0.71], [0.48, 0.71], 0.2, 33))
  for (const x of [-0.4, 0.4]) {
    shape(rect(x - 0.07, -0.02, x + 0.07, 0.89))
    line([[x - 0.065, 0], [x - 0.065, 0.88]], [[x + 0.065, 0], [x + 0.065, 0.88]])
    rivets([[x, 0.14], [x, 0.43], [x, 0.72]], 0.02)
  }
})
const sizeOf = ({ m }) => 0.36 + (m - 40) * 0.0072

// The bolt under the lug of the mast holds the cabin down; the cord with the tassel draws it.
const BELL = { x: -0.8, y: 0.335, arm: 0.09, shoot: 0.055 }, LONG = 0.52, TOP = ROOF - 0.05
export const cordGrip = ({ lift }, pulled) => ({ x: SLOPE.liftX + SLOPE.cord, y: liftSeat(lift).y + tasselGrip(TOP, LONG, TUG * pulled) })
function drawBolt(pen, pulled, sway) {
  const { x, y, arm, shoot } = BELL, out = pulled * shoot, c = Math.sqrt(arm ** 2 - out ** 2)
  pen.line([[x + out, y - c], [x, y], [x + c, y + out]], 0.016)
  pen.line([[x + out, y - arm], [x + out - 0.18, y - arm]], 0.022)
  pen.line([[x + c, y + out], [x + arm, TOP], [SLOPE.cord, TOP]], 0.009)
  drawTassel(pen, SLOPE.cord, TOP, LONG, TUG * pulled, sway)
}
export function drawCabin(pen, { q }, { x, y }, { lean, pulled, sway }) {
  pen.frame(x, y, 0, () => {
    pen.g.transform(1, 0, lean, 1, 0, 0)
    stamp(pen, CABIN)
    const size = sizeOf(q)
    pen.frame(HALF - 0.06 - size / 2, h / 2, 0, () => {
      pen.g.scale(size, size)
      stamp(pen, CRATE, 0.011 / size)
    })
    drawBolt(pen, pulled, sway)
    // Over the roof, where no hat hides it.
    drawSign(pen, 0.42, ROOF + 0.02 + Math.max(0.21, 12 / pen.scale()) * 2.3, ['с тобой', `${number(q.m)} кг`], { seed: 17, size: 0.21 })
  })
}
