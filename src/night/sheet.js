import { DRAWN, el, ink } from './ink.js'
import { writtenLine } from './sum.js'
import { sketchOf } from './look/sketches.js'
import { forTouch } from './touchwords.js'

// Texts as pages of the notebook.

// A short word does not hang at the end of a line, a number stays with its unit, and a sign never begins a line.
export const tie = (text) => text
  .replace(/(^|[\s(«])((?:(?:\p{L}{1,2}|над|под|без|для|при|раз) )+)/gu, (all, before, words) => before + words.replace(/ /g, '\u00a0'))
  .replace(/(\d) (?=(м|с|кг|Н|метр\p{L}*|секунд\p{L}*)(?!\p{L}))/gu, '$1\u00a0').replace(/м\/с/g, 'м/\u2060с').replace(/ (?=[×=:<>≈−+→] )/g, '\u00a0').replace(/× /g, '×\u00a0')
// A short calculation inside a text is not broken.
export const calm = (text) => text.replace(/[\d√(][\d ,×:+−()²√=≈]{0,22}\d/g, (sum) => sum.replace(/ /g, '\u00a0')).replace(/([a-z]) ([×:]) (?=[a-z\d])/g, '$1\u00a0$2\u00a0')
const touch = matchMedia('(pointer: coarse)').matches
export const spoken = (text) => (touch ? forTouch(text) : text)
// The line of a root goes over everything under it, so this one is stretched.
const ROOT = '<svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M.6 12.6 2.7 11.2 5.2 18.8 9.6.7"/></svg>'
const formulaOf = (value) => value.split(/(√\([^()]*\)|π)/).map((part, i) => {
  if (i % 2 === 0) return part
  const under = part.slice(2, -1), root = part !== 'π'
  const sign = Object.assign(document.createElement('span'), {
    className: root ? 'root' : 'pi', role: 'img', ariaLabel: root ? `корень из ${under}` : 'пи', innerHTML: root ? ROOT : DRAWN.π,
  })
  sign.append(under)
  return sign
})
// Safari breaks a line before a square, whatever joins it to the unit.
const whole = (part) => (typeof part === 'string' ? part.split(/(\S*²)/).map((word, i) => (i % 2 ? el('span', 'whole', word) : word)) : [part])
// **These words** are bold.
const wordsOf = (text) => tie(calm(spoken(text))).split('**').flatMap((part, i) => (i % 2 ? el('b', '', ...formulaOf(part)) : formulaOf(part).flatMap(whole)))

// The page of a law: what has been found out at a place, with its sketch.
export function lawOf({ title, text, formula, note }, sketch) {
  const line = (tag, name, value) => el(tag, name, ...formulaOf(tie(value)))
  return el('article', 'law',
    el('div', 'law-side', sketchOf(sketch), line('p', 'note', note)),
    el('div', 'law-words', line('h2', '', title), line('p', '', text), line('p', 'formula', formula)))
}

const termOf = ([name, letter, unit, words]) => el('div', 'term',
  el('dt', '', el('span', 'term-name', tie(name)), ...(letter ? [' ', el('span', 'term-letter', letter)] : []), ' ', el('span', 'term-unit', ...(unit === '√' ? ink(unit) : [tie(unit)]))),
  el('dd', '', ...wordsOf(words)))
const PIECES = {
  p: (text) => [el('p', '', ...wordsOf(text))],
  head: (text) => [el('h3', '', tie(text))],
  rule: (text) => [el('p', 'formula', ...formulaOf(tie(text)))],
  terms: (terms) => [el('dl', 'terms', ...terms.map(termOf))],
  steps: (steps) => [el('ol', 'steps', ...steps.map(({ name, line }) => el('li', '', el('span', 'step-name', tie(name)), ' ', el('span', 'step-line', ...formulaOf(tie(line))))))],
  sketch: (name) => [sketchOf(name)],
  // `compare` is for a page that holds the right calculation too.
  own: (lines, compare) => [el('section', 'own', el('h3', '', 'Твои строки на\u00a0доске'), ...(lines.length
    ? [el('ol', 'steps', ...lines.map((line) => el('li', '', el('span', 'step-line', ...ink(writtenLine(line)))))),
      compare && el('p', '', tie('Сравни их с расчётом. Последняя цифра может отличаться из-за округления. Если разница больше, там и ошибка. Если всё совпало, проверь, что стояло на машине.'))].filter(Boolean)
    : [el('p', '', tie('В ту ночь доска осталась пустой.'))]))],
}
export const sheetOf = (title, pieces) => el('article', 'sheet', el('h2', '', tie(title)), ...pieces.flatMap(([kind, ...values]) => PIECES[kind](...values)))
