import { AT } from '../way.js'
import { TAU } from '../units.js'
import { HEIGHT } from './forest.js'
import { beam, cut, paint, ring, shape } from './brush.js'
import { smooth } from './ease.js'

// What people left in this forest long ago. It stands far behind the path, one ruin for each place,
// and comes out of the mist only while the child is near. Units are those of the forest tiles.
const WIDE = 1100
const FLOOR = 712
const INK = '#7a8280'

const cable = (g, width, [ax, ay], [bx, by], sag) => {
  g.lineWidth = width
  g.beginPath()
  g.moveTo(ax, ay)
  g.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag * 2, bx, by)
  g.stroke()
}
const spokes = (g, x, y, r, count, width, turn = 0) => {
  for (let i = 0; i < count; i++) {
    const a = turn + (i / count) * TAU
    beam(g, width, [x, y], [x + Math.cos(a) * r, y + Math.sin(a) * r])
  }
}
const windows = (g, x, y, columns, rows, w, h, stepX, stepY, bars = true) => {
  cut(g, () => {
    for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) g.fillRect(x + i * stepX, y + j * stepY, w, h)
  })
  if (!bars) return
  for (let i = 0; i < columns; i++)
    for (let j = 0; j < rows; j++) {
      beam(g, 2, [x + i * stepX + w / 2, y + j * stepY], [x + i * stepX + w / 2, y + j * stepY + h])
      beam(g, 2, [x + i * stepX, y + j * stepY + h * 0.4], [x + i * stepX + w, y + j * stepY + h * 0.4])
    }
}
// A tower of two or more legs with crossed braces; `half` is half its width at the foot and at the top.
const trestle = (g, x, y0, y1, [half0, half1], floors, legs = 2, width = 7) => {
  const at = (t, k) => [x + (half0 + (half1 - half0) * t) * k, y0 + (y1 - y0) * t]
  for (let i = 0; i < legs; i++) beam(g, width, at(0, -1 + (2 * i) / (legs - 1)), at(1, -1 + (2 * i) / (legs - 1)))
  for (let i = 0; i < floors; i++) {
    const a = i / floors, b = (i + 1) / floors
    beam(g, width * 0.7, at(b, -1.08), at(b, 1.08))
    beam(g, width * 0.45, at(a, -1), at(b, 1))
    beam(g, width * 0.45, at(a, 1), at(b, -1))
  }
}

const RUINS = {
  // A mill: a covered belt climbs to its loft.
  mill(g) {
    shape(g, [70, 668], [560, 352], [560, 310], [70, 626])
    shape(g, [30, FLOOR], [30, 640], [62, 606], [118, 606], [118, FLOOR])
    const middle = (x) => 647 - (x - 70) * 0.645
    cut(g, () => {
      for (let x = 116; x < 520; x += 48) shape(g, [x, middle(x) - 9], [x + 24, middle(x + 24) - 9], [x + 24, middle(x + 24) + 7], [x, middle(x) + 7])
    })
    trestle(g, 210, FLOOR, 560, [20, 12], 2, 2, 6)
    trestle(g, 340, FLOOR, 478, [26, 12], 3, 2, 6)
    trestle(g, 460, FLOOR, 402, [30, 12], 4, 2, 6)
    shape(g, [540, FLOOR], [540, 300], [530, 300], [606, 236], [612, 292], [690, 228], [696, 286], [744, 246], [752, 262], [764, 256], [772, 300], [772, FLOOR])
    windows(g, 566, 338, 4, 4, 24, 46, 50, 82)
    cut(g, () => shape(g, [700, 262], [736, 240], [752, 300], [724, 318], [704, 296]))
    beam(g, 5, [700, 236], [756, 322])
    shape(g, [836, FLOOR], [850, 142], [842, 142], [842, 122], [896, 122], [896, 142], [888, 142], [904, FLOOR])
    beam(g, 3, [912, FLOOR], [894, 122])
    for (let i = 0; i < 24; i++) beam(g, 2, [902 - i * 0.2, 690 - i * 23], [912 - i * 0.7, 690 - i * 23])
  },
  // Pylons of an old ropeway.
  ropeway(g) {
    const heads = [[150, 330], [560, 214], [930, 128]]
    heads.forEach(([x, y], i) => {
      trestle(g, x, FLOOR, y, [44 + i * 12, 11], 5 + i, 2, 6)
      beam(g, 9, [x - 50, y], [x + 50, y])
      beam(g, 5, [x - 48, y], [x, y - 26], [x + 48, y])
      for (const side of [-46, 46]) ring(g, x + side, y - 8, 9, 5)
    })
    const rope = (dy, dx) => {
      cable(g, 3, [-20, 392 + dy], [150 + dx, 322 + dy], 16)
      cable(g, 3, [150 + dx, 322 + dy], [560 + dx, 206 + dy], 34)
      cable(g, 3, [560 + dx, 206 + dy], [930 + dx, 120 + dy], 30)
      cable(g, 3, [930 + dx, 120 + dy], [1120, 86 + dy], 10)
    }
    rope(0, -46)
    rope(0, 46)
  },
  // A watch tower above the trees.
  tower(g) {
    trestle(g, 640, FLOOR, 262, [104, 58], 4, 3, 9)
    shape(g, [548, 262], [732, 262], [732, 248], [548, 248])
    beam(g, 4, [556, 250], [556, 214], [724, 214], [724, 250])
    for (let x = 572; x < 724; x += 18) beam(g, 3, [x, 250], [x, 214])
    for (const x of [574, 706]) beam(g, 7, [x, 250], [x, 150])
    beam(g, 6, [640, 250], [640, 128])
    shape(g, [540, 162], [644, 92], [676, 110], [670, 118], [690, 120], [742, 160], [728, 162], [704, 150], [694, 164], [580, 158])
    beam(g, 5, [498, FLOOR], [590, 256])
    beam(g, 5, [520, FLOOR], [608, 256])
    for (let i = 1; i < 18; i++) if (i !== 7 && i !== 8) beam(g, 3, [498 + i * 5.1, FLOOR - i * 25.3], [520 + i * 4.9, FLOOR - i * 25.3])
  },
  // A bridge of stone whose middle has fallen.
  arches(g) {
    shape(g, [-20, FLOOR], [-20, 388], [420, 388], [436, 402], [424, 416], [450, 432], [434, 452], [398, 470], [404, FLOOR])
    shape(g, [764, FLOOR], [770, 520], [742, 492], [756, 470], [724, 444], [740, 420], [722, 404], [738, 388], [1120, 388], [1120, FLOOR])
    for (const [a, b] of [[-20, 414], [748, 1120]]) for (let x = a + 6; x < b - 14; x += 26) g.fillRect(x, 372, 15, 18)
    cut(g, () => {
      for (const [x, r] of [[72, 66], [234, 66], [858, 66], [1020, 66]]) {
        g.beginPath()
        g.arc(x, 520, r, Math.PI, 0)
        g.lineTo(x + r, FLOOR)
        g.lineTo(x - r, FLOOR)
        g.fill()
      }
      for (const [x, r] of [[72, 66], [234, 66], [858, 66], [1020, 66]]) ring(g, x, 520, r + 13, 2)
      for (let i = 0; i < 46; i++) g.fillRect((i * 97) % 1100, 402 + ((i * 53) % 280), 12 + (i % 4) * 5, 2)
    })
    for (const [x, y, r] of [[470, 700, 30], [520, 706, 20], [560, 698, 34], [622, 706, 22], [690, 700, 28]]) shape(g, [x - r, FLOOR + 8], [x - r * 0.8, y - r * 0.5], [x - r * 0.1, y - r * 0.9], [x + r * 0.8, y - r * 0.4], [x + r, FLOOR + 8])
    beam(g, 5, [430, 408], [474, 372], [470, 340])
    beam(g, 3, [470, 356], [488, 336])
  },
  // A railway station where no train comes any more: a water tower, a signal and the house.
  station(g) {
    trestle(g, 262, FLOOR, 330, [62, 50], 3, 3, 9)
    shape(g, [190, 330], [334, 330], [338, 190], [262, 142], [186, 190])
    for (const y of [214, 256, 302]) beam(g, 4, [184, y], [340, y])
    beam(g, 9, [334, 300], [392, 300], [396, 384])
    shape(g, [386, 382], [406, 382], [402, 414], [390, 414])
    beam(g, 4, [262, 142], [262, 116])
    shape(g, [650, FLOOR], [650, 486], [616, 486], [690, 412], [880, 412], [954, 486], [920, 486], [920, FLOOR])
    shape(g, [742, 420], [742, 340], [730, 340], [785, 296], [840, 340], [828, 340], [828, 420])
    shape(g, [864, 420], [864, 372], [886, 372], [886, 430])
    cut(g, () => {
      g.beginPath()
      g.arc(785, 362, 20, 0, TAU)
      g.fill()
    })
    ring(g, 785, 362, 20, 4)
    beam(g, 3, [785, 362], [785, 348])
    beam(g, 3, [785, 362], [796, 368])
    windows(g, 676, 534, 2, 1, 32, 58, 52, 1)
    windows(g, 812, 534, 2, 1, 32, 58, 52, 1)
    cut(g, () => g.fillRect(782, 566, 18, 146))
    beam(g, 6, [616, 508], [500, 532])
    beam(g, 5, [512, 530], [512, FLOOR])
    beam(g, 9, [1034, FLOOR], [1034, 236])
    beam(g, 4, [1034, 236], [1034, 214])
    beam(g, 11, [1034, 262], [962, 230])
    beam(g, 11, [1034, 344], [954, 344])
    for (let y = 380; y < FLOOR; y += 22) beam(g, 3, [1034, y], [1048, y])
    beam(g, 3, [1048, 250], [1048, FLOOR])
  },
  // A crane with a wheel in which people walked.
  crane(g) {
    beam(g, 20, [600, FLOOR], [600, 176])
    beam(g, 9, [470, FLOOR], [596, 470])
    beam(g, 9, [730, FLOOR], [604, 470])
    beam(g, 7, [500, 654], [700, 654])
    beam(g, 15, [398, 318], [938, 118])
    beam(g, 8, [600, 396], [824, 166])
    beam(g, 6, [600, 180], [420, 306])
    beam(g, 5, [600, 180], [880, 138])
    for (let i = 0; i < 7; i++) beam(g, 4, [630 + i * 28, 368 - i * 29], [640 + i * 34, 232 - i * 12.6])
    ring(g, 452, 412, 92, 11)
    ring(g, 452, 412, 78, 4)
    spokes(g, 452, 412, 88, 8, 5, 0.2)
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU
      beam(g, 3, [452 + Math.cos(a) * 78, 412 + Math.sin(a) * 78], [452 + Math.cos(a) * 96, 412 + Math.sin(a) * 96])
    }
    beam(g, 9, [396, 520], [420, 316])
    beam(g, 9, [516, 520], [470, 300])
    beam(g, 11, [380, 520], [612, 520])
    ring(g, 926, 124, 12, 6)
    beam(g, 3, [452, 404], [600, 230], [926, 112])
  },
  // The head of a mine: two wheels over the shaft.
  headframe(g) {
    trestle(g, 660, FLOOR, 178, [66, 40], 4, 2, 11)
    beam(g, 13, [960, FLOOR], [694, 184])
    beam(g, 9, [908, FLOOR], [676, 260])
    for (let i = 1; i < 8; i++) beam(g, 4, [960 - i * 33, FLOOR - i * 65.5], [908 - i * 29, FLOOR - i * 56.5])
    shape(g, [586, 184], [740, 184], [740, 172], [586, 172])
    beam(g, 4, [590, 172], [590, 146], [736, 146], [736, 172])
    for (const [x, r] of [[640, 46], [694, 40]]) {
      ring(g, x, 128, r, 7)
      spokes(g, x, 128, r, 6, 3, 0.3)
      ring(g, x, 128, 6, 6)
    }
    shape(g, [598, 104], [668, 58], [742, 104], [728, 104], [668, 70], [612, 104])
    beam(g, 3, [640, 82], [250, 566])
    beam(g, 3, [694, 88], [262, 574])
    shape(g, [140, FLOOR], [140, 560], [126, 560], [218, 498], [310, 560], [296, 560], [296, FLOOR])
    windows(g, 164, 590, 3, 1, 24, 44, 40, 1)
    shape(g, [726, FLOOR], [726, 612], [850, 556], [876, 580], [876, FLOOR])
  },
  // A tower with a clock that has stopped.
  clock(g) {
    shape(g, [548, FLOOR], [556, 262], [540, 262], [540, 244], [560, 238], [560, 224], [640, 92], [646, 40], [652, 92], [712, 190], [704, 200], [720, 206], [732, 224], [732, 238], [752, 244], [752, 262], [736, 262], [744, FLOOR])
    cut(g, () => {
      g.beginPath()
      g.arc(646, 326, 50, 0, TAU)
      g.fill()
      for (const x of [596, 646, 696]) {
        g.beginPath()
        g.arc(x, 470, 13, Math.PI, 0)
        g.lineTo(x + 13, 540)
        g.lineTo(x - 13, 540)
        g.fill()
      }
      shape(g, [672, 140], [706, 194], [690, 204], [668, 178])
    })
    ring(g, 646, 326, 50, 7)
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU
      beam(g, i % 3 ? 3 : 6, [646 + Math.cos(a) * 38, 326 + Math.sin(a) * 38], [646 + Math.cos(a) * 47, 326 + Math.sin(a) * 47])
    }
    beam(g, 6, [646, 326], [630, 304])
    beam(g, 4, [650, 332], [668, 288])
    shape(g, [744, FLOOR], [744, 556], [770, 540], [776, 562], [830, 548], [842, 590], [866, 584], [880, FLOOR])
    windows(g, 776, 604, 2, 1, 22, 44, 44, 1, false)
    shape(g, [430, FLOOR], [436, 640], [462, 622], [470, 646], [502, 600], [548, 588], [548, FLOOR])
    beam(g, 4, [640, 92], [652, 60])
  },
  // A windmill; its sails are drawn apart, because the wind still turns them.
  windmill(g) {
    shape(g, [500, FLOOR], [544, 330], [534, 330], [540, 304], [556, 268], [598, 248], [640, 262], [660, 300], [668, 330], [656, 330], [700, FLOOR])
    beam(g, 6, [462, 520], [738, 520])
    for (let x = 466; x <= 738; x += 17) beam(g, 3, [x, 520], [x, 498])
    beam(g, 3, [464, 498], [738, 498])
    for (const x of [486, 716]) beam(g, 5, [x, 520], [x + (x < 600 ? 40 : -40), 580])
    // Its windows are dark: the only light in sight has to be the house at the end of the way.
    g.fillStyle = 'rgba(58,65,63,0.55)'
    for (const [x, y, w, h] of [[588, 400, 24, 40], [584, 560, 30, 46]]) g.fillRect(x, y, w, h)
    cut(g, () => {
      g.beginPath()
      g.arc(600, 690, 20, Math.PI, 0)
      g.lineTo(620, FLOOR)
      g.lineTo(580, FLOOR)
      g.fill()
    })
    beam(g, 5, [640, 280], [880, 660], [866, FLOOR])
  },
}
// The four sails: a pole each, with a lattice on one side, some of it torn away.
function sails(g) {
  g.translate(WIDE / 2, WIDE / 2)
  for (let k = 0; k < 4; k++) {
    beam(g, 8, [0, 0], [0, -262])
    const whole = [9, 6, 9, 7][k]
    for (let i = 0; i <= whole; i++) beam(g, 2.5, [-6, -54 - i * 22], [44, -54 - i * 22])
    beam(g, 3, [44, -54], [44, -54 - whole * 22])
    beam(g, 2.5, [22, -54], [22, -54 - whole * 22])
    g.rotate(TAU / 4)
  }
  g.beginPath()
  g.arc(0, 0, 13, 0, TAU)
  g.fill()
}
// Parts that still hang and sway a little in the wind. Each is drawn round its own point of rest.
const LOOSE = {
  // Buckets on the rope.
  ropeway: {
    size: 170, sway: 0.055, pace: 1.15, at: [[300, 316], [420, 280], [706, 208]],
    draw(g) {
      beam(g, 3, [0, 0], [7, 20], [0, 40])
      shape(g, [-24, 38], [24, 38], [17, 72], [-17, 72])
      beam(g, 4, [-24, 40], [0, 20], [24, 40])
    },
  },
  // The hook of the crane.
  crane: {
    size: 760, sway: 0.022, pace: 0.62, at: [[938, 124]],
    draw(g) {
      beam(g, 3, [0, 0], [0, 304])
      beam(g, 5, [0, 302], [0, 322], [-12, 334], [-24, 322])
    },
  },
}
const PLACES = [
  { ruin: 'mill', x: AT.belts + 14, shift: 0.1 },
  { ruin: 'ropeway', x: AT.cart + 13.6, shift: 0.02 },
  { ruin: 'tower', x: AT.crate + 6, shift: 0 },
  { ruin: 'arches', x: AT.weight + 14, shift: 0 },
  { ruin: 'station', x: AT.push + 17, shift: 0 },
  { ruin: 'crane', x: AT.throw + 14.6, shift: 0.04 },
  { ruin: 'headframe', x: AT.slope + 9.6, shift: -0.27 },
  { ruin: 'clock', x: AT.swing + 8, shift: -0.06 },
  { ruin: 'windmill', x: AT.lever + 13.35, shift: 0.18 },
]
const DEPTH = 0.19
const CLEAR = 8
const HIDDEN = 13

// What runs on beyond the picture, like a rope or an arch, is lost in the mist. So are the feet, wherever no hill hides them.
function fade(g) {
  const across = g.createLinearGradient(0, 0, WIDE, 0), down = g.createLinearGradient(0, FLOOR - 70, 0, FLOOR)
  for (const [mist, ...stops] of [[across, [0, 0], [0.14, 1], [0.86, 1], [1, 0]], [down, [0, 1], [1, 0]]]) {
    for (const [stop, alpha] of stops) mist.addColorStop(stop, `rgba(0,0,0,${alpha})`)
    g.globalCompositeOperation = 'destination-in'
    g.fillStyle = mist
    g.fillRect(0, 0, WIDE, HEIGHT)
  }
}
export function createRuins() {
  const picture = (draw, wide = WIDE, high = WIDE) => paint(draw, { wide, high, blur: 2.1, ink: INK })
  const images = new Map(PLACES.map(({ ruin }) => [ruin, picture((g) => { RUINS[ruin](g); fade(g) }, WIDE, HEIGHT)]))
  const vanes = picture(sails)
  const loose = new Map(Object.entries(LOOSE).map(([ruin, { size, draw }]) =>
    [ruin, picture((g) => { g.translate(size / 2, size / 2); draw(g) }, size, size)]))
  return function draw(g, w, h, camera, scale, time) {
    for (const { ruin, x, shift } of PLACES) {
      const away = smooth((Math.abs(camera.x - x) - CLEAR) / (HIDDEN - CLEAR))
      if (away === 1) continue
      const size = (h * 1.24) / HEIGHT
      g.save()
      g.globalAlpha = 1 - away
      g.translate(w * (0.5 + shift) + (x - camera.x) * scale * DEPTH, Math.min(0, camera.y * scale * DEPTH * 0.25 - h * 0.155))
      g.scale(size, size)
      g.drawImage(images.get(ruin), -WIDE / 2, 0)
      const part = LOOSE[ruin]
      part?.at.forEach(([px, py], i) => {
        g.save()
        g.translate(px - WIDE / 2, py)
        g.rotate(Math.sin(time * part.pace + i * 1.7) * part.sway * (0.6 + 0.4 * Math.sin(time * 0.23 + i)))
        g.drawImage(loose.get(ruin), -part.size / 2, -part.size / 2)
        g.restore()
      })
      if (ruin === 'windmill') {
        g.translate(598 - WIDE / 2, 290)
        g.rotate(time * 0.22)
        g.drawImage(vanes, -WIDE / 2, -WIDE / 2)
      }
      g.restore()
    }
  }
}
