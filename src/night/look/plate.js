import { lettersOf, paintText } from './sign.js'

// Half the width of a plate as it is drawn: on a small screen it grows with its letters. `scale` is that of the view.
export const halfOfPlate = (scale, { half = 0.38, size = 0.16 } = {}) => (half * lettersOf({ scale: () => scale }, size)) / size
// An iron plate with a painted value, for a number that belongs to a part of a machine. `x, y` is its middle, `size` that of the letters.
// On a small screen the whole plate is larger, so that its letters can still be read. Boards of wood with one or two lines are in sign.js.
export function drawPlate(pen, x, y, value, { half: wide = 0.38, high: tall = 0.24, size: wanted = 0.16 } = {}) {
  const size = lettersOf(pen, wanted), grown = size / wanted, half = wide * grown, high = tall * grown
  const low = y - high / 2, top = y + high / 2, plate = [[x - half, low], [x + half, low], [x + half, top], [x - half, top]]
  pen.shape(plate)
  pen.bolts([[x - half + 0.025, top - 0.025], [x + half - 0.025, top - 0.025], [x - half + 0.025, low + 0.025], [x + half - 0.025, low + 0.025]], 0.009)
  pen.rim(plate, 0.012)
  paintText(pen, value, x, y, size)
}
