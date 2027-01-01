import { markEdges } from './edges.js'
import { DRAWN, el, ink } from './ink.js'
import { oddUnit, read, troubleWords, written, writtenLine } from './sum.js'

// Every key by the name of its place in slate.css.
const KEYS = [
  ['7', 'n7'], ['8', 'n8'], ['9', 'n9'], ['4', 'n4'], ['5', 'n5'], ['6', 'n6'], ['1', 'n1'], ['2', 'n2'], ['3', 'n3'], ['0', 'n0'],
  [',', 'comma', 'Запятая'], [':', 'over', 'Разделить'], ['×', 'times', 'Умножить'], ['−', 'minus', 'Вычесть'], ['+', 'plus', 'Прибавить'],
  ['(', 'open', 'Открыть скобку'], [')', 'close', 'Закрыть скобку'], ['²', 'square', 'В квадрате'], ['√', 'root', 'Корень'], ['π', 'pi', 'Число пи'],
  ['⌫', 'erase', 'Стереть'], ['=', 'equals', 'Посчитать'],
]
const TYPED = { '.': ',', '*': '×', '/': ':', '-': '−', '^': '²', Enter: '=', Backspace: '⌫', ...Object.fromEntries([...'0123456789,:+()='].map((c) => [c, c])) }
const HELP = 'Нажми на число в «Дано»: оно встанет в строку вместе с единицей. Потом нажми знак и следующее число, а в конце =.'
const REUSE = 'Этот ответ тоже можно нажать: он встанет в новую строку.'
const ODD = 'Единица вышла странная: такую не измерить. Проверь, у всех ли чисел стоят единицы.'
// More would not be a line any more.
const LONGEST = 60
// From this width on, in pixels, the keys stand beside the numbers, and the finished lines over the keys. The same number stands in slate.css.
const BESIDE = 560

const isChip = (piece) => typeof piece === 'object'
// How the pieces of a line are written. A known value under a square or a root stands in brackets: the unit belongs to it.
function writtenPieces(pieces) {
  return pieces.map((piece, i) => {
    const before = pieces[i - 1], first = i === 0 || before === '('
    if (isChip(piece)) {
      const text = written(piece)
      return pieces[i + 1] === '²' || before === '√' || (piece.value < 0 && !first) ? `(${text})` : text
    }
    return '+−×:'.includes(piece) && !(piece === '−' && first) ? ` ${piece} ` : piece
  })
}

// The place in the notebook where the player calculates: open() shows the numbers of tonight and the earlier lines,
// lines() returns the finished ones as { sum, value, unit }. It knows nothing about the machine and its answer.
export function createSlate(root) {
  let known = [], done = [], pieces = [], caret = 0

  const facts = el('ul', 'slate-given'), history = el('ol', 'slate-done')
  const line = el('p', 'slate-line'), trouble = Object.assign(el('p', 'slate-trouble'), { role: 'status' })
  const keys = el('div', 'slate-keys', ...KEYS.map(([sign, place, label]) => {
    const key = Object.assign(el('button', `slate-key slate-${place}`), { type: 'button', ariaLabel: label ?? sign, onclick: () => press(sign) })
    key.style.gridArea = place
    if (DRAWN[sign]) key.innerHTML = DRAWN[sign]
    else key.append(...(sign === '²' ? [el('i', 'slate-any'), sign] : [sign]))
    return key
  }))
  const chip = (value, ...inside) => Object.assign(el('button', 'slate-chip', ...inside), { type: 'button', onclick: () => put(value) })
  line.setAttribute('aria-label', 'Строка, которая сейчас пишется')
  root.classList.add('slate')
  const side = el('div', 'slate-side', keys), edges = markEdges(history)
  root.replaceChildren(el('div', 'slate-desk', el('div', 'slate-paper', el('div', 'slate-facts', el('h2', '', 'Дано'), facts), history, line, trouble), side))
  new ResizeObserver(() => {
    const beside = root.clientWidth >= BESIDE
    if (beside !== (history.parentNode === side)) beside ? side.prepend(history) : line.before(history)
    toLast()
  }).observe(root)

  function toLast() {
    history.scrollTop = history.scrollHeight
    edges()
  }
  function renderLine() {
    const parts = writtenPieces(pieces).map((text, i) => {
      const part = el('span', isChip(pieces[i]) ? 'slate-value' : '', ...ink(text))
      part.dataset.at = i
      return part
    })
    parts.splice(caret, 0, el('span', 'slate-caret'))
    line.replaceChildren(...parts)
  }
  function renderDone() {
    history.replaceChildren(...done.map((item) => {
      const result = written(item), text = writtenLine(item)
      return el('li', '', ...ink(text.slice(0, -result.length)), chip(item, ...ink(result)))
    }))
    if (!done.length) history.append(el('li', 'slate-help', HELP))
    toLast()
  }
  const say = (words) => {
    trouble.textContent = words
    trouble.classList.toggle('slate-tells', words === REUSE)
    // The words take room from the earlier lines, the last of them stays in view.
    toLast()
  }

  function put(piece) {
    say('')
    if (pieces.length < LONGEST) {
      const { value, unit, digits } = piece
      pieces.splice(caret++, 0, isChip(piece) ? { value, unit, digits } : piece)
    }
    renderLine()
    line.scrollIntoView?.({ block: 'nearest' })
  }
  function comma() {
    const inNumber = (piece) => /^[\d,]$/.test(piece)
    let from = caret, to = caret
    while (inNumber(pieces[from - 1])) from--
    while (inNumber(pieces[to])) to++
    if (pieces.slice(from, to).includes(',')) return
    if (from === caret) put('0')
    put(',')
  }
  function erase() {
    say('')
    if (caret) pieces.splice(--caret, 1)
    renderLine()
  }
  function count() {
    if (!pieces.length) return
    const line = pieces.map((piece, i) => (isChip(piece) ? `{${i}}` : piece)).join(''), result = read(line, pieces)
    if (result.trouble) return say(troubleWords(result))
    done.push({ sum: writtenPieces(pieces).join('').trim(), ...result })
    pieces = []
    caret = 0
    renderDone()
    renderLine()
    say(oddUnit(result.unit) ? ODD : done.length === 1 ? REUSE : '')
  }
  function press(sign) {
    if (sign === '=') return count()
    if (sign === '⌫') return erase()
    if (sign === ',') return comma()
    // A line that begins with a sign goes on from the last result.
    if (!pieces.length && done.length && '+×:²'.includes(sign)) put(done.at(-1))
    put(sign)
  }
  function moveTo(place) {
    caret = Math.max(0, Math.min(pieces.length, place))
    renderLine()
  }

  line.onclick = (e) => {
    const part = e.target.closest('[data-at]')
    if (!part) return moveTo(pieces.length)
    const { left, width } = part.getBoundingClientRect()
    moveTo(Number(part.dataset.at) + (e.clientX > left + width / 2 ? 1 : 0))
  }
  // The notebook holds the focus, not the slate, so the keys are heard everywhere while the slate can be seen.
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !root.getClientRects().length) return
    if (e.key === 'Enter' && e.target.closest?.('button, a')) return
    const steps = { ArrowLeft: caret - 1, ArrowRight: caret + 1, Home: 0, End: pieces.length }
    if (e.key in steps) moveTo(steps[e.key])
    else if (e.key === 'Delete') pieces.splice(caret, 1), say(''), renderLine()
    else if (TYPED[e.key]) press(TYPED[e.key])
    else return
    e.preventDefault()
  })

  return {
    // given: [{ name, value, unit, digits, known, unknown }], `unknown` are the words for a value that is not known yet.
    // A line that was begun stays while the numbers are the same.
    open(given, lines = []) {
      const same = known.length && known.every((old) => given.some(({ name, value }) => name === old.name && value === old.value))
      if (!same) [pieces, caret] = [[], 0]
      known = given.filter((fact) => fact.known !== false)
      done = lines.map(({ sum, value, unit }) => ({ sum, value, unit }))
      facts.replaceChildren(...given.map((fact) => {
        const { name, value, unit, digits } = fact
        if (fact.known === false) return el('li', 'slate-unknown', `${name}: ${fact.unknown ?? 'ещё не измерено'}`)
        // Only what is painted counts: hidden digits would give another result than paper.
        const painted = digits == null ? value : Number(value.toFixed(digits))
        return el('li', '', chip({ value: painted, unit, digits }, el('span', 'slate-name', name), ' ', ...ink(written({ value, unit, digits }))))
      }))
      say('')
      renderDone()
      renderLine()
    },
    lines: () => done.map((item) => ({ ...item })),
  }
}
