import { test } from 'node:test'
import assert from 'node:assert/strict'
import { checkPage, whyOf } from '../pages/check.js'
import { push as page } from '../pages/push.js'
import { checkTask } from './check.js'
import { push } from './push.js'

checkTask(push, { example: [51, 510, 102, 62] })
checkPage(page, push)

test('the words about a lost push tell which side was too light', () => {
  const night = { own: 45, gate: 9, bell: 6 }
  assert.match(whyOf(page, push, night, 60), /слишком лёгкой/)
  assert.match(whyOf(page, push, night, 100), /слишком тяжёлой/)
})
