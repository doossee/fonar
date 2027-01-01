// Reads one line of a calculation together with its units. A unit is { m, kg, s }: the powers, a missing one is 0,
// and a plain number has {} or null.
const SIGN = { '*': '×', '·': '×', '/': ':', '÷': ':', '-': '−', '–': '−' }
const LETTERS = { Н: 'N', кг: 'kg', м: 'm', с: 's' }
// 1 Н = 1 кг·м/с².
const NEWTON = { kg: 1, m: 1, s: -2 }
const POWERS = { '²': 2, '³': 3 }
const ATOM = '(?:кг|м|с|Н)[²³]?', UNIT = new RegExp(`\\s*(${ATOM}(?:[/·]${ATOM})*)(?!\\p{L})`, 'uy')
const NUMBER = /\d+(?:[.,]\d*)?/y, KNOWN = /\{(\w+)\}/y
// Outside of these a number has no room in a line, and its rounding would no longer be true.
const LEAST = 1e-12, MOST = 1e15

const fail = (trouble, more) => { throw { trouble, ...more } }
const joined = (a, b, times) => Object.fromEntries(['m', 'kg', 's']
  .map((key) => [key, (a?.[key] ?? 0) + times * (b?.[key] ?? 0)]).filter(([, power]) => power))
export const sameUnit = (a, b) => !Object.keys(joined(a, b, -1)).length

function unitOf(text) {
  if (!text) return {}
  return text.split(/(?=[/·])/).reduce((unit, part) => {
    const [, sign, letter, power] = part.match(/([/·]?)(кг|м|с|Н)([²³]?)/)
    return joined(unit, letter === 'Н' ? NEWTON : { [LETTERS[letter]]: 1 }, (POWERS[power] ?? 1) * (sign === '/' ? -1 : 1))
  }, {})
}
function tokensOf(line, values) {
  const text = line.replace(/\u2060/g, ''), tokens = []
  let at = 0
  const take = (pattern) => {
    pattern.lastIndex = at
    const found = pattern.exec(text)
    if (found) at = pattern.lastIndex
    return found
  }
  while (at < text.length) {
    const number = take(NUMBER), known = !number && take(KNOWN)
    if (number) {
      if (/[.,]/.test(text[at] ?? '')) fail('syntax', { why: 'comma' })
      tokens.push({ value: Number(number[0].replace(',', '.')), unit: unitOf(take(UNIT)?.[1]) })
    } else if (known) {
      const { value, unit } = values[known[1]] ?? fail('syntax', { why: 'strange' })
      tokens.push({ value, unit: joined(unit, null, 1) })
    } else {
      const sign = SIGN[text[at]] ?? text[at]
      at++
      if (sign === 'π') tokens.push({ value: Math.PI, unit: {} })
      else if ('+−×:²√()'.includes(sign)) tokens.push(sign)
      else if (sign.trim()) fail('syntax', { why: 'strange' })
    }
  }
  return tokens
}

export function read(line, values = {}) {
  try {
    const result = calculate(tokensOf(line, values)), size = Math.abs(result.value)
    if (!(size <= MOST) || (size && size < LEAST)) fail('size')
    return result
  } catch (e) {
    if (e.trouble) return e
    throw e
  }
}
function calculate(tokens) {
  let at = 0
  const next = (...signs) => signs.includes(tokens[at]) && tokens[at++]
  function sum() {
    const minus = next('−')
    let left = product()
    if (minus) left = { ...left, value: -left.value }
    for (let sign = next('+', '−'); sign; sign = next('+', '−')) {
      const right = product(), value = sign === '+' ? left.value + right.value : left.value - right.value
      if (!sameUnit(left.unit, right.unit)) fail('units', { sign, left: left.unit, right: right.unit })
      // 3 − 1,2 − 1,8 is nothing, also for a machine that counts in halves.
      const nothing = Math.abs(value) < 1e-12 * Math.max(Math.abs(left.value), Math.abs(right.value))
      left = { value: nothing ? 0 : value, unit: left.unit }
    }
    return left
  }
  function product() {
    let left = power()
    for (let sign = next('×', ':'); sign; sign = next('×', ':')) {
      const right = power()
      if (sign === ':' && !right.value) fail('zero')
      left = sign === '×'
        ? { value: left.value * right.value, unit: joined(left.unit, right.unit, 1) }
        : { value: left.value / right.value, unit: joined(left.unit, right.unit, -1) }
    }
    return left
  }
  function power() {
    if (next('√')) {
      const { value, unit } = power()
      if (value < 0) fail('root')
      return { value: Math.sqrt(value), unit: joined(null, unit, 0.5) }
    }
    let base = single()
    while (next('²')) base = { value: base.value ** 2, unit: joined(null, base.unit, 2) }
    return base
  }
  function single() {
    const token = tokens[at++]
    if (token === '(') {
      const inside = sum()
      if (!next(')')) fail('syntax', { why: at < tokens.length ? 'sign' : 'open' })
      return inside
    }
    if (typeof token === 'object') return token
    return fail('syntax', { why: !tokens.length ? 'empty' : !token ? 'end' : token === ')' || token === '²' ? 'number' : 'signs' })
  }
  const result = sum()
  if (at < tokens.length) fail('syntax', { why: tokens[at] === ')' ? 'extra' : 'sign' })
  return result
}

const trimmed = (text) => (text.includes('.') ? text.replace(/\.?0+$/, '') : text)
// Four significant digits, but never fewer than the whole part has.
function shortOf(value) {
  if (!value) return '0'
  return trimmed(value.toFixed(Math.min(15, Math.max(0, 3 - Math.floor(Math.log10(Math.abs(value)))))))
}
function powerOf(letter, power) {
  const whole = Math.floor(power)
  return [whole && letter + (whole === 1 ? '' : [...String(whole)].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('')), power > whole && `√${letter}`]
    .filter(Boolean).join('·')
}
// A force is written in newtons, the stiffness of a spring in newtons for every metre.
const inNewtons = (unit) => (unit?.kg === 1 && unit.s === -2 ? { N: 1, m: (unit.m ?? 0) - 1 } : unit)
function writtenUnit(units) {
  const unit = inNewtons(units)
  const side = (sign) => Object.entries(LETTERS)
    .filter(([, key]) => sign * (unit?.[key] ?? 0) > 0).map(([letter, key]) => powerOf(letter, sign * unit[key]))
  const over = side(1), under = side(-1)
  if (!under.length) return over.join('·')
  return `${over.join('·') || '1'}/${under.length > 1 ? `(${under.join('·')})` : under[0]}`
}
// `digits` is the most that may stand after the comma; without it the number is rounded to a readable length.
export function written({ value, unit, digits }) {
  const number = (digits == null ? shortOf(value) : trimmed(value.toFixed(digits))).replace('.', ',').replace('-', '−')
  const name = writtenUnit(unit)
  // A unit that begins with «1/» would read as a second number.
  return name ? `${number}${name.startsWith('1/') ? ` ×\u00a0${name}` : `\u00a0${name}`}` : number
}
// A finished line of the slate is { sum, value, unit }: `sum` is what was written, the rest is what came out.
export function writtenLine({ sum, value, unit }) {
  const exact = Math.abs(Number(shortOf(value)) - value) <= 1e-9 * Math.abs(value)
  return `${sum} ${exact ? '=' : '≈'} ${written({ value, unit })}`
}

const NAMES = {
  '': 'число без единиц', м: 'метры', с: 'секунды', кг: 'килограммы', 'м/с': 'метры в секунду', 'м/с²': 'метры в секунду за секунду',
  'м²': 'квадратные метры', 'с²': 'секунды в квадрате', 'м²/с²': 'м/с в квадрате',
  Н: 'ньютоны', 'Н/м': 'ньютоны на метр',
}
const nameOf = (unit) => NAMES[writtenUnit(unit)] ?? writtenUnit(unit)
const SYNTAX = {
  empty: 'Строка пустая.',
  end: 'Строка обрывается: в конце не хватает числа.',
  number: 'Перед скобкой или квадратом не хватает числа.',
  signs: 'Два знака стоят подряд, между ними нужно число.',
  sign: 'Между двумя числами нужен знак: +, −, × или :',
  open: 'Скобка открыта, но не закрыта.',
  extra: 'Закрывающая скобка лишняя.',
  comma: 'В одном числе две запятые.',
  strange: 'В строке есть знак, который здесь не прочесть.',
}
// What is wrong with a line, for a person who has never calculated with units.
export function troubleWords({ trouble, why, sign, left, right }) {
  if (trouble === 'units') {
    const pair = `${nameOf(left)} и ${nameOf(right)}`
    if (sign === '−') return `Вычитать можно только одинаковые единицы, а здесь ${pair}.`
    return `${pair[0].toUpperCase()}${pair.slice(1)} не складываются.`
  }
  return {
    root: 'Под корнем число меньше нуля. Из такого числа корень не извлечь.',
    zero: 'На ноль делить нельзя.',
    size: 'Число вышло слишком большим или слишком маленьким.',
  }[trouble] ?? SYNTAX[why]
}
// Half a metre is a length, but a root of a metre is nothing that could be measured.
export const oddUnit = (unit) => Object.values(unit ?? {}).some((power) => power % 1)
