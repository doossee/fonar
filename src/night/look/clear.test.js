import test from 'node:test'
import assert from 'node:assert/strict'
import { LAND } from '../world.js'
import { STAR } from '../star.js'
import { asideFrom } from './clear.js'

const figure = {
  head: { at: [0.02, 0.45] }, pom: [-0.04, 0.72], pelvis: [0, -0.06], boots: [{ at: [0.05, -0.56] }, { at: [-0.06, -0.55] }],
  legs: [[[0, 0], [0.08, -0.3]], [[0, 0], [-0.02, -0.3]]], arms: [[[0, 0.2], [0.1, 0.1], [0.2, 0.1]], [[0, 0.2], [-0.1, 0.1], [-0.14, 0]]],
  flame: [0.24, -0.1],
}
const wall = STAR.x - STAR.wall, deep = LAND.find(({ x1 }) => x1 === wall).top - 1

test('a figure that turns beside a rock is drawn so far aside that no part of it is in the stone', () => {
  for (let angle = -Math.PI; angle < Math.PI; angle += 0.1) {
    const x = wall + 0.2, aside = asideFrom(figure, { x, y: deep }, angle)
    assert.ok(aside >= 0 && aside < 0.8, `${angle}: ${aside}`)
    for (const [ahead, up] of [figure.pom, figure.head.at, figure.flame, ...figure.boots.map(({ at }) => at)])
      assert.ok(x + aside + ahead * Math.cos(angle) - up * Math.sin(angle) >= wall, `${angle}`)
  }
})
test('far from every rock and over its edge the figure stays where the body is', () => {
  assert.equal(asideFrom(figure, { x: STAR.x, y: deep }, 1.5), 0)
  assert.equal(asideFrom(figure, { x: wall + 0.2, y: deep + 2 }, 1.5), 0)
})
