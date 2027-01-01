import { test } from 'node:test'
import assert from 'node:assert/strict'
import { LESSONS } from './lessons.js'
import { flat } from './pages/check.js'
import { PAGES } from './pages/index.js'
import { FIRST_NEWS, NEWS, SIGNS } from './pages/signs.js'
import { forTouch } from './touchwords.js'

test('on a phone every way to name the key E becomes the button with the lantern', () => {
  for (const [text, words] of [
    ['Нажми E: они качнутся', 'Нажми кнопку с фонарём: они качнутся'],
    ['Чтобы отпустить, нажми E ещё раз.', 'Чтобы отпустить, нажми кнопку с фонарём ещё раз.'],
    ['Нажимай E, и ты', 'Нажимай кнопку с фонарём, и ты'],
    ['Ещё раз E, и она вернётся.', 'Ещё одно нажатие, и она вернётся.'],
    ['кистью (ещё раз E): ступенька', 'кистью (ещё одно нажатие): ступенька'],
    ['Возьмись за ящик (E) и двигай', 'Возьмись за ящик (кнопка с фонарём) и двигай'],
    ['сядь на ступеньку (E у края ямы)', 'сядь на ступеньку (кнопка с фонарём у края ямы)'],
  ]) assert.equal(forTouch(text), words)
})
test('no page and no hint asks a phone for a letter', () => {
  const hints = Object.values(LESSONS).flatMap(({ task, hints }) => [task, ...hints])
  for (const text of [...hints, ...flat(PAGES), ...flat(SIGNS), NEWS, FIRST_NEWS]) {
    // The Latin letter and the Russian one look the same.
    assert.doesNotMatch(forTouch(text), /(?<![\p{L}\d])[EЕ](?![\p{L}\d])/u)
  }
})
