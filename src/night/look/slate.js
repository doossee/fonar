// The lowest letters that can still be read, and the room that the buttons for the thumbs take at each side, in pixels.
const READABLE = 13, THUMBS = 156
// Words fade out over this many metres when what they belong to leaves the view or goes behind the buttons.
const FADE = 0.35

// The tools for writing over the world in one frame: words stay readable on any screen and stay inside the view.
// `view.hud` is the lower right corner of the plate with the task and the hint, in the world.
export function createSlate(chalk, view) {
  // On a small screen the letters keep their height in pixels, and rows of them move apart.
  const least = READABLE / view.scale, row = Math.max(1, least / 0.24)
  const seen = (x) => x >= view.left && x <= view.right
  // How much of the view the buttons for the thumbs cover at each side at this height.
  const thumbs = (y) => (y < view.low ? THUMBS / view.scale : 0)
  // `still` leaves words out when they do not fit where they belong, `before` ends them at the latest at this x.
  // `clear` is for the words of a whole machine: how high the first of their rows stands. When the plate with the task and the
  // hint reaches down to it, all the rows step aside together.
  // `share` below 1 makes the words paler.
  function text(x, y, value, { color, size: wanted = 0.2, align = 'center', still = false, clear = -Infinity, before = Infinity, share = 1 } = {}) {
    const size = Math.max(wanted, least), covered = thumbs(y - size / 2), edge = covered || 0.15
    const alpha = Math.min(share, (Math.min(x - view.left, view.right - x) - (covered ? edge - FADE : 0)) / FADE)
    if (alpha <= 0) return
    const wide = chalk.width(value, size, color), begin = Math.min(x - wide * { left: 0, center: 0.5, right: 1 }[align], before - wide)
    const left = clear + size / 2 > view.hud.y ? Math.max(begin, view.hud.x + 0.2) : begin
    // What is written next to something in sight stays in sight whole.
    const shift = Math.max(view.left + edge - left, 0) - Math.max(left + wide - view.right + edge, 0)
    const room = still ? Math.min(left - view.left, view.right - left - wide) - edge : FADE
    if (room > 0) chalk.text(left + shift, y, value, { color, size, align: 'left', alpha: Math.min(alpha, room / FADE) })
  }
  // A distance between two marks: along the ground, or down a wall.
  function span(from, to, y, label) {
    chalk.strokes([[[from, y], [to, y]], ...[from, to].map((x) => [[x, y + 0.1], [x, y - 0.1]])])
    // The label stands in the middle of what is seen of the distance.
    const low = y - 0.3 * row, aside = thumbs(low)
    const a = Math.max(Math.min(from, to), view.left + aside), b = Math.min(Math.max(from, to), view.right - aside)
    text(b > a ? (a + b) / 2 : (from + to) / 2, low, label, { size: 0.26 })
  }
  const wide = (value, size) => chalk.width(value, Math.max(size, least))
  // Whether someone who flies at `p` covers a word that begins at `left` in a row at the height `y`.
  const covered = (p, left, y, value, size) => Math.abs(p.x - Math.max(left, Math.min(left + wide(value, size), p.x))) < 0.5 && Math.abs(p.y - y) < 0.95
  function height(x, y0, y1, label, { align = 'left', at = 0.5, under = false } = {}) {
    chalk.strokes([[[x, y0], [x, y1]], ...[y0, y1].map((y) => [[x - 0.1, y], [x + 0.1, y]])])
    // Where the view ends too soon for it the label stands on the other side of the line, or `under` it.
    const room = align === 'left' ? view.right - x : x - view.left, fits = room > wide(label, 0.26) + 0.33
    if (under && !fits) return text(x, y0 - 0.24 * row, label, { size: 0.26 })
    const right = (align === 'left') === fits
    text(x + (right ? 0.18 : -0.18), y0 + (y1 - y0) * at, label, { size: 0.26, align: right ? 'left' : 'right' })
  }
  return { thumbs, wide, covered, seen, row, text, span, height, strokes: chalk.strokes, arrow: chalk.arrow, dots: chalk.dots }
}
