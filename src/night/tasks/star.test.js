import { test } from 'node:test'
import assert from 'node:assert/strict'
import { star as page } from '../pages/star.js'
import { checkPage, plain, whyOf } from '../pages/check.js'
import { stepsOf } from '../pages/parts.js'
import { star, strengthOf } from './star.js'
import { checkTask } from './check.js'
checkTask(star, { example: [1.4, 8.98, 40.3, 3, 4.48, 5.18, 1.37] })
checkPage(page, star)

const NIGHT = { r: 2, R: 4, t: 8 }

test('the method of the star is shown with its numbers', () => {
  assert.deepEqual(stepsOf(star, star.example).map(({ line }) => plain(line)), [
    '7 с : 5 = 1,4 с', '2 × π × 2 м : 1,4 с ≈ 8,98 м/с', '(8,98 м/с)² : 2 м ≈ 40,3 м/с²', '6 м : 2 м = 3',
    '40,3 м/с² : 3² ≈ 4,48 м/с²', '√(4,48 м/с² × 6 м) ≈ 5,18 м/с', '(5,18 м/с)² : (2 × 9,8 м/с²) ≈ 1,37 м',
  ])
})
test('the law of the flight is that of a body which is pulled by the square of the distance', () => {
  for (const [q, set] of [[NIGHT, 1.3], [NIGHT, 1.58], [NIGHT, 1.8], [star.example, 1.2]]) {
    let x = -q.R, y = 0, vx = 0, vy = -star.outcome(q, set).v, last = y
    const dt = 1e-4, pull = () => strengthOf(q) / Math.hypot(x, y) ** 3
    for (let i = 0; i < 2e5 && !(x > 0 && last < 0 && y >= 0); i++) {
      last = y
      const k = pull()
      vx -= x * k * dt
      vy -= y * k * dt
      x += vx * dt
      y += vy * dt
    }
    assert.ok(Math.abs(x - star.outcome(q, set).at) < 0.02, `${x} ${star.outcome(q, set).at}`)
  }
})
test('the words about a lost flight say whether it was too slow or too fast', () => {
  assert.match(whyOf(page, star, NIGHT, 0.4), /в свете звезды.*слишком медленно/)
  assert.match(whyOf(page, star, NIGHT, 1.3), /в 2,8\d? м от звезды.*слишком медленно/)
  assert.match(whyOf(page, star, NIGHT, 1.66), /в 4,4\d? м от звезды.*слишком быстро/)
  assert.match(whyOf(page, star, NIGHT, 2.6), /к стене ямы.*слишком быстро/)
})
