// What the pages and the slate of the notebook share: elements with a class, and text in ink.
export function el(tag, name, ...inside) {
  const node = Object.assign(document.createElement(tag), { className: name })
  node.append(...inside)
  return node
}

// The hand has no letters for these signs, so they are drawn.
const drawn = (box, path) => `<svg viewBox="${box}" aria-hidden="true"><path d="${path}"/></svg>`
export const DRAWN = {
  '√': drawn('0 0 12 20', 'M.6 12.6 2.7 11.2 5.2 18.8 9.2 1.4 11.8 1.2'),
  π: drawn('0 0 12 12', 'M.8 3.6C2 1.7 3.4 2 5.6 2.3c2.4.4 4 .3 5.8-.8M4.3 2.4C4.2 5.4 3.6 8.5 1.9 11M8 2.6C7.6 5.6 7.2 8.6 8.1 10.2c.6 1 1.6.8 2.5 0'),
  '⌫': drawn('0 0 30 20', 'M10 2.4C16 1.8 22 2 28 2.3 28.4 7.4 28.3 12.5 27.9 17.7 22 18 16 18.1 10.2 17.6 7.2 15.3 4.5 12.9 1.8 10 4.4 7.2 7 4.7 10 2.4M14.2 6.5C16.8 8.7 19.2 11 21.8 13.6M21.6 6.3C19 8.7 16.6 11.2 14.3 13.8'),
}
const signOf = (sign) => Object.assign(el('span', 'slate-drawn'), { role: 'img', ariaLabel: sign === '√' ? 'корень из' : 'пи', innerHTML: DRAWN[sign] })
// Text in ink: with the two signs drawn, some air after a square, and no sign left alone at the beginning of a line.
export const ink = (text) => text.replace(/ (?=[×:+−=≈]( |$))/g, '\u00a0').replace(/²/g, '²\u2009').split(/([√π])/).filter(Boolean).map((part) => (DRAWN[part] ? signOf(part) : part))
