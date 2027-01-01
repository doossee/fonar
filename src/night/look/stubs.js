// The drawing modules lay their outlines and paint their pictures when they are loaded. For the tests, which run without a page, this
// stands in for what a page would give them. To be imported before them.
const anything = () => new Proxy(function () {}, {
  get: (own, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'data' ? new Uint8ClampedArray(4e6) : key === 'then' ? undefined : ['width', 'height'].includes(key) ? 100 : anything()),
  set: () => true, apply: () => anything(), construct: () => anything(),
})
globalThis.Path2D ??= class { moveTo() {} lineTo() {} closePath() {} arc() {} quadraticCurveTo() {} bezierCurveTo() {} ellipse() {} rect() {} addPath() {} }
globalThis.document ??= { createElement: anything, addEventListener() {} }
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} })
